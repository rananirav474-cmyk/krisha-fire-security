// controllers/settingsController.js
const Settings = require('../models/Settings');
const Guard = require('../models/Guard');
const Team = require('../models/Team');

// Middleware to check if user is admin/boss
const requireAdmin = (req, res, next) => {
  // For now, we'll use a simple header check
  // In production, implement proper JWT authentication
  const isAdmin = req.headers['x-admin-access'] === 'true' ||
                  req.headers['authorization']?.includes('admin');

  if (!isAdmin) {
    return res.status(403).json({
      error: 'Access denied. Admin privileges required.'
    });
  }
  next();
};

// Get current settings
exports.getSettings = async (req, res) => {
  try {
    const settings = await Settings.getCurrentSettings();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update salary settings
exports.updateSalarySettings = async (req, res) => {
  try {
    const { guardBaseSalary, teamBaseSalary, overtimeRate } = req.body;

    const settings = await Settings.getCurrentSettings();

    if (guardBaseSalary !== undefined) settings.guardBaseSalary = guardBaseSalary;
    if (teamBaseSalary !== undefined) settings.teamBaseSalary = teamBaseSalary;
    if (overtimeRate !== undefined) settings.overtimeRate = overtimeRate;

    await settings.save();
    res.json({ message: 'Salary settings updated successfully', settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Add individual salary adjustment
exports.addIndividualSalary = async (req, res) => {
  try {
    const { memberId, memberModel, adjustedSalary, reason } = req.body;

    if (!memberId || !memberModel || !adjustedSalary) {
      return res.status(400).json({ error: 'memberId, memberModel, and adjustedSalary are required' });
    }

    if (!['Guard', 'Team'].includes(memberModel)) {
      return res.status(400).json({ error: 'memberModel must be Guard or Team' });
    }

    const settings = await Settings.getCurrentSettings();

    // Check if adjustment already exists for this member
    const existingIndex = settings.individualSalaries.findIndex(
      adj => adj.memberId.toString() === memberId && adj.memberModel === memberModel && adj.isActive
    );

    if (existingIndex >= 0) {
      // Update existing adjustment
      settings.individualSalaries[existingIndex].adjustedSalary = adjustedSalary;
      settings.individualSalaries[existingIndex].reason = reason;
      settings.individualSalaries[existingIndex].effectiveFrom = new Date();
    } else {
      // Add new adjustment
      settings.individualSalaries.push({
        memberId,
        memberModel,
        adjustedSalary,
        reason,
        effectiveFrom: new Date(),
        isActive: true
      });
    }

    await settings.save();
    res.json({ message: 'Individual salary adjustment saved successfully', settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Remove individual salary adjustment
exports.removeIndividualSalary = async (req, res) => {
  try {
    const { memberId, memberModel } = req.body;

    const settings = await Settings.getCurrentSettings();

    const adjustmentIndex = settings.individualSalaries.findIndex(
      adj => adj.memberId.toString() === memberId && adj.memberModel === memberModel && adj.isActive
    );

    if (adjustmentIndex >= 0) {
      settings.individualSalaries[adjustmentIndex].isActive = false;
      await settings.save();
      res.json({ message: 'Individual salary adjustment removed successfully' });
    } else {
      res.status(404).json({ error: 'Active salary adjustment not found' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get individual salary for a member
exports.getMemberSalary = async (req, res) => {
  try {
    const { memberId, memberModel } = req.params;

    const settings = await Settings.getCurrentSettings();

    // Find active individual adjustment
    const individualAdjustment = settings.individualSalaries.find(
      adj => adj.memberId.toString() === memberId &&
             adj.memberModel === memberModel &&
             adj.isActive
    );

    let baseSalary;
    if (memberModel === 'Guard') {
      const guard = await Guard.findById(memberId);
      baseSalary = settings.guardBaseSalary; // All guards have same base salary now
    } else if (memberModel === 'Team') {
      baseSalary = settings.teamBaseSalary;
    }

    const finalSalary = individualAdjustment ? individualAdjustment.adjustedSalary : baseSalary;

    res.json({
      baseSalary,
      adjustedSalary: individualAdjustment?.adjustedSalary || null,
      finalSalary,
      hasAdjustment: !!individualAdjustment,
      adjustmentReason: individualAdjustment?.reason || null,
      effectiveFrom: individualAdjustment?.effectiveFrom || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all members with their current salaries
exports.getAllMemberSalaries = async (req, res) => {
  try {
    const settings = await Settings.getCurrentSettings();

    const guards = await Guard.find({ employmentType: 'On Roll' });
    const teams = await Team.find({ employmentStatus: 'Active' });

    const guardSalaries = guards.map(guard => {
      const individualAdjustment = settings.individualSalaries.find(
        adj => adj.memberId.toString() === guard._id.toString() &&
               adj.memberModel === 'Guard' &&
               adj.isActive
      );

      const baseSalary = guard.role === 'Guard' ? settings.guardBaseSalary : settings.managerBaseSalary;
      const finalSalary = individualAdjustment ? individualAdjustment.adjustedSalary : baseSalary;

      return {
        _id: guard._id,
        name: guard.name,
        email: guard.email,
        role: guard.role,
        memberModel: 'Guard',
        baseSalary,
        adjustedSalary: individualAdjustment?.adjustedSalary || null,
        finalSalary,
        hasAdjustment: !!individualAdjustment,
        adjustmentReason: individualAdjustment?.reason || null
      };
    });

    const teamSalaries = teams.map(team => {
      const individualAdjustment = settings.individualSalaries.find(
        adj => adj.memberId.toString() === team._id.toString() &&
               adj.memberModel === 'Team' &&
               adj.isActive
      );

      const baseSalary = settings.teamBaseSalary;
      const finalSalary = individualAdjustment ? individualAdjustment.adjustedSalary : baseSalary;

      return {
        _id: team._id,
        name: team.name,
        email: team.email,
        role: team.designation,
        memberModel: 'Team',
        baseSalary,
        adjustedSalary: individualAdjustment?.adjustedSalary || null,
        finalSalary,
        hasAdjustment: !!individualAdjustment,
        adjustmentReason: individualAdjustment?.reason || null
      };
    });

    res.json([...guardSalaries, ...teamSalaries]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
