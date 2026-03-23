const mongoose = require('mongoose');

const GuardSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  // UPDATED: Email made required and lowercase to ensure invoice delivery works
  email: { type: String, required: true, lowercase: true, trim: true }, 
  age: { type: Number, required: true },
  experience: { type: Number, required: true },

  // NEW FIELD: Useful for GPay automation if guards have different UPI IDs
  upiId: { type: String, default: "" }, 

  employmentType: { 
    type: String, 
    enum: ['On Roll', 'Off Roll'], 
    required: true,
    default: 'On Roll' 
  },
  role: { 
    type: String, 
    enum: ['Guard'], 
    default: 'Guard' 
  },
  assignedSite: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Client', 
    default: null 
  },
  status: { type: String, default: 'Available' },
  // HISTORY: track every deployment and relief event
  assignmentHistory: [
    {
      client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
      assignedAt: { type: Date, default: Date.now },
      relievedAt: { type: Date }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Guard', GuardSchema);