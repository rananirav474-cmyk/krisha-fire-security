// models/Lead.js
const mongoose = require('mongoose');

const LeadSchema = new mongoose.Schema({
    clientName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    source: { type: String, default: 'Google Search' }, // Updated
    serviceType: { 
        type: String, 
        enum: ['Guard Requirement', 'Fire Equipment'],
        default: 'Guard Requirement'
    },
    handler: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    handlerAssignedAt: { type: Date },
    guardCount: { type: Number },
    equipmentType: { type: String }, // for fire equipment leads
    capacity: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    eventLocation: { type: String }, // Added
    requirement: { type: String },
    status: { type: String, default: 'Discuss' },
    convertedClientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    convertedEquipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Lead', LeadSchema);