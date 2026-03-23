const express = require('express');
const router = express.Router();
const guardController = require('../controllers/guardController');
// Import the Guard model so the /remove route can recognize it
const Guard = require('../models/Guard'); 

router.post('/add', guardController.addGuard);
router.get('/', guardController.getGuards);
router.post('/assign', guardController.assignGuard);
router.delete('/:id', guardController.deleteGuard);

// ADD THIS LINE - This is why Save Changes isn't working
router.put('/:id', guardController.updateGuard); 

// history lookup for a particular client
router.get('/history/:clientId', guardController.getHistoryByClient);
router.get('/history', guardController.getAllHistory);

router.post('/remove', async (req, res) => {
  try {
    const { guardId, clientId } = req.body;

    if (!guardId || !clientId) {
      return res.status(400).json({ message: "Guard ID and Client ID are required" });
    }

    // 1. Find the guard and clear their assignedSite field
    const guard = await Guard.findById(guardId);
    if (!guard) return res.status(404).json({ message: "Guard not found" });

    // Ensure the guard is actually assigned to the site being passed
    // Note: Use .toString() to compare MongoDB ObjectIds
    if (guard.assignedSite && guard.assignedSite.toString() !== clientId) {
      return res.status(400).json({ message: "Guard is not assigned to this site" });
    }

    guard.assignedSite = null;
    guard.status = 'Available'; 
    await guard.save();

    // also remove from client assignedGuards array if present
    await Client.findByIdAndUpdate(clientId, {
      $pull: { assignedGuards: guardId }
    });

    res.status(200).json({ 
      success: true, 
      message: "Guard unassigned successfully" 
    });
  } catch (err) {
    console.error("Backend Error:", err);
    res.status(500).json({ message: "Internal Server Error", error: err.message });
  }
});

module.exports = router;