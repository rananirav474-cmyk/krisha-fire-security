const express = require('express');
const router = express.Router();
const teamCtrl = require('../controllers/teamController');

// Debugging tip: If any of these are undefined, the server crashes
router.get('/', teamCtrl.getAllMembers);
router.post('/add', teamCtrl.addTeamMember);
router.post('/assign', teamCtrl.assignMember);
router.get('/history/:siteType/:siteId', teamCtrl.getHistoryBySite);
router.get('/history', teamCtrl.getAllHistory);

// Check if teamCtrl.updateMember actually exists
router.put('/:id', teamCtrl.updateMember); 
router.delete('/:id', teamCtrl.deleteMember);

module.exports = router;