const mongoose = require('mongoose');

const jobPostSchema = new mongoose.Schema({
  title: { type: String, required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  type: { type: String, enum: ['full_time', 'part_time', 'contract', 'internship'], default: 'full_time' },
  location: { type: String, default: 'On-site' },
  description: { type: String, required: true },
  requirements: { type: [String], default: [] },
  status: { type: String, enum: ['open', 'closed', 'draft'], default: 'draft' },
  vacancies: { type: Number, default: 1 },
  closingDate: { type: Date },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

const applicantSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPost', required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  cvUrl: { type: String, required: true },
  coverLetter: { type: String },
  portfolioUrl: { type: String },
  status: {
    type: String,
    enum: ['new', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'],
    default: 'new',
  },
  rating: { type: Number, min: 1, max: 5, default: 0 },
  interviewerNotes: { type: String },
  appliedAt: { type: Date, default: Date.now },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

jobPostSchema.pre(/^find/, function(next) { if (!this.getOptions().includeSoftDeleted) this.where({ deletedAt: null }); next(); });
applicantSchema.pre(/^find/, function(next) { if (!this.getOptions().includeSoftDeleted) this.where({ deletedAt: null }); next(); });

module.exports = {
  JobPost: mongoose.model('JobPost', jobPostSchema),
  Applicant: mongoose.model('Applicant', applicantSchema),
};
