const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String },
  phone: { type: String },
  company: { type: String },
  address: { type: String },
  type: { type: String, enum: ['individual', 'corporate'], default: 'individual' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

const leadSchema = new mongoose.Schema({
  title: { type: String, required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  // If no customer yet, store basic info
  contactName: { type: String },
  contactEmail: { type: String },
  contactPhone: { type: String },
  
  source: { type: String, enum: ['website', 'referral', 'social_media', 'cold_call', 'other'], default: 'other' },
  status: { 
    type: String, 
    enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'], 
    default: 'new' 
  },
  value: { type: Number, default: 0 },
  currency: { type: String, default: 'EGP' },
  expectedCloseDate: { type: Date },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

customerSchema.pre(/^find/, function(next) { if (!this.getOptions().includeSoftDeleted) this.where({ deletedAt: null }); next(); });
leadSchema.pre(/^find/, function(next) { if (!this.getOptions().includeSoftDeleted) this.where({ deletedAt: null }); next(); });

module.exports = {
  Customer: mongoose.model('Customer', customerSchema),
  Lead: mongoose.model('Lead', leadSchema),
};
