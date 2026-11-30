const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('./auth.model');

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
  return { accessToken, refreshToken };
};

exports.register = async (userData) => {
  const existing = await User.findOne({ email: userData.email });
  if (existing) throw new Error('البريد الإلكتروني مستخدم مسبقاً');

  const user = await User.create(userData);
  const { accessToken, refreshToken } = generateTokens(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      language: user.language,
      theme: user.theme,
    },
    accessToken,
    refreshToken,
  };
};

exports.login = async (email, password, ip, userAgent) => {
  const user = await User.findOne({ email }).select('+password +refreshToken +activityLog');
  if (!user) throw new Error('بيانات تسجيل الدخول غير صحيحة');
  if (!user.isActive) throw new Error('الحساب موقوف – تواصل مع المسؤول');

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new Error('بيانات تسجيل الدخول غير صحيحة');

  const { accessToken, refreshToken } = generateTokens(user._id);
  user.refreshToken = refreshToken;
  user.lastLogin = new Date();
  user.lastLoginIp = ip;
  user.logActivity('login', 'تسجيل دخول ناجح', ip, userAgent);
  await user.save({ validateBeforeSave: false });

  return {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      permissions: user.permissions,
      language: user.language,
      theme: user.theme,
      lastLogin: user.lastLogin,
    },
    accessToken,
    refreshToken,
  };
};

exports.refreshToken = async (token) => {
  if (!token) throw new Error('Refresh token مطلوب');
  
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new Error('Refresh token غير صالح أو منتهي الصلاحية');
  }

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== token) {
    throw new Error('Refresh token غير صالح');
  }

  const { accessToken, refreshToken } = generateTokens(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

exports.forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) throw new Error('لا يوجد حساب مرتبط بهذا البريد الإلكتروني');

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  await user.save({ validateBeforeSave: false });

  return { resetToken, user };
};

exports.resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) throw new Error('رمز إعادة التعيين غير صالح أو منتهي الصلاحية');

  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshToken = undefined;
  await user.save();

  return user;
};

exports.changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new Error('المستخدم غير موجود');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) throw new Error('كلمة المرور الحالية غير صحيحة');

  user.password = newPassword;
  await user.save();
  return user;
};

exports.logout = async (userId) => {
  await User.findByIdAndUpdate(userId, { refreshToken: null });
};

exports.getProfile = async (userId) => {
  return User.findById(userId).populate('employeeRef', 'department position');
};

exports.updateProfile = async (userId, updates) => {
  const allowed = ['name', 'phone', 'language', 'theme', 'avatar'];
  const filtered = {};
  allowed.forEach((key) => { if (updates[key] !== undefined) filtered[key] = updates[key]; });
  return User.findByIdAndUpdate(userId, filtered, { new: true, runValidators: true });
};
