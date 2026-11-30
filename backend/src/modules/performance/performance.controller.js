const { Goal, Evaluation } = require('./performance.model');
const Employee = require('../employees/employee.model');
const { sendSuccess, sendError } = require('../../utils/response');

// Goals
exports.getGoals = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ userRef: req.user._id });
      if(emp) query.employee = emp._id;
    } else if (req.query.employeeId) {
      query.employee = req.query.employeeId;
    }

    const goals = await Goal.find(query).populate('employee', 'firstName lastName avatar position').sort({ endDate: 1 });
    return sendSuccess(res, { goals });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.createGoal = async (req, res) => {
  try {
    const goal = await Goal.create({ ...req.body, createdBy: req.user._id });
    return sendSuccess(res, { goal }, 'تم إضافة الهدف بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateGoalProgress = async (req, res) => {
  try {
    const { progress, status } = req.body;
    const goal = await Goal.findByIdAndUpdate(req.params.id, { progress, status }, { new: true });
    if(!goal) return sendError(res, 'الهدف غير موجود', 404);
    return sendSuccess(res, { goal }, 'تم تحديث نسبة الإنجاز');
  } catch (error) {
    return sendError(res, error.message);
  }
};

// Evaluations
exports.getEvaluations = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ userRef: req.user._id });
      if(emp) query.employee = emp._id;
    } else if (req.query.employeeId) {
      query.employee = req.query.employeeId;
    }
    
    if (req.query.month) query.month = req.query.month;
    if (req.query.year) query.year = req.query.year;

    const evaluations = await Evaluation.find(query)
      .populate('employee', 'firstName lastName avatar department')
      .populate('evaluator', 'name')
      .sort({ year: -1, month: -1 });
    return sendSuccess(res, { evaluations });
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

exports.createEvaluation = async (req, res) => {
  try {
    const existing = await Evaluation.findOne({ employee: req.body.employee, month: req.body.month, year: req.body.year });
    if (existing) return sendError(res, 'يوجد تقييم مسبق لهذا الموظف في هذا الشهر', 400);

    const evaluation = await Evaluation.create({ ...req.body, evaluator: req.user._id });
    return sendSuccess(res, { evaluation }, 'تم حفظ التقييم بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};
