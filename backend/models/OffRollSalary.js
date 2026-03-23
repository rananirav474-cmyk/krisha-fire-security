const mongoose = require('mongoose');

const OffRollSalarySchema = new mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    totalHours: { type: Number, required: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true }, // calculated as totalHours * 200
    paymentDate: { type: Date, default: Date.now },
    status: { type: String, default: 'Disbursed' }
}, { timestamps: true });

module.exports = mongoose.model('OffRollSalary', OffRollSalarySchema);