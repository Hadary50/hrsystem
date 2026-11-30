const authService = require('./auth.service');
const { sendSuccess, sendError } = require('../../utils/response');

exports.register = async (req, res) => {
  try {
    const result = await authService.register(req.body);
    return sendSuccess(res, result, 'تم إنشاء الحساب بنجاح', 201);
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];
    const result = await authService.login(email, password, ip, userAgent);

    // Set refresh token in httpOnly cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 'تم تسجيل الدخول بنجاح');
  } catch (error) {
    return sendError(res, error.message, 401);
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const token = req.cookies.refreshToken || req.body.refreshToken;
    const result = await authService.refreshToken(token);

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return sendSuccess(res, { accessToken: result.accessToken }, 'تم تجديد الرمز بنجاح');
  } catch (error) {
    return sendError(res, error.message, 401);
  }
};

exports.logout = async (req, res) => {
  try {
    await authService.logout(req.user._id);
    res.clearCookie('refreshToken');
    return sendSuccess(res, {}, 'تم تسجيل الخروج بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const { resetToken } = await authService.forgotPassword(email);
    // In production, send email. For now return token (dev only)
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    return sendSuccess(res, 
      process.env.NODE_ENV === 'development' ? { resetUrl, resetToken } : {},
      'تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني'
    );
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    await authService.resetPassword(token, password);
    return sendSuccess(res, {}, 'تم إعادة تعيين كلمة المرور بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(req.user._id, currentPassword, newPassword);
    return sendSuccess(res, {}, 'تم تغيير كلمة المرور بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await authService.getProfile(req.user._id);
    return sendSuccess(res, { user }, 'تم جلب بيانات الحساب');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await authService.updateProfile(req.user._id, req.body);
    return sendSuccess(res, { user }, 'تم تحديث بيانات الحساب بنجاح');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const User = require('./auth.model');
    const users = await User.find().select('-refreshToken').sort({ createdAt: -1 });
    return sendSuccess(res, { users, total: users.length }, 'تم جلب المستخدمين');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const User = require('./auth.model');
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role, permissions: req.body.permissions || {} },
      { new: true, runValidators: true }
    );
    if (!user) return sendError(res, 'المستخدم غير موجود', 404);
    return sendSuccess(res, { user }, 'تم تحديث دور المستخدم');
  } catch (error) {
    return sendError(res, error.message);
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const User = require('./auth.model');
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 'المستخدم غير موجود', 404);
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    return sendSuccess(res, { user }, `تم ${user.isActive ? 'تفعيل' : 'تعطيل'} الحساب`);
  } catch (error) {
    return sendError(res, error.message);
  }
};
