const express = require('express');
const router = express.Router();
const equipmentController = require('../controllers/equipmentController');

// GET all equipment (Read)
router.get('/list', equipmentController.getAllEquipment);

// POST specific routes (must come before generic :id routes)
router.post('/confirm-installation/:id', equipmentController.confirmInstallation);
router.post('/add', equipmentController.addEquipment);
router.post('/generate-bill/:id', require('../controllers/equipmentController').generateEquipmentBill);

// PUT update equipment (Update)
router.put('/update/:id', equipmentController.updateEquipment);

// DELETE equipment (Delete)
router.delete('/delete/:id', equipmentController.deleteEquipment);

// GET view bill
router.get('/view-bill/:id', require('../controllers/equipmentController').viewEquipmentBill);

module.exports = router;