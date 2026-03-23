// routes/settingsRoutes.js
const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

// Get current settings (public read access)
router.get('/', settingsController.getSettings);

// Update salary settings (admin only)
router.put('/salary', settingsController.updateSalarySettings);

// Individual salary adjustments (admin only)
router.post('/individual-salary', settingsController.addIndividualSalary);
router.delete('/individual-salary', settingsController.removeIndividualSalary);

// Get member salary info (public)
router.get('/member-salary/:memberId/:memberModel', settingsController.getMemberSalary);

// Get all members with salary info (for admin dashboard)
router.get('/all-salaries', settingsController.getAllMemberSalaries);

module.exports = router;