const express = require('express');
const router = express.Router();
const Client = require('../models/Client');

// GET all clients
router.get('/', async (req, res) => {
    try {
        const clients = await Client.find().sort({ createdAt: -1 });
        res.json(clients);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new client
router.post('/', async (req, res) => {
    const client = new Client(req.body);
    try {
        const newClient = await client.save();
        res.status(201).json(newClient);
    } catch (err) {
        // This helps you see the REAL error in the terminal
        console.error("Save Error:", err.message);
        res.status(400).json({ message: err.message });
    }
});

// UPDATE CLIENT (PUT)
router.put('/:id', async (req, res) => {
    try {
        const updatedClient = await Client.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true, runValidators: true } // returns the updated document
        );
        
        if (!updatedClient) {
            return res.status(404).json({ message: "Client record not found" });
        }
        
        res.json(updatedClient);
    } catch (err) {
        console.error("Update Error:", err.message);
        res.status(500).json({ message: "Update Failed: " + err.message });
    }
});

// DELETE client
router.delete('/:id', async (req, res) => {
    try {
        await Client.findByIdAndDelete(req.params.id);
        res.json({ message: "Client Deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;