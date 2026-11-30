const Joi = require('joi');

exports.registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required().messages({
    'string.empty': 'الاسم مطلوب',
    'string.min': 'الاسم يجب أن يكون أكثر من حرفين',
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'صيغة البريد الإلكتروني غير صحيحة',
    'string.empty': 'البريد الإلكتروني مطلوب',
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
    'string.empty': 'كلمة المرور مطلوبة',
  }),
  role: Joi.string().valid('super_admin', 'admin', 'hr', 'accountant', 'sales', 'warehouse', 'manager', 'employee').optional(),
  phone: Joi.string().optional().allow(''),
});

exports.loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'صيغة البريد الإلكتروني غير صحيحة',
    'string.empty': 'البريد الإلكتروني مطلوب',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'كلمة المرور مطلوبة',
  }),
});

exports.forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'صيغة البريد الإلكتروني غير صحيحة',
    'string.empty': 'البريد الإلكتروني مطلوب',
  }),
});

exports.resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(6).required().messages({
    'string.min': 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
  }),
  confirmPassword: Joi.any().valid(Joi.ref('password')).required().messages({
    'any.only': 'كلمات المرور غير متطابقة',
  }),
});

exports.changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'string.empty': 'كلمة المرور الحالية مطلوبة',
  }),
  newPassword: Joi.string().min(6).required().messages({
    'string.min': 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل',
  }),
  confirmPassword: Joi.any().valid(Joi.ref('newPassword')).required().messages({
    'any.only': 'كلمات المرور غير متطابقة',
  }),
});

exports.validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const messages = error.details.map((d) => d.message).join(', ');
    return res.status(400).json({ success: false, message: messages });
  }
  next();
};
