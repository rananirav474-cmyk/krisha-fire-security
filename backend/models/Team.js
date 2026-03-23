const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  address: { type: String, default: '' },
  designation: { type: String, default: '' },
  employmentStatus: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },

  status: { type: String, default: 'Available', enum: ['Available', 'Deployed'] },

  // polymorphic reference: can point to Client or Equipment
  assignedSite: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'assignedModel',
    default: null
  },
  assignedModel: {
    type: String,
    enum: ['Client', 'Equipment'],
    default: 'Client'
  },

  // keep history of all assignments/releases with model information
  assignmentHistory: [
    {
      site: { type: mongoose.Schema.Types.ObjectId, refPath: 'assignmentHistory.siteModel' },
      siteModel: { type: String, enum: ['Client', 'Equipment'] },
      assignedAt: { type: Date, default: Date.now },
      relievedAt: { type: Date }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Team', teamSchema);