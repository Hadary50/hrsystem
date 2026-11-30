const mongoose = require('mongoose');
const { ATTENDANCE_STATUS } = require('../../config/constants');

const attendanceSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: [true, 'الموظف مطلوب'],
  },
  date: {
    type: Date,
    required: [true, 'التاريخ مطلوب'],
  },
  checkIn: { type: String }, // "09:15"
  checkOut: { type: String }, // "17:30"
  checkInTime: { type: Date },
  checkOutTime: { type: Date },
  status: {
    type: String,
    enum: Object.values(ATTENDANCE_STATUS),
    default: ATTENDANCE_STATUS.ABSENT,
  },
  workingHours: { type: Number, default: 0 }, // in minutes
  overtimeMinutes: { type: Number, default: 0 },
  lateMinutes: { type: Number, default: 0 },
  earlyLeaveMinutes: { type: Number, default: 0 },
  gracePeriod: { type: Number, default: 15 }, // minutes
  note: { type: String },
  source: {
    type: String,
    enum: ['manual', 'fingerprint', 'system'],
    default: 'manual',
  },
  importedFrom: { type: String }, // Excel filename
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  deletedAt: { type: Date, default: null },
}, {
  timestamps: true,
});

// Compound index: one record per employee per day
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ status: 1 });

// Soft delete filter
attendanceSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeSoftDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

// Calculate working hours before save
attendanceSchema.pre('save', function (next) {
  if (this.checkIn && this.checkOut) {
    const [inH, inM] = this.checkIn.split(':').map(Number);
    const [outH, outM] = this.checkOut.split(':').map(Number);
    const inMinutes = inH * 60 + inM;
    const outMinutes = outH * 60 + outM;
    this.workingHours = Math.max(0, outMinutes - inMinutes);
  }
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
