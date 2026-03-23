const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema({
    clientName: { type: String, required: true },
    clientPhone: { type: String, required: true },
    // ADDED: Client Email field for digital invoicing
    clientEmail: { 
        type: String, 
        required: true, 
        lowercase: true, 
        trim: true 
    },
    address: { type: String }, 
    equipmentNeeded: { type: Number }, 
    // pointer to master library record; makes it easy to look up name/capacity/image
    masterItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MasterItem',
        required: true
    },
    // Also store capacity separately so we don't have to populate when displaying
    capacity: { type: String, required: true }, 
    locationOnSite: { type: String },
    installationDate: { type: Date, required: true },
    status: { 
        type: String, 
        default: 'Functional',
        enum: ['Functional', 'Needs Refilling', 'Expired', 'Damaged', 'Invoiced', 'Successfully Inserted']
    },
    pricePerUnit: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    isBilled: { type: Boolean, default: false },

    // track deployed team members to this equipment site
    assignedTeam: [
        { type: mongoose.Schema.Types.ObjectId, ref: 'Team' }
    ]
    
}, { timestamps: true });

module.exports = mongoose.model('Equipment', equipmentSchema);