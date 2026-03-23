const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const MasterItem = require('../models/MasterItem');

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// POST upload image
router.post('/upload-image', upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded.');
    const imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    res.json({ imageUrl });
});

// GET all master items
router.get('/', async (req, res) => {
    try {
        const items = await MasterItem.find().sort({ name: 1 });
        res.json(items);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT update existing master item (edit)
router.put('/:id', async (req, res) => {
    try {
        const { name, category, capacity, sellingPrice, imageUrl, vendorName } = req.body;
        const updated = await MasterItem.findByIdAndUpdate(
            req.params.id,
            { name, category, capacity, sellingPrice, imageUrl, vendorName },
            { new: true, runValidators: true }
        );
        if (!updated) return res.status(404).json({ message: 'Item not found' });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE master item (cascade inventory)
router.delete('/:id', async (req, res) => {
    try {
        const item = await MasterItem.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Item not found' });

        // delete associated inventory records
        const Inventory = require('../models/Inventory');
        await Inventory.deleteMany({ masterItem: item._id });
        await item.remove();

        res.json({ message: 'Master item and related stock deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST create new master item
router.post('/', async (req, res) => {
    try {
        const { name, category, capacity, sellingPrice, imageUrl, vendorName } = req.body;
        const existing = await MasterItem.findOne({ name });
        if (existing) return res.status(400).json({ message: 'Item already exists' });
        
        const newItem = new MasterItem({ name, category, capacity, sellingPrice, imageUrl, vendorName });
        const saved = await newItem.save();

        // Create inventory entry with 0 stock
        const Inventory = require('../models/Inventory');
        try {
            const newInventory = new Inventory({
                masterItem: saved._id,
                itemName: saved.name, // Always populate item name
                stockQuantity: 0,
                purchaseHistory: []
            });
            await newInventory.save();
        } catch (invErr) {
            console.error("Inventory creation error:", invErr);
            // If inventory creation fails, still return success for master item
            // User can manually update stock later
        }

        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;