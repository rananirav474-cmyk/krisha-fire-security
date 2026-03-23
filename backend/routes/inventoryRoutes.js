const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');

// MUST use the controller to get the 'purchaseHistory' logic
router.get('/', inventoryController.getInventory);
router.post('/add', inventoryController.updateStock);

module.exports = router;