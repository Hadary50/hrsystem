const Employee = require('../employees/employee.model');
const Attendance = require('../attendance/attendance.model');
const moment = require('moment');
const { sendSuccess, sendError } = require('../../utils/response');

exports.getSummary = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const firstOfMonth = moment().startOf('month').toDate();
    const endOfMonth = moment().endOf('month').toDate();

    const [totalEmployees, activeEmployees, todayPresent, todayAbsent, monthlyStats, recentHires, deptStats, attendanceTrend] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: 'active' }),
      Attendance.countDocuments({ date: today, status: { $in: ['present', 'late'] } }),
      Attendance.countDocuments({ date: today, status: 'absent' }),
      Attendance.aggregate([
        { $match: { date: { $gte: firstOfMonth, $lte: endOfMonth }, deletedAt: null } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Employee.find({ status: 'active' }).sort({ createdAt: -1 }).limit(5).populate('department', 'name color').select('firstName lastName position department avatar hireDate'),
      Employee.aggregate([
        { $match: { deletedAt: null, status: 'active' } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
        { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
        { $project: { name: { $ifNull: ['$dept.name', 'غير محدد'] }, count: 1, color: '$dept.color' } },
        { $sort: { count: -1 } }, { $limit: 8 },
      ]),
      Attendance.aggregate([
        { $match: { date: { $gte: moment().subtract(6, 'days').startOf('day').toDate(), $lte: moment().endOf('day').toDate() }, deletedAt: null } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } }, absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const monthStats = monthlyStats.reduce((acc, s) => { acc[s._id] = s.count; return acc; }, {});
    const attendanceRate = activeEmployees > 0 ? Math.round((todayPresent / activeEmployees) * 100) : 0;

    return sendSuccess(res, {
      summary: {
        employees: { total: totalEmployees, active: activeEmployees, inactive: totalEmployees - activeEmployees },
        attendance: { todayPresent, todayAbsent, attendanceRate, monthly: monthStats },
        recentHires,
        departmentDistribution: deptStats,
        attendanceTrend,
      },
    }, 'تم جلب لوحة التحكم');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getKPIs = async (req, res) => {
  try {
    const firstOfMonth = moment().startOf('month').toDate();
    const endOfMonth = moment().endOf('month').toDate();

    const [activeEmployees, newEmployees, avgLate, totalOvertime] = await Promise.all([
      Employee.countDocuments({ status: 'active' }),
      Employee.countDocuments({ hireDate: { $gte: firstOfMonth, $lte: endOfMonth } }),
      Attendance.aggregate([{ $match: { date: { $gte: firstOfMonth, $lte: endOfMonth }, lateMinutes: { $gt: 0 } } }, { $group: { _id: null, avg: { $avg: '$lateMinutes' } } }]),
      Attendance.aggregate([{ $match: { date: { $gte: firstOfMonth, $lte: endOfMonth }, overtimeMinutes: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$overtimeMinutes' } } }]),
    ]);

    return sendSuccess(res, {
      kpis: {
        activeEmployees,
        newEmployeesThisMonth: newEmployees,
        avgLateMinutes: avgLate[0]?.avg?.toFixed(1) || 0,
        totalOvertimeHours: ((totalOvertime[0]?.total || 0) / 60).toFixed(1),
      },
    });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};
