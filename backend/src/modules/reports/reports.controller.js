const Employee = require('../employees/employee.model');
const Attendance = require('../attendance/attendance.model');
const Payroll = require('../payroll/payroll.model');
const Leave = require('../leaves/leave.model');
const { sendSuccess } = require('../../utils/response');

exports.employeesReport = async (req, res, next) => {
  try {
    const employees = await Employee.find({ deletedAt: null })
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { employees }, 'تم جلب تقرير الموظفين');
  } catch (err) { next(err); }
};

exports.attendanceReport = async (req, res, next) => {
  try {
    const records = await Attendance.find()
      .populate('employee', 'firstName lastName employeeId')
      .sort({ date: -1 })
      .limit(500)
      .lean();
    return sendSuccess(res, { records }, 'تم جلب تقرير الحضور');
  } catch (err) { next(err); }
};

exports.payrollReport = async (req, res, next) => {
  try {
    const payrolls = await Payroll.find({ deletedAt: null })
      .populate('employee', 'firstName lastName employeeId')
      .sort({ year: -1, month: -1 })
      .limit(500)
      .lean();
    return sendSuccess(res, { payrolls }, 'تم جلب تقرير الرواتب');
  } catch (err) { next(err); }
};

exports.leavesReport = async (req, res, next) => {
  try {
    const leaves = await Leave.find()
      .populate('employee', 'firstName lastName employeeId')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    return sendSuccess(res, { leaves }, 'تم جلب تقرير الإجازات');
  } catch (err) { next(err); }
};

exports.turnoverReport = async (req, res, next) => {
  try {
    const employees = await Employee.find({ deletedAt: null }).lean();
    const isLeft = (e) => e.status === 'inactive' || e.status === 'terminated';
    const calc = (list) => {
      const total = list.length;
      const left = list.filter(isLeft).length;
      const rate = total > 0 ? ((left / total) * 100).toFixed(1) : '0.0';
      return { total, left, rate };
    };
    const white = calc(employees.filter((e) => (e.collarType || 'white_collar') === 'white_collar'));
    const blue = calc(employees.filter((e) => e.collarType === 'blue_collar'));
    const overall = calc(employees);
    return sendSuccess(res, { overall, white, blue, employees }, 'تم جلب تقرير التيرن أوفر');
  } catch (err) { next(err); }
};
