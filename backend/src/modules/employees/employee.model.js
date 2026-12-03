const mongoose = require('mongoose');

const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  relationship: { type: String },
  phone: { type: String, required: true },
}, { _id: false });

const salarySchema = new mongoose.Schema({
  basic: { type: Number, default: 0, min: 0 },
  housing: { type: Number, default: 0 },
  transport: { type: Number, default: 0 },
  food: { type: Number, default: 0 },
  other: { type: Number, default: 0 },
  currency: { type: String, default: 'EGP' },
}, { _id: false });

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['national_id', 'passport', 'contract', 'certificate', 'other'], default: 'other' },
  url: { type: String, required: true },
  expiryDate: { type: Date },
  uploadedAt: { type: Date, default: Date.now },
});

const employeeSchema = new mongoose.Schema({
  employeeId: {
    type: String,
    unique: true,
    trim: true,
  },
  firstName: {
    type: String,
    required: [true, 'الاسم الأول مطلوب'],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, 'اسم العائلة مطلوب'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  phone: { type: String, trim: true },
  phone2: { type: String, trim: true },
  nationalId: { type: String, trim: true },
  arabicName: { type: String, trim: true, default: '' },
  englishName: { type: String, trim: true, default: '' },
  insuranceNumber: { type: String, trim: true, default: '' },
  biometricId: { type: String, trim: true, default: '' },
  workLocation: { type: String, trim: true, default: '' },
  restDays: { type: String, trim: true, default: '' },
  leaveBalance: { type: Number, default: 21 },
  notes: { type: String, trim: true, default: '' },
  avatar: { type: String, default: null },
  gender: { type: String, enum: ['male', 'female'], required: true },
  dateOfBirth: { type: Date },
  maritalStatus: { type: String, enum: ['single', 'married', 'divorced', 'widowed'], default: 'single' },
  nationality: { type: String, default: 'مصري' },
  address: {
    street: String,
    city: String,
    state: String,
    country: { type: String, default: 'مصر' },
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: [true, 'القسم مطلوب'],
  },
  position: { type: String, required: [true, 'المسمى الوظيفي مطلوب'], trim: true },
  employmentType: {
    type: String,
    enum: ['full_time', 'part_time', 'contract', 'intern'],
    default: 'full_time',
  },
  collarType: {
    type: String,
    enum: ['white_collar', 'blue_collar'],
    default: 'white_collar',
  },
  hireDate: { type: Date, required: [true, 'تاريخ التعيين مطلوب'] },
  contractDuration: { type: String, trim: true, default: '' },
  contractEndDate: { type: Date, default: null },
  terminationDate: { type: Date, default: null },
  terminationReason: { type: String, trim: true, default: '' },
  offboarding: {
    assetsReturned: { type: Boolean, default: false },
    papersCompleted: { type: Boolean, default: false },
    duesSettled: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '' },
  },
  salary: { type: salarySchema, default: () => ({}) },
  workingHours: {
    start: { type: String, default: '09:00' },
    end: { type: String, default: '17:00' },
    daysPerWeek: { type: Number, default: 5 },
  },
  shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift' },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  documents: { type: [documentSchema], default: [] },
  emergencyContacts: { type: [emergencyContactSchema], default: [] },
  leaveBalance: {
    annual: { type: Number, default: 21 },
    sick: { type: Number, default: 14 },
    emergency: { type: Number, default: 3 },
  },
  bankAccount: {
    bankName: String,
    accountNumber: String,
    iban: String,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'terminated', 'on_leave'],
    default: 'active',
  },
  userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  deletedAt: { type: Date, default: null },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual: full name
employeeSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual: total salary
employeeSchema.virtual('totalSalary').get(function () {
  const s = this.salary || {};
  return (s.basic || 0) + (s.housing || 0) + (s.transport || 0) + (s.food || 0) + (s.other || 0);
});

// Indexes
employeeSchema.index({ email: 1 });
employeeSchema.index({ department: 1 });
employeeSchema.index({ status: 1 });
employeeSchema.index({ employeeId: 1 });
employeeSchema.index({ deletedAt: 1 });
employeeSchema.index({ '$**': 'text' });

// Auto-generate employee ID only if not provided
employeeSchema.pre('save', async function (next) {
  if (!this.employeeId) {
    const count = await mongoose.model('Employee').countDocuments();
    this.employeeId = `EMP-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Soft delete filter
employeeSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeSoftDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

module.exports = mongoose.model('Employee', employeeSchema);
