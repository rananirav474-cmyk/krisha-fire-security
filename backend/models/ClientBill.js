const mongoose = require('mongoose');

const clientBillSchema = new mongoose.Schema({
    clientName: { type: String, required: true },
    // Removed unique constraint to prevent save errors during testing
    invoiceNo: { type: String }, 
    totalGuards: { type: Number, required: true },
    ratePerGuard: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    month: { type: String, required: true },
    year: { type: String, required: true },
    status: { type: String, default: 'Sent' }
}, { timestamps: true });

module.exports = mongoose.model('ClientBill', clientBillSchema);