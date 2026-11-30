const Department = require('./department.model');
const { sendSuccess, sendError, getPaginationParams, sendPaginated } = require('../../utils/response');

exports.getAll = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, isActive } = req.query;

    const query = {};
    if (search) query.name = new RegExp(search, 'i');
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const [departments, total] = await Promise.all([
      Department.find(query)
        .populate('manager', 'name avatar')
        .populate('employeeCount')
        .skip(skip).limit(limit)
        .sort({ name: 1 }),
      Department.countDocuments(query),
    ]);

    return sendPaginated(res, departments, total, page, limit, 'تم جلب الأقسام');
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.getById = async (req, res) => {
  try {
    const dept = await Department.findById(req.params.id)
      .populate('manager', 'name avatar email')
      .populate('employeeCount');
    if (!dept) return sendError(res, 'القسم غير موجود', 404);
    return sendSuccess(res, { department: dept });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.create = async (req, res) => {
  try {
    const dept = await Department.create(req.body);
    return sendSuccess(res, { department: dept }, 'تم إنشاء القسم بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.update = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dept) return sendError(res, 'القسم غير موجود', 404);
    return sendSuccess(res, { department: dept }, 'تم تحديث القسم بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.delete = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, { deletedAt: new Date() }, { new: true });
    if (!dept) return sendError(res, 'القسم غير موجود', 404);
    return sendSuccess(res, {}, 'تم حذف القسم بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.getStats = async (req, res) => {
  try {
    const Employee = require('../employees/employee.model');
    const stats = await Department.aggregate([
      { $match: { deletedAt: null } },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: 'department',
          as: 'employees',
        },
      },
      {
        $project: {
          name: 1,
          color: 1,
          employeeCount: { $size: '$employees' },
          avgSalary: { $avg: '$employees.salary.basic' },
        },
      },
    ]);
    return sendSuccess(res, { stats });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};
