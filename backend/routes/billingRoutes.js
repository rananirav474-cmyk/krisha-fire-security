const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');

router.get('/pending', billingController.getPendingBilling);
router.post('/process', billingController.processInvoice);
router.get('/history', billingController.getBillingHistory);
router.get('/invoice/:id', billingController.viewInvoicePDF);

// ADD THIS LINE
router.post('/send-email/:id', billingController.sendEmail); 

module.exports = router;