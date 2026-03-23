const mongoose = require("mongoose");

const equipmentInvoiceSchema = new mongoose.Schema({
  equipmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Equipment"
  },
  clientName: String,
  clientPhone: String,
  // ADDED: clientEmail to store the email at the time of billing
  clientEmail: { 
    type: String, 
    lowercase: true, 
    trim: true 
  },
  address: String,
  equipmentType: String,
  capacity: String,
  quantity: Number,
  pricePerUnit: Number,
  installationCharge: Number,
  totalAmount: Number,
  billingDate: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model("EquipmentInvoice", equipmentInvoiceSchema);