const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'اسم الشيفت مطلوب'],
    trim: true,
  },
  startTime: {
    type: String,
    required: [true, 'وقت البداية مطلوب'],
    match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'صيغة الوقت غير صحيحة (HH:mm)'],
  },
  endTime: {
    type: String,
    required: [true, 'وقت النهاية مطلوب'],
    match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'صيغة الوقت غير صحيحة (HH:mm)'],
  },
  color: {
    type: String,
    default: '#0d6efd',
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  }
}, {
  timestamps: true,
});

module.exports = mongoose.model('Shift', shiftSchema);
