const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');

// Fetch all personnel (guards + team)
router.get('/all-members', attendanceController.getAllMembers);

// Save bulk attendance
router.post('/bulk', attendanceController.markBulkAttendance);

// Fetch history by date
router.get('/history', attendanceController.getAttendanceByDate);
 
// History for a particular member (guard or team)
// requires query param memberModel=Guard|Team
router.get('/history/:memberId', attendanceController.getMemberHistoryByDate);

// Mark overtime
router.post('/mark-ot', attendanceController.markOvertime);

// Get OT history
router.get('/ot-history', attendanceController.getOtHistory);

// NEW: OT history by guard
router.get('/ot-history/guard/:guardId', attendanceController.getOtHistoryByGuard);

// NEW: OT history by month
router.get('/ot-by-month', attendanceController.getOtHistoryByMonth);

// NEW: OT summary
router.get('/ot-summary', attendanceController.getOtSummary);

// NEW: Attendance summary for reports
router.get('/summary', attendanceController.getAttendanceSummary);

module.exports = router;