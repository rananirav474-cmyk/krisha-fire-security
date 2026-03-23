const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
    // each inventory record is tied to one master item defined in the library
    masterItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MasterItem',
        required: true,
        unique: true
    },
    // legacy field for backward compatibility (not unique, sparse to avoid null conflicts)
    itemName: { type: String, default: null, sparse: true },
    stockQuantity: { type: Number, default: 0, min: 0 },
    // Tracking individual purchase records
    purchaseHistory: [{
        vendorName: { type: String, required: true }, // from whom the purchase was made
        quantityBought: { type: Number, required: true },
        purchasePricePerUnit: { type: Number, required: true },
        totalPurchaseAmount: { type: Number, required: true },
        purchaseDate: { type: Date, default: Date.now }
    }],
    lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Inventory', inventorySchema);