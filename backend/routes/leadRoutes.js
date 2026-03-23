// routes/leadRoutes.js
const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const Client = require('../models/Client');
const Equipment = require('../models/Equipment');
const Inventory = require('../models/Inventory');
const MasterItem = require('../models/MasterItem');
// we may also need Team when referencing handler history, but not here


// GET all leads (supports optional query filters for clientName/phone)
router.get('/', async (req, res) => {
    try {
        const { clientName, phone } = req.query;
        const filter = {};
        if (clientName) filter.clientName = clientName;
        if (phone) filter.phone = phone;

        const leads = await Lead.find(filter)
            .populate('handler', 'name phone email')
            .sort({ createdAt: -1 });
        res.json(leads);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new lead (regular create)
router.post('/', async (req, res) => {
    try {
        const lead = new Lead(req.body);
        if (lead.handler && !lead.handlerAssignedAt) {
            lead.handlerAssignedAt = new Date();
        }
        const saved = await lead.save();

        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// POST /convert/:id - convert confirmed lead into client or equipment record
router.post('/convert/:id', async (req, res) => {
    try {
        const lead = await Lead.findById(req.params.id);
        if (!lead) return res.status(404).json({ message: "Lead not found" });

        // mark lead as confirmed if not already
        lead.status = 'Confirm';

        let result;
        if (lead.serviceType === 'Fire Equipment') {
            // find or create default master item
            let defaultMaster = await MasterItem.findOne({ name: 'Fire Extinguisher', capacity: '1kg' });
            if (!defaultMaster) {
                defaultMaster = new MasterItem({
                    name: 'Fire Extinguisher',
                    category: 'Fire Safety Equipment',
                    capacity: '1kg',
                    purchasePricePerUnit: 500,
                    vendorName: 'Default Vendor'
                });
                await defaultMaster.save();
            }

            const quantityNeeded = lead.guardCount || 1;

            // Create equipment without stock checking (stock checked at installation confirmation)
            const newEquip = new Equipment({
                clientName: lead.clientName,
                clientPhone: lead.phone,
                clientEmail: lead.email || 'no-email@example.com',
                address: lead.eventLocation || 'N/A',
                equipmentNeeded: quantityNeeded,
                masterItem: defaultMaster._id,
                capacity: defaultMaster.capacity,
                installationDate: new Date(),
                locationOnSite: lead.eventLocation || '',
                status: 'Functional'
            });
            result = await newEquip.save();
        } else {
            // default to guard requirement -> create client
            const newClient = new Client({
                clientName: lead.clientName,
                email: lead.email || 'N/A',
                phone: lead.phone,
                address: lead.eventLocation || 'N/A',
                guardCount: lead.guardCount ? lead.guardCount.toString() : '0',
                eventDate: lead.startDate,
                endDate: lead.endDate,
                serviceType: 'Security (Guards)'
            });
            result = await newClient.save();
        }

        await lead.save();
        res.status(201).json({ message: "Conversion Successful", data: result });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT (Update) a lead - handles edits and conversion-on-confirm, prevents duplicates
router.put('/:id', async (req, res) => {
    try {
        const lead = await Lead.findById(req.params.id);
        if (!lead) return res.status(404).json({ message: "Lead not found" });

        const wasConfirmed = lead.status === 'Confirm';
        const oldServiceType = lead.serviceType;
        
        // copy fields from request
        Object.assign(lead, req.body);

        // if handler changed and no timestamp yet, set assignedAt
        if (lead.handler && !lead.handlerAssignedAt) {
            lead.handlerAssignedAt = new Date();
        }

        // if moving to confirmed for the first time, perform conversion
        if (!wasConfirmed && lead.status === 'Confirm') {
            if (lead.serviceType === 'Fire Equipment') {
                // find or create default master item
                let defaultMaster = await MasterItem.findOne({ name: 'Fire Extinguisher', capacity: '1kg' });
                if (!defaultMaster) {
                    defaultMaster = new MasterItem({
                        name: 'Fire Extinguisher',
                        category: 'Fire Safety Equipment',
                        capacity: '1kg',
                        purchasePricePerUnit: 500,
                        vendorName: 'Default Vendor'
                    });
                    await defaultMaster.save();
                }
                const quantityNeeded = lead.guardCount || 1;

                // Create equipment without stock checking (stock checked at installation confirmation)
                const newEquip = new Equipment({
                    clientName: lead.clientName,
                    clientPhone: lead.phone,
                    clientEmail: lead.email || 'no-email@example.com',
                    address: lead.eventLocation || 'N/A',
                    equipmentNeeded: quantityNeeded,
                    masterItem: defaultMaster._id,
                    capacity: defaultMaster.capacity,
                    locationOnSite: lead.eventLocation || '',
                    installationDate: lead.startDate || new Date(),
                    status: 'Functional'
                });
                const savedEquip = await newEquip.save();
                lead.convertedEquipmentId = savedEquip._id;
            } else {
                const newClient = new Client({
                    clientName: lead.clientName,
                    email: lead.email || 'N/A',
                    phone: lead.phone,
                    address: lead.eventLocation || 'N/A',
                    guardCount: lead.guardCount ? lead.guardCount.toString() : '0',
                    eventDate: lead.startDate,
                    serviceType: 'Security (Guards)'
                });
                const savedClient = await newClient.save();
                lead.convertedClientId = savedClient._id;
            }
        } 
        // if already confirmed, update the existing record instead of creating duplicate
        else if (wasConfirmed && lead.status === 'Confirm') {
            // Update Guard Client
            if (lead.serviceType === 'Guard Requirement' && lead.convertedClientId) {
                await Client.findByIdAndUpdate(lead.convertedClientId, {
                    clientName: lead.clientName,
                    email: lead.email || 'N/A',
                    phone: lead.phone,
                    address: lead.eventLocation || 'N/A',
                    guardCount: lead.guardCount ? lead.guardCount.toString() : '0',
                    eventDate: lead.startDate,
                });
            }
            // Update Fire Equipment
            else if (lead.serviceType === 'Fire Equipment' && lead.convertedEquipmentId) {
                await Equipment.findByIdAndUpdate(lead.convertedEquipmentId, {
                    clientName: lead.clientName,
                    clientPhone: lead.phone,
                    clientEmail: lead.email || 'no-email@example.com',
                    address: lead.eventLocation || 'N/A',
                    locationOnSite: lead.eventLocation || '',
                    installationDate: lead.startDate || new Date(),
                });
            }
        }

        const updatedLead = await lead.save();
        res.json(updatedLead);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE a lead - This handles the "Delete" button logic
router.delete('/:id', async (req, res) => {
    try {
        await Lead.findByIdAndDelete(req.params.id);
        res.json({ message: "Lead deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: "Error deleting lead" });
    }
});

// GET Analytics (for the summary boxes in frontend)
router.get('/analytics', async (req, res) => {
    try {
        const stats = await Lead.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);
        res.json(stats);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;