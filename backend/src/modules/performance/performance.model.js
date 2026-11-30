const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  title: { type: String, required: true },
  description: { type: String },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  status: { type: String, enum: ['not_started', 'in_progress', 'completed'], default: 'not_started' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

const evaluationSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  evaluator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  
  // Scores out of 5
  workQuality: { type: Number, required: true, min: 1, max: 5 },
  punctuality: { type: Number, required: true, min: 1, max: 5 },
  teamwork: { type: Number, required: true, min: 1, max: 5 },
  communication: { type: Number, required: true, min: 1, max: 5 },
  
  overallScore: { type: Number, default: 0 },
  comments: { type: String },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

evaluationSchema.pre('save', function(next) {
  this.overallScore = (this.workQuality + this.punctuality + this.teamwork + this.communication) / 4;
  next();
});

goalSchema.pre(/^find/, function(next) { if (!this.getOptions().includeSoftDeleted) this.where({ deletedAt: null }); next(); });
evaluationSchema.pre(/^find/, function(next) { if (!this.getOptions().includeSoftDeleted) this.where({ deletedAt: null }); next(); });

module.exports = {
  Goal: mongoose.model('Goal', goalSchema),
  Evaluation: mongoose.model('Evaluation', evaluationSchema),
};
