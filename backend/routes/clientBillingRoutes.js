const express = require('express');
const router = express.Router();
// IMPORTANT: Make sure both are destructured here
const { sendClientInvoice, getBillingHistory } = require('../controllers/clientBillingController');

// POST: /api/client-billing/send
router.post('/send', sendClientInvoice);

// GET: /api/client-billing/history
router.get('/history', getBillingHistory);

module.exports = router;