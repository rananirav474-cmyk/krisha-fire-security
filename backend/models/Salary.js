const mongoose = require('mongoose');

const SalarySchema = new mongoose.Schema({
    guardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guard' },
    guardName: { type: String, required: true },
    amount: { type: Number, required: true },
    month: { type: String, required: true }, // e.g., "2023-10"
    paymentDate: { type: Date, default: Date.now },
    status: { type: String, default: 'Disbursed' }
});

module.exports = mongoose.model('Salary', SalarySchema);