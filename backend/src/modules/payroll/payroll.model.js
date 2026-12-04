const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true,
  },
  month: { type: Number, required: true }, // 1-12
  year: { type: Number, required: true },  // e.g. 2024
  
  // Earnings
  basicSalary: { type: Number, default: 0 },
  housingAllowance: { type: Number, default: 0 },
  transportAllowance: { type: Number, default: 0 },
  otherAllowances: { type: Number, default: 0 },
  overtimeBonus: { type: Number, default: 0 },
  commission: { type: Number, default: 0 }, // For sales
  rewards: { type: Number, default: 0 },
  bonus: { type: Number, default: 0 },
  annualProfitShare: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },

  // Deductions
  lateDeduction: { type: Number, default: 0 },
  absenceDeduction: { type: Number, default: 0 },
  insurance: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  loans: { type: Number, default: 0 },
  penalties: { type: Number, default: 0 },
  otherDeductions: { type: Number, default: 0 },
  totalDeductions: { type: Number, default: 0 },
  adjustments: [{
    type: { type: String, enum: ['rewards', 'bonus', 'annualProfitShare', 'penalties', 'otherDeductions'] },
    amount: { type: Number, default: 0 },
    reason: { type: String, trim: true, default: '' },
    date: { type: Date, default: Date.now },
  }],

  // Summary
  netSalary: { type: Number, default: 0 },
  currency: { type: String, default: 'EGP' },
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'approved', 'paid'],
    default: 'draft',
  },
  paymentDate: { type: Date },
  paymentMethod: { type: String, enum: ['bank_transfer', 'cash', 'cheque'], default: 'bank_transfer' },
  
  // Meta
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  payslipUrl: { type: String }, // Path to generated PDF
  deletedAt: { type: Date, default: null },
}, {
  timestamps: true,
});

// Ensure one payroll per employee per month
payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });
payrollSchema.index({ status: 1 });

payrollSchema.pre('save', function (next) {
  this.totalEarnings = this.basicSalary + this.housingAllowance + this.transportAllowance + this.otherAllowances + this.overtimeBonus + this.commission + (this.rewards || 0) + (this.bonus || 0) + (this.annualProfitShare || 0);
  this.totalDeductions = this.lateDeduction + this.absenceDeduction + this.insurance + this.tax + this.loans + (this.penalties || 0) + this.otherDeductions;
  this.netSalary = this.totalEarnings - this.totalDeductions;
  next();
});

payrollSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeSoftDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

module.exports = mongoose.model('Payroll', payrollSchema);
