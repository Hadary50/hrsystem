const Payroll = require('./payroll.model');
const Employee = require('../employees/employee.model');
const Attendance = require('../attendance/attendance.model');
const moment = require('moment');
const { generatePayslipPDF } = require('../../utils/pdf');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');

exports.getAll = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { month, year, status, department } = req.query;

    const query = {};
    if (month) query.month = Number(month);
    if (year) query.year = Number(year);
    if (status) query.status = status;

    if (department) {
      const empIds = await Employee.find({ department }).distinct('_id');
      query.employee = { $in: empIds };
    }

    const [payrolls, total] = await Promise.all([
      Payroll.find(query)
        .populate('employee', 'firstName lastName employeeId avatar position')
        .populate({ path: 'employee', populate: { path: 'department', select: 'name color' } })
        .skip(skip).limit(limit)
        .sort({ year: -1, month: -1 }),
      Payroll.countDocuments(query),
    ]);

    return sendPaginated(res, payrolls, total, page, limit, 'تم جلب الرواتب');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getById = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeId avatar position')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name nameEn color' } });
    if (!payroll) return sendError(res, 'سجل الراتب غير موجود', 404);
    return sendSuccess(res, { payroll });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.generate = async (req, res) => {
  try {
    const month = Number(req.body.month);
    const year = Number(req.body.year);
    const { employeeId } = req.body;

    if (!month || !year) return sendError(res, 'الشهر والسنة مطلوبان', 400);

    const query = { status: 'active' };
    if (employeeId) query._id = employeeId;
    const employees = await Employee.find(query).populate('department');

    if (employees.length === 0) return sendError(res, 'لم يتم العثور على موظفين نشطين');

    const startDate = moment(`${year}-${String(month).padStart(2, '0')}-01`, 'YYYY-MM-DD').startOf('month').toDate();
    const endDate = moment(startDate).endOf('month').toDate();
    const workingDaysInMonth = 22;

    const results = { generated: 0, skipped: 0, errors: [] };

    for (const emp of employees) {
      try {
        const existing = await Payroll.findOne({ employee: emp._id, month, year });
        if (existing && existing.status !== 'draft') {
          results.skipped++;
          results.errors.push(`تم اعتماد راتب ${emp.firstName} ${emp.lastName} مسبقاً`);
          continue;
        }

        // Get Attendance Stats for this month
        const attendanceAgg = await Attendance.aggregate([
          { $match: { employee: emp._id, date: { $gte: startDate, $lte: endDate }, deletedAt: null } },
          {
            $group: {
              _id: null,
              totalLateMinutes: { $sum: '$lateMinutes' },
              totalOvertimeMinutes: { $sum: '$overtimeMinutes' },
              absentDays: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
              presentDays: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
            }
          }
        ]);

        const stats = attendanceAgg[0] || { totalLateMinutes: 0, totalOvertimeMinutes: 0, absentDays: 0, presentDays: 0 };

        const basic = emp.salary?.basic || 0;
        const dayRate = basic > 0 ? basic / workingDaysInMonth : 0;
        const minuteRate = dayRate > 0 ? dayRate / (8 * 60) : 0;

        const lateDeduction = Math.round(stats.totalLateMinutes * minuteRate);
        const absenceDeduction = Math.round(stats.absentDays * dayRate);
        const overtimeBonus = Math.round(stats.totalOvertimeMinutes * minuteRate * 1.5);

        // Social insurance: 11% of basic
        const insurance = Math.round(basic * 0.11);
        // Income tax: 10% on amount above 5000
        const tax = basic > 5000 ? Math.round((basic - 5000) * 0.1) : 0;

        const payload = {
          employee: emp._id,
          month,
          year,
          basicSalary: basic,
          housingAllowance: emp.salary?.housing || 0,
          transportAllowance: emp.salary?.transport || 0,
          otherAllowances: (emp.salary?.food || 0) + (emp.salary?.other || 0),
          overtimeBonus,
          lateDeduction,
          absenceDeduction,
          insurance,
          tax,
          currency: emp.salary?.currency || 'EGP',
          generatedBy: req.user._id,
        };

        if (existing) {
          await Payroll.findByIdAndUpdate(existing._id, payload, { runValidators: true });
        } else {
          const newPayroll = new Payroll(payload);
          await newPayroll.save();
        }
        results.generated++;
      } catch (err) {
        results.errors.push(`خطأ في موظف ${emp.firstName} ${emp.lastName}: ${err.message}`);
      }
    }

    return sendSuccess(res, { results }, `تم توليد رواتب ${results.generated} موظف — تجاوز: ${results.skipped}`);
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, paymentMethod } = req.body;
    if (!['draft', 'approved', 'paid'].includes(status)) {
      return sendError(res, 'حالة غير صالحة', 400);
    }

    const payroll = await Payroll.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeId position avatar')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name nameEn color' } });

    if (!payroll) return sendError(res, 'سجل الراتب غير موجود', 404);
    if (payroll.status === 'paid') return sendError(res, 'لا يمكن تعديل راتب مدفوع', 400);

    payroll.status = status;
    if (status === 'approved') payroll.approvedBy = req.user._id;
    if (status === 'paid') {
      payroll.paymentDate = new Date();
      if (paymentMethod) payroll.paymentMethod = paymentMethod;
    }

    // Generate PDF payslip on approve
    if (status === 'approved') {
      try {
        const pdfPath = await generatePayslipPDF(payroll);
        payroll.payslipUrl = pdfPath;
      } catch (pdfErr) {
        console.error('PDF generation error:', pdfErr.message);
      }
    }

    await payroll.save();
    return sendSuccess(res, { payroll }, 'تم تحديث حالة الراتب بنجاح');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.delete = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) return sendError(res, 'السجل غير موجود', 404);
    if (payroll.status === 'paid') return sendError(res, 'لا يمكن حذف راتب مدفوع', 400);

    payroll.deletedAt = new Date();
    await payroll.save();
    return sendSuccess(res, {}, 'تم الحذف بنجاح');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) return sendError(res, 'السجل غير موجود', 404);
    const fields = ['rewards', 'bonus', 'annualProfitShare', 'penalties', 'otherDeductions'];
    if (req.body.adjustment) {
      const { type, amount, reason } = req.body.adjustment;
      if (fields.includes(type) && Number(amount) > 0) {
        payroll[type] = (payroll[type] || 0) + Number(amount);
        payroll.adjustments.push({ type, amount: Number(amount), reason: reason || '' });
      }
    } else {
      fields.forEach((f) => {
        if (req.body[f] !== undefined) payroll[f] = Number(req.body[f]) || 0;
      });
    }
    await payroll.save();
    return sendSuccess(res, { payroll }, 'تم تحديث بنود الراتب بنجاح');
  } catch (err) {
    next(err);
  }
};
