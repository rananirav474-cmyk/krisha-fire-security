const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  clientName: { type: String, required: true }, // Changed from 'sender'
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  gstNo: { type: String },
  serviceType: { type: String, default: 'Security (Guards)' },
  guardCount: { type: String },
  eventDate: { type: Date },
  // list of guards currently/ever assigned (optional, kept by assign endpoint)
  assignedGuards: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Guard' }
  ],
  // team members assigned for installations/events
  assignedTeam: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Team' }
  ]
}, { timestamps: true });

// Exporting as Client
module.exports = mongoose.model('Client', clientSchema);