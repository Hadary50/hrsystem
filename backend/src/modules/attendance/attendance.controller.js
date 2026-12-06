const Attendance = require('./attendance.model');
const Employee = require('../employees/employee.model');
const ExcelJS = require('exceljs');
const moment = require('moment');
const fs = require('fs');
const MDBReader = require('mdb-reader');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');

const DEFAULT_WORK_START = '09:00';
const DEFAULT_WORK_END = '17:00';
const GRACE_PERIOD = 15;

const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const calculateStatus = (checkIn, checkOut, shift, gracePeriod = GRACE_PERIOD) => {
  if (!checkIn) return 'absent';
  const start = shift?.startTime || DEFAULT_WORK_START;
  const end = shift?.endTime || DEFAULT_WORK_END;

  const inMins = timeToMinutes(checkIn);
  const workStartMins = timeToMinutes(start) + gracePeriod;
  const lateMinutes = Math.max(0, inMins - workStartMins);

  if (!checkOut) return lateMinutes > 0 ? 'late' : 'present';

  const outMins = timeToMinutes(checkOut);
  const workMins = timeToMinutes(end) - timeToMinutes(start);
  const totalWorkMins = workMins > 0 ? workMins : 480;

  const worked = outMins - inMins;
  if (worked < totalWorkMins / 2) return 'half_day';
  if (lateMinutes > 0) return 'late';
  return 'present';
};

