// models/Settings.js
const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
  // Salary Settings
  guardBaseSalary: {
    type: Number,
    default: 10000,
    min: 0
  },
  teamBaseSalary: {
    type: Number,
    default: 20000,
    min: 0
  },

  // Individual Salary Adjustments
  individualSalaries: [{
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'individualSalaries.memberModel'
    },
    memberModel: {
      type: String,
      required: true,
      enum: ['Guard', 'Team']
    },
    adjustedSalary: {
      type: Number,
      required: true,
      min: 0
    },
    reason: {
      type: String,
      trim: true
    },
    effectiveFrom: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],

  // System Settings
  overtimeRate: {
    type: Number,
    min: 0
  },


  // Access Control
  adminUsers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    email: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['boss', 'admin', 'manager'],
      default: 'admin'
    }
  }]
}, {
  timestamps: true
});

// Ensure only one settings document exists
SettingsSchema.pre('save', async function() {
  if (this.isNew) {
    const existing = await this.constructor.findOne();
    if (existing) {
      throw new Error('Only one settings document can exist');
    }
  }
});

// Static method to get current settings
SettingsSchema.statics.getCurrentSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};


module.exports = mongoose.model('Settings', SettingsSchema);