const mongoose = require('mongoose');

const OvertimeSchema = new mongoose.Schema({
  guardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guard', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD format
  otHours: { type: Number, required: true, min: 0 },
  month: { type: String }, // 'February 2026' for easier monthly queries
  markedBy: { type: String, default: 'Admin' }
}, { timestamps: true });

module.exports = mongoose.model('Overtime', OvertimeSchema);
