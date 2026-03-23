// routes/reports.js
const express = require('express');
const router = express.Router();
const Client = require('./Client');
const Guard = require('./Guard');
const Attendance = require('./Attendance');
const Billing = require('./Billing');
const Salary = require('./Salary');
const Inventory = require('./Inventory');

router.get('/summary', async (req, res) => {
    try {
        const clients = await Client.find();
        const guards = await Guard.find();
        const attendance = await Attendance.find();
        const bills = await Billing.find();
        const salaries = await Salary.find();
        const inventory = await Inventory.find();

        res.json({
            clients,
            guards,
            attendance,
            bills,
            salaries,
            inventory
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;