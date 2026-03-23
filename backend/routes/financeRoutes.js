const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');

/* =========================
   PAYROLL
========================= */
router.get('/payroll-data', financeController.getPayrollData);
router.post('/generate-salary-invoice', financeController.generateSalaryInvoice);
router.post('/send-salary-invoice/:id', financeController.sendSalaryInvoice);
router.get('/salary-history', financeController.getSalaryHistory);

/* =========================
   OFF-ROLL
========================= */
router.post('/create-off-roll-salary', financeController.createOffRollSalary);
router.post('/send-off-roll-invoice/:id', financeController.sendOffRollInvoice);
router.get('/off-roll-history', financeController.getOffRollHistory);

// ✅ ADD THIS
router.get("/salary/summary", async (req, res) => {
  try {
    const SalaryInvoice = require("../models/SalaryInvoice");

    const invoices = await SalaryInvoice.find();

    const totalPaid = invoices.reduce(
      (sum, inv) => sum + (inv.totalAmount || 0),
      0
    );

    // compute current month string (based on payment date)
    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    // use the invoice creation timestamp to determine when salary was paid
    const currentMonthPaid = invoices.reduce((sum, inv) => {
      const paidDate = new Date(inv.createdAt || inv.updatedAt || inv.date);
      const mString = paidDate.toLocaleString('default', { month: 'long', year: 'numeric' });
      return mString === currentMonth ? sum + (inv.totalAmount || 0) : sum;
    }, 0);

    res.json({
      currentMonthPaid,
      totalSalaryPaid: totalPaid,
      salaryInvoices: invoices.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
