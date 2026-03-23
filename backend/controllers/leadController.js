const Lead = require('../models/Lead');


// 1. ADD NEW LEAD (The 'leadSerial' is handled by the Model's pre-save hook)
// routes/leads.js or controllers/leadController.js
exports.createLead = async (req, res) => {
    try {
        // Destructure all fields from the frontend request
        const { 
            clientName, phone, email, source, 
            guardCount, startDate, endDate, 
            eventLocation, requirement, status,
            serviceType, handler
        } = req.body;

        const newLead = new Lead({
            clientName, phone, email, source,
            guardCount, startDate, endDate,
            eventLocation, requirement, status,
            serviceType, handler
        });
        if (handler) {
            newLead.handlerAssignedAt = new Date();
        }

        const savedLead = await newLead.save();
        res.status(201).json(savedLead);
    } catch (err) {
        // This sends the specific error to your terminal so you can see WHY it failed
        console.error("Database Save Error:", err); 
        res.status(500).json({ message: "Internal Server Error", error: err.message });
    }
};

// 2. GET ALL LEADS (Sorted by newest first)
exports.getLeads = async (req, res) => {
    try {
        const leads = await Lead.find().sort({ createdAt: -1 });
        res.status(200).json(leads);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 3. GET MARKETING SOURCE ANALYTICS (For your Monthly Report cards)
exports.getLeadAnalytics = async (req, res) => {
    try {
        // This groups leads by source and counts them
        const stats = await Lead.aggregate([
            {
                $group: {
                    _id: "$source",
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } } // Show most successful source first
        ]);
        res.status(200).json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 4. UPDATE STATUS (Convert from 'New' to 'In Discussion' or 'Lost')
exports.updateLeadStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const lead = await Lead.findById(id);
        if (!lead) return res.status(404).json({ message: 'Lead not found' });
        const wasConfirmed = lead.status === 'Confirm';
        lead.status = status;
        if (!wasConfirmed && status === 'Confirm') {
            // TODO: conversion logic could be placed here if needed
            // for now, conversion handled in route update
        }
        const updatedLead = await lead.save();
        res.status(200).json(updatedLead);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};