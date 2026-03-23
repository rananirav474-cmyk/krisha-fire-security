const Attendance = require('../models/Attendance');
const Guard = require('../models/Guard');
const Overtime = require('../models/Overtime');

// return a combined list of guards and team members
exports.getAllMembers = async (req, res) => {
  try {
    const guards = await Guard.find().select('name phone employmentType');
    const team = await require('../models/Team').find().select('name phone designation');
    // tag each with its model type so front-end can differentiate if needed
    const formatted = [
      ...guards.map(g => ({ ...g.toObject(), memberModel: 'Guard' })),
      ...team.map(t => ({ ...t.toObject(), memberModel: 'Team' }))
    ];
    res.status(200).json(formatted);
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// attendanceRecords items must include { memberId, memberModel, date, status }
exports.markBulkAttendance = async (req, res) => {
  try {
    const { attendanceRecords } = req.body;
    const operations = attendanceRecords.map((record) => {
      const setObj = {
        status: record.status,
        markedBy: 'Admin'
      };
      // store legacy id fields as well for easier migration
      if (record.memberModel === 'Guard') {
        setObj.guardId = record.memberId;
      } else if (record.memberModel === 'Team') {
        setObj.teamId = record.memberId;
      }
      return {
        updateOne: {
          filter: { memberId: record.memberId, memberModel: record.memberModel, date: record.date },
          update: { $set: setObj },
          upsert: true
        }
      };
    });
    await Attendance.bulkWrite(operations);
    res.status(200).json({ message: "Success" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.query;
    let records = await Attendance.find({ date })
      .populate('memberId') // refPath will pick the correct model
      .populate('guardId')
      .populate('teamId');

    // backwards compatibility: if legacy guardId/teamId exists, copy it to memberId
    records = records.map(r => {
      if (!r.memberId) {
        if (r.guardId) {
          r.memberId = r.guardId;
          r.memberModel = 'Guard';
        } else if (r.teamId) {
          r.memberId = r.teamId;
          r.memberModel = 'Team';
        }
      }
      // also populate model if missing but memberId exists
      if (!r.memberModel) {
        if (r.guardId) r.memberModel = 'Guard';
        else if (r.teamId) r.memberModel = 'Team';
      }
      return r;
    });

    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// history by member (guard or team). client must supply memberModel query param when using this route.
exports.getMemberHistoryByDate = async (req, res) => {
  try {
    const { memberId } = req.params;
    const { memberModel, startDate, endDate } = req.query; // Expecting YYYY-MM-DD strings and model

    if (!memberModel) {
      return res.status(400).json({ message: 'memberModel query parameter is required' });
    }

    // build query that checks both new memberId field and any legacy guardId/teamId
    let query = {
      $or: [
        { memberId: memberId, memberModel },
        { guardId: memberId },
        { teamId: memberId }
      ]
    };

    // Filter by date range if provided
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    let history = await Attendance.find(query).sort({ date: -1 })
      .populate('memberId')
      .populate('guardId')
      .populate('teamId');
    history = history.map(r => {
      if (!r.memberId) {
        if (r.guardId) {
          r.memberId = r.guardId;
          r.memberModel = 'Guard';
        } else if (r.teamId) {
          r.memberId = r.teamId;
          r.memberModel = 'Team';
        }
      }
      if (!r.memberModel) {
        if (r.guardId) r.memberModel = 'Guard';
        else if (r.teamId) r.memberModel = 'Team';
      }
      return r;
    });
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// note: this action currently only supports guards; extend later if needed
exports.markOvertime = async (req, res) => {
  try {
    const { guardId, date, otHours } = req.body;
    const numOtHours = Number(otHours);
    
    // Update Attendance model
    await Attendance.updateOne(
      { memberId: guardId, memberModel: 'Guard', date },
      { $set: { otHours: numOtHours, guardId: guardId } },
      { upsert: true }
    );
    
    // Save to new Overtime model
    const dateObj = new Date(date);
    const month = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    await Overtime.updateOne(
      { guardId, date },
      { 
        $set: { 
          otHours: numOtHours,
          month: month,
          markedBy: 'Admin'
        } 
      },
      { upsert: true }
    );
    
    res.status(200).json({ message: "Overtime marked successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getOtHistory = async (req, res) => {
  try {
    const records = await Overtime.find()
      .populate('guardId', 'name phone email')
      .sort({ date: -1 });
    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getOtHistoryByGuard = async (req, res) => {
  try {
    const { guardId } = req.params;
    const records = await Overtime.find({ guardId })
      .populate('guardId', 'name phone email')
      .sort({ date: -1 });
    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getOtHistoryByMonth = async (req, res) => {
  try {
    const { guardId, month } = req.query;
    let query = {};
    if (guardId) query.guardId = guardId;
    if (month) query.month = month;
    
    const records = await Overtime.find(query)
      .populate('guardId', 'name phone email')
      .sort({ date: -1 });
    res.status(200).json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getOtSummary = async (req, res) => {
  try {
    const { guardId, month } = req.query;
    let query = {};
    if (guardId) query.guardId = guardId;
    if (month) query.month = month;
    
    const records = await Overtime.find(query);
    const totalOtHours = records.reduce((sum, r) => sum + (r.otHours || 0), 0);
    
    res.status(200).json({ 
      totalOtHours,
      totalOtAmount: totalOtHours * 200,
      recordCount: records.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAttendanceSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    // Get all members
    const guards = await Guard.find().select('name _id');
    const teams = await require('../models/Team').find().select('name _id');
    const allMembers = [
      ...guards.map(g => ({ _id: g._id, name: g.name, model: 'Guard' })),
      ...teams.map(t => ({ _id: t._id, name: t.name, model: 'Team' }))
    ];

    // Get attendance records for the date range
    let attendanceRecords = await Attendance.find({
      date: { $gte: startDate, $lte: endDate }
    });

    // Normalize records for backwards compatibility
    attendanceRecords = attendanceRecords.map(r => {
      if (!r.memberId) {
        if (r.guardId) {
          r.memberId = r.guardId;
          r.memberModel = 'Guard';
        } else if (r.teamId) {
          r.memberId = r.teamId;
          r.memberModel = 'Team';
        }
      }
      if (!r.memberModel) {
        if (r.guardId) r.memberModel = 'Guard';
        else if (r.teamId) r.memberModel = 'Team';
      }
      return r;
    });

    // Group by member
    const summary = allMembers.map(member => {
      const memberRecords = attendanceRecords.filter(record => 
        record.memberId && record.memberId.toString() === member._id.toString()
      );
      
      const totalDays = memberRecords.length;
      const present = memberRecords.filter(r => r.status === 'Present').length;
      const absent = memberRecords.filter(r => r.status === 'Absent').length;
      
      return {
        name: member.name,
        totalDays,
        present,
        absent
      };
    }).filter(s => s.totalDays > 0); // Only show members with attendance records

    res.status(200).json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};