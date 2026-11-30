const jwt = require('jsonwebtoken');
const User = require('../modules/auth/auth.model');
const { sendError } = require('../utils/response');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return sendError(res, 'غير مصرح – يرجى تسجيل الدخول أولاً', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password -refreshToken');

    if (!user) {
      return sendError(res, 'المستخدم غير موجود', 401);
    }

    if (!user.isActive) {
      return sendError(res, 'الحساب موقوف – تواصل مع المسؤول', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 'انتهت صلاحية الجلسة – يرجى تسجيل الدخول مجدداً', 401);
    }
    return sendError(res, 'رمز غير صالح', 401);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, `دور "${req.user.role}" لا يملك صلاحية للوصول إلى هذا المورد`, 403);
    }
    next();
  };
};

const checkPermission = (module, action) => {
  return (req, res, next) => {
    const superAdminRoles = ['super_admin', 'admin'];
    if (superAdminRoles.includes(req.user.role)) {
      return next();
    }

    const hasPermission = req.user.permissions &&
      req.user.permissions[module] &&
      req.user.permissions[module].includes(action);

    if (!hasPermission) {
      return sendError(res, 'ليس لديك صلاحية لتنفيذ هذا الإجراء', 403);
    }
    next();
  };
};

module.exports = { protect, authorize, checkPermission };
