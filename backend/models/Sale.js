const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  masterItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MasterItem', required: true },
  equipmentName: String, // For display purposes
  quantity: { type: Number, required: true },
  pricePerUnit: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  notes: String
});

module.exports = mongoose.model('Sale', saleSchema);