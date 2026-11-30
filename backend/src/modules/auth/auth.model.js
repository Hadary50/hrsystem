const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../../config/constants');

const permissionsSchema = new mongoose.Schema({
  employees: { type: [String], default: [] },
  attendance: { type: [String], default: [] },
  payroll: { type: [String], default: [] },
  leaves: { type: [String], default: [] },
  recruitment: { type: [String], default: [] },
  performance: { type: [String], default: [] },
  crm: { type: [String], default: [] },
  sales: { type: [String], default: [] },
  inventory: { type: [String], default: [] },
  purchasing: { type: [String], default: [] },
  accounting: { type: [String], default: [] },
  assets: { type: [String], default: [] },
  projects: { type: [String], default: [] },
  tickets: { type: [String], default: [] },
  reports: { type: [String], default: [] },
  settings: { type: [String], default: [] },
}, { _id: false });

const activityLogSchema = new mongoose.Schema({
  action: String,
  description: String,
  ip: String,
  userAgent: String,
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'الاسم مطلوب'],
    trim: true,
    minlength: [2, 'الاسم يجب أن يكون أكثر من حرفين'],
    maxlength: [100, 'الاسم طويل جداً'],
  },
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'صيغة البريد الإلكتروني غير صحيحة'],
  },
  password: {
    type: String,
    required: [true, 'كلمة المرور مطلوبة'],
    minlength: [6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'],
    select: false,
  },
  role: {
    type: String,
    enum: Object.values(ROLES),
    default: ROLES.EMPLOYEE,
  },
  permissions: {
    type: permissionsSchema,
    default: () => ({}),
  },
  avatar: { type: String, default: null },
  phone: { type: String, trim: true },
  employeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  isActive: { type: Boolean, default: true },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: { type: String, select: false },
  emailVerificationExpires: { type: Date, select: false },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
  refreshToken: { type: String, select: false },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, select: false },
  lastLogin: { type: Date },
  lastLoginIp: { type: String },
  activityLog: { type: [activityLogSchema], default: [], select: false },
  language: { type: String, enum: ['ar', 'en'], default: 'ar' },
  theme: { type: String, enum: ['light', 'dark'], default: 'light' },
  deletedAt: { type: Date, default: null },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ deletedAt: 1 });

// Pre-save: hash password
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method: compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method: log activity
userSchema.methods.logActivity = function (action, description, ip, userAgent) {
  this.activityLog.push({ action, description, ip, userAgent });
  if (this.activityLog.length > 50) {
    this.activityLog = this.activityLog.slice(-50);
  }
};

// Soft delete filter
userSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeSoftDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
