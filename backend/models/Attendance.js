// models/Attendance.js
const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
  // Generic member reference so we can track attendance for guards and team members
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'memberModel'
  },
  memberModel: {
    type: String,
    required: true,
    enum: ['Guard', 'Team']
  },
  // legacy fields kept for backwards compatibility and migration
  guardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Guard',
    index: true
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    index: true
  },
  date: { type: String, required: true }, 
  // Added 'Overtime' to the enum below
  status: { 
    type: String, 
    enum: ['Present', 'Absent', 'Half Day', 'Leave', 'Overtime'], 
    default: 'Present' 
  },
  otHours: { type: Number, default: 0 },
  markedBy: { type: String, default: 'Admin' }
}, { timestamps: true });

// whenever a document is saved/updated ensure legacy fields are migrated
AttendanceSchema.pre('save', function(next) {
  if (!this.memberId) {
    if (this.guardId) {
      this.memberId = this.guardId;
      this.memberModel = 'Guard';
    } else if (this.teamId) {
      this.memberId = this.teamId;
      this.memberModel = 'Team';
    }
  }
  next();
});

module.exports = mongoose.model('Attendance', AttendanceSchema);