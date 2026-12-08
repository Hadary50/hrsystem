const Employee = require('./employee.model');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');
const path = require('path');
const ExcelJS = require('exceljs');

exports.getAll = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, department, status, employmentType, gender } = req.query;

    const query = {};
    if (search && search.trim()) {
      const words = search.trim().split(/\s+/);
      query.$and = words.map((w) => {
        const r = new RegExp(w, 'i');
        return {
          $or: [
            { firstName: r },
            { lastName: r },
            { arabicName: r },
            { englishName: r },
            { email: r },
            { employeeId: r },
            { biometricId: r },
            { position: r },
          ],
        };
      });
    }
    if (department) query.department = department;
    if (status) query.status = status;
    if (employmentType) query.employmentType = employmentType;
    if (gender) query.gender = gender;

    const [employees, total] = await Promise.all([
      Employee.find(query)
        .populate('department', 'name color')
        .populate('manager', 'firstName lastName avatar')
        .populate('shift', 'name color startTime endTime')
        .skip(skip).limit(limit)
        .sort({ createdAt: -1 }),
      Employee.countDocuments(query),
    ]);

    return sendPaginated(res, employees, total, page, limit, 'تم جلب الموظفين');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('department', 'name color')
      .populate('manager', 'firstName lastName avatar email')
      .populate('shift', 'name color startTime endTime');
    if (!employee) return sendError(res, 'الموظف غير موجود', 404);
    return sendSuccess(res, { employee });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.create = async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) data.avatar = `/uploads/photos/${req.file.filename}`;

    // Parse nested JSON fields
    if (typeof data.salary === 'string') data.salary = JSON.parse(data.salary);
    if (typeof data.address === 'string') data.address = JSON.parse(data.address);
    if (typeof data.emergencyContacts === 'string') data.emergencyContacts = JSON.parse(data.emergencyContacts);
    if (typeof data.workingHours === 'string') data.workingHours = JSON.parse(data.workingHours);

    const employee = await Employee.create(data);
    await employee.populate('department', 'name color');
    return sendSuccess(res, { employee }, 'تم إضافة الموظف بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.update = async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) data.avatar = `/uploads/photos/${req.file.filename}`;
    if (typeof data.salary === 'string') data.salary = JSON.parse(data.salary);
    if (typeof data.address === 'string') data.address = JSON.parse(data.address);
    if (typeof data.emergencyContacts === 'string') data.emergencyContacts = JSON.parse(data.emergencyContacts);
    if (typeof data.workingHours === 'string') data.workingHours = JSON.parse(data.workingHours);

    const employee = await Employee.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true })
      .populate('department', 'name color')
      .populate('manager', 'firstName lastName avatar');

    if (!employee) return sendError(res, 'الموظف غير موجود', 404);
    return sendSuccess(res, { employee }, 'تم تحديث بيانات الموظف بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.delete = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { deletedAt: new Date(), status: 'terminated' },
      { new: true }
    );
    if (!employee) return sendError(res, 'الموظف غير موجود', 404);
    return sendSuccess(res, {}, 'تم حذف الموظف بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) return sendError(res, 'لم يتم رفع أي ملف', 400);
    const employee = await Employee.findById(req.params.id);
    if (!employee) return sendError(res, 'الموظف غير موجود', 404);

    employee.documents.push({
      name: req.body.name || req.file.originalname,
      type: req.body.type || 'other',
      url: `/uploads/documents/${req.file.filename}`,
      expiryDate: req.body.expiryDate || null,
    });
    await employee.save();
    return sendSuccess(res, { documents: employee.documents }, 'تم رفع الوثيقة بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.getStats = async (req, res) => {
  try {
    const [total, active, byDept, byGender, newThisMonth] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: 'active' }),
      Employee.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
        { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
        { $project: { name: { $ifNull: ['$dept.name', 'غير محدد'] }, count: 1, color: '$dept.color' } },
      ]),
      Employee.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$gender', count: { $sum: 1 } } },
      ]),
      Employee.countDocuments({
        hireDate: { $gte: new Date(new Date().setDate(1)) },
      }),
    ]);

    return sendSuccess(res, { stats: { total, active, inactive: total - active, byDepartment: byDept, byGender, newThisMonth } });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.exportExcel = async (req, res) => {
  try {
    const employees = await Employee.find().populate('department', 'name').lean();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('الموظفون');

    sheet.columns = [
      { header: 'رقم الموظف', key: 'employeeId', width: 15 },
      { header: 'الاسم الأول', key: 'firstName', width: 20 },
      { header: 'اسم العائلة', key: 'lastName', width: 20 },
      { header: 'البريد الإلكتروني', key: 'email', width: 30 },
      { header: 'الهاتف', key: 'phone', width: 15 },
      { header: 'القسم', key: 'department', width: 20 },
      { header: 'المسمى الوظيفي', key: 'position', width: 25 },
      { header: 'الراتب الأساسي', key: 'basicSalary', width: 15 },
      { header: 'تاريخ التعيين', key: 'hireDate', width: 15 },
      { header: 'الحالة', key: 'status', width: 12 },
    ];

    employees.forEach((emp) => {
      sheet.addRow({
        employeeId: emp.employeeId,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        phone: emp.phone,
        department: emp.department?.name || '',
        position: emp.position,
        basicSalary: emp.salary?.basic || 0,
        hireDate: emp.hireDate ? new Date(emp.hireDate).toLocaleDateString('ar-EG') : '',
        status: emp.status,
      });
    });

    // Style header
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="employees_${Date.now()}.xlsx"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    return sendError(res, error.message, 500);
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
    
    const headers = [];
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = cell.value?.toString()?.trim() || '';
    });

    const getVal = (row, names, fallbackIdx) => {
      for (const n of names) {
        const idx = headers.findIndex(h => h && h.includes(n));
        if (idx > 0) {
          const v = row.getCell(idx).value;
          if (v !== null && v !== undefined) return v.toString().trim();
        }
      }
      if (fallbackIdx) {
        const v = row.getCell(fallbackIdx).value;
        return v !== null && v !== undefined ? v.toString().trim() : '';
      }
      return '';
    };

    sheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const employeeId = getVal(row, ['كود الموظف', 'الكود الوظيفي', 'رقم الموظف'], 1);
      if (!employeeId) return;

      const arabicName = getVal(row, ['الاسم بالعربية', 'الاسم باللغة العربية', 'الاسم عربي'], 2);
      const englishName = getVal(row, ['الاسم بالإنجليزية', 'الاسم باللغة الإنجليزية', 'الاسم انجلش'], 3);
      const full = (arabicName || englishName || '').trim();
      const parts = full.split(/\s+/);

      rows.push({
        employeeId,
        biometricId: getVal(row, ['كود البصمة', 'البصمة']) || employeeId,
        arabicName,
        englishName,
        firstName: parts[0] || 'موظف',
        lastName: parts.slice(1).join(' ') || parts[0] || employeeId,
        position: getVal(row, ['المسمى الوظيفي', 'الوظيفة'], 7) || 'موظف',
        nationalId: getVal(row, ['الرقم القومي']),
        phone: getVal(row, ['رقم التليفون', 'رقم الموبايل', 'الموبايل', 'الهاتف'], 5),
        hireDate: getVal(row, ['يوم التوظيف', 'تاريخ التعيين']) || new Date(),
        dateOfBirth: getVal(row, ['تاريخ الميلاد']) || null,
        restDays: getVal(row, ['أيام الراحة', 'ايام الراحة']),
        notes: getVal(row, ['ملاحظات']),
        workLocation: getVal(row, ['الموقع']),
        email: getVal(row, ['البريد', 'الإيميل'], 4) || `emp_${employeeId}@jkfacilities.com`,
        gender: getVal(row, ['الجنس'], 6) === 'أنثى' ? 'female' : 'male',
        basicSalary: Number(getVal(row, ['الراتب'], 8)) || 0,
      });
    });

    const Department = require('../departments/department.model');
    const defaultDept = await Department.findOne();

    for (const row of rows) {
      try {
        if (!row.firstName) {
          results.failed++;
          results.errors.push(`الموظف ${row.employeeId}: الاسم الأول مطلوب`);
          continue;
        }

        await Employee.findOneAndUpdate(
          { employeeId: row.employeeId },
          {
            employeeId: row.employeeId,
            biometricId: row.biometricId || row.employeeId,
            arabicName: row.arabicName || '',
            englishName: row.englishName || '',
            firstName: row.firstName,
            lastName: row.lastName,
            email: row.email,
            phone: row.phone,
            nationalId: row.nationalId || '',
            gender: row.gender,
            collarType: req.body.collarType || 'white_collar',
            position: row.position,
            workLocation: row.workLocation || '',
            restDays: row.restDays || '',
            notes: row.notes || '',
            dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : null,
            department: defaultDept ? defaultDept._id : null,
            hireDate: row.hireDate ? new Date(row.hireDate) : new Date(),
            salary: { basic: row.basicSalary },
            status: 'active',
            deletedAt: null,
          },
          { upsert: true, new: true }
        );
        
        results.success++;
      } catch (err) {
        results.failed++;
        results.errors.push(`خطأ في ${row.employeeId}: ${err.message}`);
      }
    }

    // Clean up uploaded file
    const fs = require('fs');
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

    return sendSuccess(res, { results }, `تم الاستيراد: ${results.success} سجل ناجح، ${results.failed} فاشل`);
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getExcelTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('نموذج الموظفين');
    sheet.columns = [
      { header: 'رقم الموظف في البصمة (مهم جداً)', key: 'empId', width: 25 },
      { header: 'الاسم الأول', key: 'firstName', width: 20 },
      { header: 'اسم العائلة', key: 'lastName', width: 20 },
      { header: 'البريد الإلكتروني', key: 'email', width: 30 },
      { header: 'الهاتف', key: 'phone', width: 15 },
      { header: 'النوع (ذكر/أنثى)', key: 'gender', width: 15 },
      { header: 'المسمى الوظيفي', key: 'position', width: 25 },
      { header: 'الراتب الأساسي', key: 'basicSalary', width: 15 },
    ];
    
    sheet.addRow({
      empId: '1',
      firstName: 'أحمد',
      lastName: 'محمد',
      email: 'ahmed@company.com',
      phone: '01012345678',
      gender: 'ذكر',
      position: 'مهندس',
      basicSalary: 5000
    });

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6366F1' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="employees_template.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};
