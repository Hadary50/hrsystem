const Leave = require('./leave.model');
const Employee = require('../employees/employee.model');
const moment = require('moment');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');

exports.getAll = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, type, employeeId } = req.query;

    const query = {};
    if (status) query.status = status;
    if (type) query.type = type;
    if (employeeId) query.employee = employeeId;

    // If regular employee, only show their leaves
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ userRef: req.user._id });
      if (!emp) return sendError(res, 'لم يتم العثور على ملف الموظف الخاص بك', 404);
      query.employee = emp._id;
    }

    const [leaves, total] = await Promise.all([
      Leave.find(query)
        .populate('employee', 'firstName lastName employeeId avatar department')
        .populate('approvedBy', 'name')
        .skip(skip).limit(limit)
        .sort({ createdAt: -1 }),
      Leave.countDocuments(query),
    ]);

    return sendPaginated(res, leaves, total, page, limit, 'تم جلب طلبات الإجازات');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.requestLeave = async (req, res) => {
  try {
    let empId = req.body.employee;
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ userRef: req.user._id });
      if (!emp) return sendError(res, 'لم يتم العثور على ملف الموظف', 404);
      empId = emp._id;
    }

    const { type, startDate, endDate, reason } = req.body;
    
    const start = moment(startDate);
    const end = moment(endDate);
    if (end.isBefore(start)) return sendError(res, 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية', 400);
    
    // Calculate days excluding weekends (basic implementation)
    let days = 0;
    const current = start.clone();
    while (current.isSameOrBefore(end)) {
      if (current.day() !== 5 && current.day() !== 6) days++; // Skip Friday(5) and Saturday(6)
      current.add(1, 'days');
    }

    if (days === 0) return sendError(res, 'الفترة المحددة لا تحتوي على أيام عمل', 400);

    // Check balance for annual/sick
    const employee = await Employee.findById(empId);
    if (['annual', 'sick', 'emergency'].includes(type)) {
      const balance = employee.leaveBalance[type];
      if (balance < days) return sendError(res, `رصيد إجازاتك (${balance} يوم) لا يكفي لهذه المدة (${days} يوم)`, 400);
    }

    const leave = await Leave.create({
      employee: empId,
      type,
      startDate,
      endDate,
      days,
      reason,
      attachmentUrl: req.file ? `/uploads/documents/${req.file.filename}` : null,
    });

    return sendSuccess(res, { leave }, 'تم تقديم طلب الإجازة بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const leave = await Leave.findById(req.params.id);
    if (!leave) return sendError(res, 'الطلب غير موجود', 404);
    if (leave.status !== 'pending') return sendError(res, 'الطلب تم الرد عليه مسبقاً', 400);

    leave.status = status;
    leave.approvedBy = req.user._id;
    if (status === 'rejected') leave.rejectionReason = rejectionReason;

    // Deduct balance if approved
    if (status === 'approved' && ['annual', 'sick', 'emergency'].includes(leave.type)) {
      const emp = await Employee.findById(leave.employee);
      emp.leaveBalance[leave.type] -= leave.days;
      await emp.save();
    }

    await leave.save();
    return sendSuccess(res, { leave }, `تم ${status === 'approved' ? 'قبول' : 'رفض'} الإجازة بنجاح`);
  } catch (error) {
    return sendError(res, error.message);
  }
};
