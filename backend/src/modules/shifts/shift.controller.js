const Shift = require('./shift.model');
const { sendSuccess, sendError } = require('../../utils/response');

exports.getAll = async (req, res) => {
  try {
    const shifts = await Shift.find({}).sort({ createdAt: -1 });
    return sendSuccess(res, { shifts }, 'تم جلب الشيفتات');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.create = async (req, res) => {
  try {
    const shift = await Shift.create(req.body);
    return sendSuccess(res, { shift }, 'تم إنشاء الشيفت بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.update = async (req, res) => {
  try {
    const shift = await Shift.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!shift) return sendError(res, 'الشيفت غير موجود', 404);
    return sendSuccess(res, { shift }, 'تم تحديث الشيفت بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.delete = async (req, res) => {
  try {
    const shift = await Shift.findByIdAndDelete(req.params.id);
    if (!shift) return sendError(res, 'الشيفت غير موجود', 404);
    return sendSuccess(res, {}, 'تم حذف الشيفت بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};
