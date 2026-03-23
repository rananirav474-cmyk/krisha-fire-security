const mongoose = require('mongoose');

const salaryInvoiceSchema = new mongoose.Schema({
  // polymorphic reference to either a Guard or a Team member
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'memberModel'
  },
  memberModel: {
    type: String,
    required: true,
    enum: ['Guard', 'Team']
  },
  // legacy fields kept for backward compatibility
  guardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guard' },
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },

  month: { type: String, required: true },

  baseSalary: { type: Number, required: true },
  absentDays: { type: Number, default: 0 },
  perDayRate: { type: Number, required: true },
  deduction: { type: Number, default: 0 },
  otHours: { type: Number, default: 0 },
  otAmount: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },

  emailSent: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('SalaryInvoice', salaryInvoiceSchema);