exports.getAll = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { employeeId, department, status, dateFrom, dateTo, month, year, search } = req.query;

    const query = {};
    if (search && search.trim()) {
      const words = search.trim().split(/\s+/);
      const matchedEmps = await Employee.find({
        $and: words.map((w) => {
          const r = new RegExp(w, 'i');
          return {
            $or: [
              { firstName: r },
              { lastName: r },
              { employeeId: r },
              { biometricId: r },
            ],
          };
        }),
      }).select('_id').lean();
      query.employee = { $in: matchedEmps.map((e) => e._id) };
    }
    if (employeeId) query.employee = employeeId;
    if (status) query.status = status;

    if (month && year) {
      const startDate = moment(`${year}-${month}-01`).startOf('month').toDate();
      const endDate = moment(`${year}-${month}-01`).endOf('month').toDate();
      query.date = { $gte: startDate, $lte: endDate };
    } else if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) query.date.$gte = new Date(dateFrom);
      if (dateTo) query.date.$lte = new Date(dateTo);
    }

    if (department) {
      const empIds = await Employee.find({ department }).distinct('_id');
      query.employee = { $in: empIds };
    }

    const [records, total, agg] = await Promise.all([
      Attendance.find(query)
        .populate('employee', 'firstName lastName employeeId avatar department shift')
        .populate({
          path: 'employee',
          populate: [
            { path: 'department', select: 'name color' },
            { path: 'shift', select: 'name startTime endTime gracePeriod' },
          ],
        })
        .skip(skip).limit(limit)
        .sort({ date: -1, 'employee.firstName': 1 }),
      Attendance.countDocuments(query),
      Attendance.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            presentDays: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            absentDays: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
            overtimeDays: { $sum: { $cond: [{ $gt: ['$overtimeMinutes', 0] }, 1, 0] } },
            overtimeMinutes: { $sum: { $ifNull: ['$overtimeMinutes', 0] } },
            lateMinutes: { $sum: { $ifNull: ['$lateMinutes', 0] } },
          },
        },
      ]),
    ]);

    const summary = agg[0] || { presentDays: 0, absentDays: 0, overtimeDays: 0, overtimeMinutes: 0, lateMinutes: 0 };
    return res.status(200).json({
      success: true,
      message: 'تم جلب سجلات الحضور',
      data: records,
      summary,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getByEmployee = async (req, res) => {
  try {
    const { month, year } = req.query;
    const query = { employee: req.params.employeeId };

    if (month && year) {
      const startDate = moment(`${year}-${month}-01`).startOf('month').toDate();
      const endDate = moment(`${year}-${month}-01`).endOf('month').toDate();
      query.date = { $gte: startDate, $lte: endDate };
    }

    const records = await Attendance.find(query).sort({ date: 1 });
    const stats = {
      present: records.filter(r => r.status === 'present').length,
      absent: records.filter(r => r.status === 'absent').length,
      late: records.filter(r => r.status === 'late').length,
      halfDay: records.filter(r => r.status === 'half_day').length,
      totalLateMinutes: records.reduce((sum, r) => sum + (r.lateMinutes || 0), 0),
      totalOvertimeMinutes: records.reduce((sum, r) => sum + (r.overtimeMinutes || 0), 0),
      totalWorkingHours: records.reduce((sum, r) => sum + (r.workingHours || 0), 0),
    };

    return sendSuccess(res, { records, stats });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.checkIn = async (req, res) => {
  try {
    const { employeeId, date, time, note } = req.body;
    const employee = await Employee.findById(employeeId).populate('shift');
    if (!employee) return sendError(res, 'الموظف غير موجود', 404);

    const checkInTime = time || moment().format('HH:mm');
    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const start = employee.shift?.startTime || DEFAULT_WORK_START;
    const workStartMins = timeToMinutes(start) + GRACE_PERIOD;
    const inMins = timeToMinutes(checkInTime);
    const lateMinutes = Math.max(0, inMins - workStartMins);

    const existing = await Attendance.findOne({ employee: employeeId, date: attendanceDate });
    if (existing && existing.checkIn) {
      return sendError(res, 'تم تسجيل الحضور بالفعل لهذا اليوم');
    }

    const record = existing
      ? await Attendance.findByIdAndUpdate(existing._id, { checkIn: checkInTime, lateMinutes, status: lateMinutes > 0 ? 'late' : 'present', note }, { new: true })
      : await Attendance.create({ employee: employeeId, date: attendanceDate, checkIn: checkInTime, lateMinutes, status: lateMinutes > 0 ? 'late' : 'present', note, source: 'manual' });

    await record.populate('employee', 'firstName lastName employeeId');
    return sendSuccess(res, { record }, 'تم تسجيل الحضور بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.checkOut = async (req, res) => {
  try {
    const { employeeId, date, time, note } = req.body;
    const employee = await Employee.findById(employeeId).populate('shift');
    if (!employee) return sendError(res, 'الموظف غير موجود', 404);

    const checkOutTime = time || moment().format('HH:mm');
    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const record = await Attendance.findOne({ employee: employeeId, date: attendanceDate });
    if (!record) return sendError(res, 'لم يتم تسجيل الحضور لهذا اليوم', 404);
    if (record.checkOut) return sendError(res, 'تم تسجيل الانصراف بالفعل');

    const end = employee.shift?.endTime || DEFAULT_WORK_END;
    const workEndMins = timeToMinutes(end);
    const outMins = timeToMinutes(checkOutTime);
    const overtimeMinutes = Math.max(0, outMins - workEndMins);
    const earlyLeaveMinutes = Math.max(0, workEndMins - outMins);

    const inMins = timeToMinutes(record.checkIn);
    const workingHours = Math.max(0, outMins - inMins);

    record.checkOut = checkOutTime;
    record.overtimeMinutes = overtimeMinutes;
    record.earlyLeaveMinutes = earlyLeaveMinutes;
    record.workingHours = workingHours;
    if (note) record.note = note;
    record.status = calculateStatus(record.checkIn, record.checkOut, employee.shift);

    await record.save();
    await record.populate('employee', 'firstName lastName employeeId');
    return sendSuccess(res, { record }, 'تم تسجيل الانصراف بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.createOrUpdate = async (req, res) => {
  try {
    const { employee: empId, date, checkIn, checkOut, status, note } = req.body;
    const employee = await Employee.findById(empId).populate('shift');
    if (!employee) return sendError(res, 'الموظف غير موجود', 404);

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const start = employee.shift?.startTime || DEFAULT_WORK_START;
    const end = employee.shift?.endTime || DEFAULT_WORK_END;

    const lateMinutes = checkIn ? Math.max(0, timeToMinutes(checkIn) - (timeToMinutes(start) + GRACE_PERIOD)) : 0;
    const overtimeMinutes = checkOut ? Math.max(0, timeToMinutes(checkOut) - timeToMinutes(end)) : 0;
    const workingHours = checkIn && checkOut ? Math.max(0, timeToMinutes(checkOut) - timeToMinutes(checkIn)) : 0;
    const computedStatus = status || calculateStatus(checkIn, checkOut, employee.shift);

    const record = await Attendance.findOneAndUpdate(
      { employee: empId, date: attendanceDate },
      { checkIn, checkOut, status: computedStatus, lateMinutes, overtimeMinutes, workingHours, note },
      { upsert: true, new: true, runValidators: true }
    );

    return sendSuccess(res, { record }, 'تم حفظ السجل بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.importExcel = async (req, res) => {
  try {
    if (!req.file) return sendError(res, 'يرجى رفع ملف Excel', 400);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);
    const sheet = workbook.worksheets[0];

    const results = { success: 0, failed: 0, errors: [] };
    const rows = [];

    const parseTime = (cell) => {
      if (!cell) return null;
      const val = cell.value;
      if (!val) return null;
      if (val instanceof Date) {
        const h = String(val.getUTCHours()).padStart(2, '0');
        const m = String(val.getUTCMinutes()).padStart(2, '0');
        return `${h}:${m}`;
      }
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (/^\d{1,2}:\d{2}$/.test(trimmed)) return trimmed;
      }
      if (typeof val === 'number') {
        const totalMinutes = Math.round(val * 24 * 60);
        const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
        const m = String(totalMinutes % 60).padStart(2, '0');
        return `${h}:${m}`;
      }
      return String(val).trim() || null;
    };

    const parseDate = (cell) => {
      if (!cell) return null;
      const val = cell.value;
      if (!val) return null;
      if (val instanceof Date) return val;
      if (typeof val === 'string') return new Date(val);
      if (typeof val === 'number') return new Date((val - 25569) * 86400 * 1000);
      return null;
    };

    sheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const empIdRaw = row.getCell(1).value;
      const empId = empIdRaw?.toString()?.trim();
      if (!empId) return;

      rows.push({
        employeeId: empId,
        date: parseDate(row.getCell(2)),
        checkIn: parseTime(row.getCell(3)),
        checkOut: parseTime(row.getCell(4)),
        note: row.getCell(5).value?.toString()?.trim() || '',
      });
    });

    for (const row of rows) {
      try {
        if (!row.date || isNaN(row.date.getTime())) {
          results.failed++;
          results.errors.push(`الموظف ${row.employeeId}: تاريخ غير صالح`);
          continue;
        }

        const employee = await Employee.findOne({ employeeId: row.employeeId }).populate('shift');
        if (!employee) {
          results.failed++;
          results.errors.push(`رقم الموظف "${row.employeeId}" غير موجود`);
          continue;
        }

        const date = new Date(row.date);
        date.setHours(0, 0, 0, 0);

        const start = employee.shift?.startTime || DEFAULT_WORK_START;
        const end = employee.shift?.endTime || DEFAULT_WORK_END;

        const lateMinutes = row.checkIn ? Math.max(0, timeToMinutes(row.checkIn) - (timeToMinutes(start) + GRACE_PERIOD)) : 0;
        const overtimeMinutes = row.checkOut ? Math.max(0, timeToMinutes(row.checkOut) - timeToMinutes(end)) : 0;
        const workingHours = row.checkIn && row.checkOut ? Math.max(0, timeToMinutes(row.checkOut) - timeToMinutes(row.checkIn)) : 0;

        await Attendance.findOneAndUpdate(
          { employee: employee._id, date },
          {
            checkIn: row.checkIn,
            checkOut: row.checkOut,
            status: calculateStatus(row.checkIn, row.checkOut, employee.shift),
            lateMinutes,
            overtimeMinutes,
            workingHours,
            note: row.note,
            source: 'fingerprint',
            importedFrom: req.file.originalname,
          },
          { upsert: true, runValidators: true }
        );
        results.success++;
      } catch (err) {
        results.failed++;
        results.errors.push(err.message);
      }
    }

    return sendSuccess(res, { results }, `تم الاستيراد: ${results.success} سجل ناجح، ${results.failed} فاشل`);
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.importMdb = async (req, res) => {
  try {
    if (!req.file) return sendError(res, 'يرجى رفع ملف MDB', 400);

    const buffer = fs.readFileSync(req.file.path);
    const reader = new MDBReader(buffer);
    
    // ZKTeco standard tables
    const checkinoutTable = reader.getTable('CHECKINOUT');
    const userinfoTable = reader.getTable('USERINFO');
    
    if (!checkinoutTable || !userinfoTable) {
       return sendError(res, 'تنسيق الملف غير مدعوم، تأكد أنه مأخوذ من ماكينة بصمة متوافقة', 400);
    }
    
    const checkinout = checkinoutTable.getData();
    const userinfo = userinfoTable.getData();

    const userMap = {};
    userinfo.forEach(u => {
      userMap[u.USERID] = u.Badgenumber; // Usually Employee ID
    });

    const attendanceMap = {};
    checkinout.forEach(log => {
      const empId = userMap[log.USERID];
      if (!empId) return;

      const dateObj = new Date(log.CHECKTIME);
      const dateStr = moment(dateObj).format('YYYY-MM-DD');
      const timeStr = moment(dateObj).format('HH:mm');

      if (!attendanceMap[empId]) attendanceMap[empId] = {};
      if (!attendanceMap[empId][dateStr]) attendanceMap[empId][dateStr] = [];
      
      attendanceMap[empId][dateStr].push(timeStr);
    });

    const results = { success: 0, failed: 0, errors: [] };

    for (const empId in attendanceMap) {
      let employee = await Employee.findOne({ employeeId: empId }).populate('shift');
      
      // If not found, try padding with EMP- prefix
      if (!employee && !isNaN(empId)) {
        const paddedId = `EMP-${String(empId).padStart(4, '0')}`;
        employee = await Employee.findOne({ employeeId: paddedId }).populate('shift');
      }

      if (!employee) {
        results.failed++;
        results.errors.push(`رقم الموظف "${empId}" من جهاز البصمة غير موجود في النظام`);
        continue;
      }

      for (const dateStr in attendanceMap[empId]) {
        try {
          const times = attendanceMap[empId][dateStr].sort();
          const checkIn = times[0];
          const checkOut = times.length > 1 ? times[times.length - 1] : null;

          const date = new Date(dateStr);
          date.setHours(0, 0, 0, 0);

          const start = employee.shift?.startTime || DEFAULT_WORK_START;
          const end = employee.shift?.endTime || DEFAULT_WORK_END;

          const lateMinutes = checkIn ? Math.max(0, timeToMinutes(checkIn) - (timeToMinutes(start) + GRACE_PERIOD)) : 0;
          const overtimeMinutes = checkOut ? Math.max(0, timeToMinutes(checkOut) - timeToMinutes(end)) : 0;
          const workingHours = checkIn && checkOut ? Math.max(0, timeToMinutes(checkOut) - timeToMinutes(checkIn)) : 0;

          await Attendance.findOneAndUpdate(
            { employee: employee._id, date },
            {
              checkIn,
              checkOut,
              status: calculateStatus(checkIn, checkOut, employee.shift),
              lateMinutes,
              overtimeMinutes,
              workingHours,
              source: 'fingerprint',
              importedFrom: req.file.originalname,
            },
            { upsert: true, runValidators: true }
          );
          results.success++;
        } catch (err) {
          results.failed++;
          results.errors.push(`خطأ في موظف ${empId} بتاريخ ${dateStr}`);
        }
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    return sendSuccess(res, { results }, `تم قراءة الماكينة: ${results.success} سجل ناجح، ${results.failed} فاشل`);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return sendError(res, error.message, 500);
  }
};

exports.getStats = async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = month || new Date().getMonth() + 1;
    const y = year || new Date().getFullYear();
    const startDate = moment(`${y}-${m}-01`).startOf('month').toDate();
    const endDate = moment(`${y}-${m}-01`).endOf('month').toDate();

    const stats = await Attendance.aggregate([
      { $match: { date: { $gte: startDate, $lte: endDate }, deletedAt: null } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalLate: { $sum: '$lateMinutes' },
          totalOvertime: { $sum: '$overtimeMinutes' },
        },
      },
    ]);

    const totalEmployees = await Employee.countDocuments({ status: 'active' });
    return sendSuccess(res, { stats, totalEmployees, month: m, year: y });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.exportExcel = async (req, res) => {
  try {
    const { month, year, employeeId } = req.query;
    const query = {};

    if (month && year) {
      const startDate = moment(`${year}-${month}-01`).startOf('month').toDate();
      const endDate = moment(`${year}-${month}-01`).endOf('month').toDate();
      query.date = { $gte: startDate, $lte: endDate };
    }
    if (employeeId) query.employee = employeeId;

    const records = await Attendance.find(query)
      .populate('employee', 'firstName lastName employeeId department')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ date: 1 });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('سجل الحضور');
    sheet.columns = [
      { header: 'رقم الموظف', key: 'empId', width: 15 },
      { header: 'الاسم', key: 'name', width: 25 },
      { header: 'القسم', key: 'dept', width: 20 },
      { header: 'التاريخ', key: 'date', width: 15 },
      { header: 'وقت الحضور', key: 'checkIn', width: 15 },
      { header: 'وقت الانصراف', key: 'checkOut', width: 15 },
      { header: 'ساعات العمل', key: 'hours', width: 15 },
      { header: 'التأخير (د)', key: 'late', width: 12 },
      { header: 'الإضافي (د)', key: 'overtime', width: 12 },
      { header: 'الحالة', key: 'status', width: 12 },
    ];

    records.forEach((r) => {
      sheet.addRow({
        empId: r.employee?.employeeId,
        name: `${r.employee?.firstName} ${r.employee?.lastName}`,
        dept: r.employee?.department?.name || '',
        date: moment(r.date).format('YYYY-MM-DD'),
        checkIn: r.checkIn || '',
        checkOut: r.checkOut || '',
        hours: r.workingHours ? (r.workingHours / 60).toFixed(1) : '0',
        late: r.lateMinutes || 0,
        overtime: r.overtimeMinutes || 0,
        status: r.status,
      });
    });

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="attendance_${Date.now()}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getExcelTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('نموذج الحضور');
    sheet.columns = [
      { header: 'رقم الموظف (مطلوب)', key: 'empId', width: 20 },
      { header: 'التاريخ (YYYY-MM-DD)', key: 'date', width: 20 },
      { header: 'وقت الحضور (HH:MM)', key: 'checkIn', width: 20 },
      { header: 'وقت الانصراف (HH:MM)', key: 'checkOut', width: 20 },
      { header: 'ملاحظة', key: 'note', width: 25 },
    ];
    // Sample row
    sheet.addRow({ empId: 'EMP-0001', date: '2024-01-15', checkIn: '09:00', checkOut: '17:00', note: '' });
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6366F1' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance_template.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};
