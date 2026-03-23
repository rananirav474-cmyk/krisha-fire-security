const mongoose = require('mongoose');

const BillingSchema = new mongoose.Schema({
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    clientName: { type: String, required: true },
    equipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'FireEquipment' },
    equipmentType: { type: String },
    totalAmount: { type: Number, required: true },
    pricePerUnit: { type: Number },
    quantity: { type: Number },
    installationCharge: { type: Number },
    status: { type: String, default: 'Paid' },
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Billing', BillingSchema);