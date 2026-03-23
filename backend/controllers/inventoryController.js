const Inventory = require('../models/Inventory');
const MasterItem = require('../models/MasterItem');

// 1. Get all inventory items
// we populate the masterItem so the client can display the name/capacity/etc.
exports.getInventory = async (req, res) => {
    try {
        const { search, sort } = req.query;
        // fetch everything then filter/sort in JS for simplicity
        let stock = await Inventory.find().populate('masterItem');

        // compute profit margin per record and allow filtering
        stock = stock.map(item => {
            let purchasePrice = 0;
            if (item.purchaseHistory && item.purchaseHistory.length > 0) {
                purchasePrice = item.purchaseHistory[item.purchaseHistory.length - 1].purchasePricePerUnit;
            }
            const sellingPrice = (item.masterItem && typeof item.masterItem.sellingPrice === 'number') ? item.masterItem.sellingPrice : 0;
            const potentialProfit = sellingPrice - purchasePrice;
            return {
                ...item.toObject(),
                potentialProfit
            };
        });

        if (search) {
            const rx = new RegExp(search, 'i');
            stock = stock.filter(i => {
                const name = i.masterItem ? i.masterItem.name : i.itemName || '';
                const category = i.masterItem ? i.masterItem.category : '';
                const cap = i.masterItem ? i.masterItem.capacity : '';
                return rx.test(name) || rx.test(category) || rx.test(cap);
            });
        }

        if (sort === 'stockQuantity') {
            stock.sort((a, b) => a.stockQuantity - b.stockQuantity);
        }

        res.status(200).json(stock);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// 2. Add or Update Stock (When buying from factory)
// expects either masterItemId or itemName (for backward compatibility)
exports.updateStock = async (req, res) => {
    try {
        const {
            masterItemId,
            itemName, // legacy
            stockQuantity,
            purchasePricePerUnit,
            vendorName
        } = req.body;

        let masterId = masterItemId;
        let resolvedItemName = itemName;
        
        // if client submitted itemName instead of id, try to resolve
        if (!masterId && itemName) {
            const master = await MasterItem.findOne({ name: itemName });
            if (master) {
                masterId = master._id;
                resolvedItemName = itemName;
            }
        }

        if (!masterId) {
            return res.status(400).json({ message: 'masterItemId or valid itemName required' });
        }

        // Get the master item to populate itemName if needed
        const masterItem = await MasterItem.findById(masterId);
        if (!masterItem) {
            return res.status(400).json({ message: 'Master item not found' });
        }

        // Check if inventory already exists for this master item
        let item = await Inventory.findOne({ masterItem: masterId });

        const newPurchase = {
            vendorName: vendorName,
            quantityBought: Number(stockQuantity),
            purchasePricePerUnit: Number(purchasePricePerUnit),
            totalPurchaseAmount: Number(stockQuantity) * Number(purchasePricePerUnit),
            purchaseDate: new Date()
        };

        if (item) {
            // Update existing inventory
            item.stockQuantity += Number(stockQuantity);
            if (!item.purchaseHistory) item.purchaseHistory = [];
            item.purchaseHistory.push(newPurchase);
            item.lastUpdated = new Date();
            // Ensure itemName is set
            if (!item.itemName) {
                item.itemName = masterItem.name;
            }
            await item.save();
        } else {
            // Create new inventory record
            item = new Inventory({
                masterItem: masterId,
                itemName: masterItem.name, // Always populate for backward compatibility
                stockQuantity: Number(stockQuantity),
                purchaseHistory: [newPurchase],
                lastUpdated: new Date()
            });
            await item.save();
        }

        // return updated stock with populated masterItem
        const saved = await Inventory.findById(item._id).populate('masterItem');
        res.status(200).json(saved);
    } catch (err) {
        console.error("Update Stock Error:", err);
        // Check for duplicate key error
        if (err.code === 11000) {
            return res.status(400).json({ 
                message: 'Item already exists in inventory. Please update the existing record instead.' 
            });
        }
        res.status(400).json({ message: err.message });
    }
};