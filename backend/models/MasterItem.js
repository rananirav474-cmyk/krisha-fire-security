const mongoose = require('mongoose');

const masterItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    category: { type: String, required: true },
    capacity: { type: String },
    sellingPrice: { type: Number, required: true, min: 0 },
    imageUrl: { type: String },
    vendorName: { type: String },
    createdAt: { type: Date, default: Date.now }
});

// clean up inventory when a master item is removed via Model.remove()/findByIdAndDelete etc.
masterItemSchema.pre('remove', async function(next) {
    try {
        const Inventory = require('./Inventory');
        await Inventory.deleteMany({ masterItem: this._id });
        next();
    } catch (err) {
        next(err);
    }
});

module.exports = mongoose.model('MasterItem', masterItemSchema);