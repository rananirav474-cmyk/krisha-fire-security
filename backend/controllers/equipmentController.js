const Equipment = require('../models/Equipment');
const PDFDocument = require('pdfkit');
const Inventory = require('../models/Inventory');
const MasterItem = require('../models/MasterItem');

// helper to retrieve stock item using masterItem id or name
async function lookupStock(masterItemId, itemName) {
    // always populate the masterItem so callers can read capacity/image etc
    if (masterItemId) return Inventory.findOne({ masterItem: masterItemId }).populate('masterItem');
    if (itemName) {
        const master = await MasterItem.findOne({ name: itemName });
        if (master) return Inventory.findOne({ masterItem: master._id }).populate('masterItem');
    }
    return null;
}

// POST new equipment (Create equipment without stock deduction - stock checked at installation confirmation)
exports.addEquipment = async (req, res) => {
    try {
        const { masterItemId, equipmentType, equipmentNeeded } = req.body;
        const requestedQty = Number(equipmentNeeded) || 1;

        // Get master item for capacity
        let masterItem = null;
        if (masterItemId) {
            masterItem = await MasterItem.findById(masterItemId);
        } else if (equipmentType) {
            masterItem = await MasterItem.findOne({ name: equipmentType });
        }

        const derivedCapacity = masterItem?.capacity || '';

        // Create equipment without stock validation
        const pricePerUnit = masterItem?.sellingPrice || 0;
        const newAsset = new Equipment({
            clientName: req.body.clientName,
            clientPhone: req.body.clientPhone,
            clientEmail: req.body.clientEmail,
            address: req.body.address,
            equipmentNeeded: requestedQty,
            masterItem: masterItemId || masterItem?._id,
            capacity: derivedCapacity,
            installationDate: req.body.installationDate,
            locationOnSite: req.body.locationOnSite,
            status: req.body.status || 'Functional',
            pricePerUnit,
            totalAmount: pricePerUnit * requestedQty
        });

        await newAsset.save();
        res.status(201).json(newAsset);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// GET all equipment
exports.getAllEquipment = async (req, res) => {
    try {
        const equipment = await Equipment.find().populate('masterItem').sort({ createdAt: -1 });
        res.json(equipment);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// PUT update equipment
exports.updateEquipment = async (req, res) => {
    try {
        // allow changing masterItem or quantity; note we do not adjust inventory stock when editing
        const existing = await Equipment.findById(req.params.id).populate('masterItem');
        if (!existing) return res.status(404).json({ message: 'Equipment not found' });

        const updateFields = {
            clientName: req.body.clientName,
            clientPhone: req.body.clientPhone,
            clientEmail: req.body.clientEmail, // Added email
            address: req.body.address,
            equipmentNeeded: req.body.equipmentNeeded,
            installationDate: req.body.installationDate,
            locationOnSite: req.body.locationOnSite,
            status: req.body.status
        };

        let masterPrice = existing.masterItem?.sellingPrice || 0;
        let quantity = Number(req.body.equipmentNeeded) || existing.equipmentNeeded || 1;

        if (req.body.masterItemId) {
            updateFields.masterItem = req.body.masterItemId;
            // recalc capacity from new master
            const master = await MasterItem.findById(req.body.masterItemId);
            if (master) {
                updateFields.capacity = master.capacity;
                masterPrice = master.sellingPrice || masterPrice;
            }
        }

        updateFields.pricePerUnit = masterPrice;
        updateFields.totalAmount = masterPrice * quantity;

        const updatedAsset = await Equipment.findByIdAndUpdate(
            req.params.id,
            updateFields,
            { new: true }
        );
        res.json(updatedAsset);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};
// DELETE equipment
exports.deleteEquipment = async (req, res) => {
    try {
        await Equipment.findByIdAndDelete(req.params.id);
        res.json({ message: 'Asset deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// CONFIRM INSTALLATION: Check stock and deduct if available
exports.confirmInstallation = async (req, res) => {
    try {
        console.log("Confirm Installation - Equipment ID:", req.params.id);
        
        const equipment = await Equipment.findById(req.params.id).populate('masterItem');
        if (!equipment) {
            return res.status(404).json({ message: 'Equipment not found' });
        }

        console.log("Equipment found:", equipment._id, "Status:", equipment.status);
        
        // Check if already confirmed
        if (equipment.status === 'Successfully Inserted') {
            return res.status(400).json({ message: 'Installation already confirmed' });
        }

        // Validate masterItem exists
        if (!equipment.masterItem || !equipment.masterItem._id) {
            return res.status(400).json({ message: 'Equipment is not linked to a master item' });
        }

        const quantityNeeded = equipment.equipmentNeeded || 1;
        console.log("Checking inventory for masterItem:", equipment.masterItem._id, "Quantity needed:", quantityNeeded);

        // Find inventory for this master item
        const stockItem = await Inventory.findOne({ masterItem: equipment.masterItem._id });
        if (!stockItem) {
            return res.status(400).json({ message: 'No inventory record found for this item' });
        }

        console.log("Stock found:", stockItem._id, "Available:", stockItem.stockQuantity);

        // Check stock availability
        if (stockItem.stockQuantity < quantityNeeded) {
            return res.status(400).json({
                message: `Insufficient Stock: We do not have this item in our inventory. Available: ${stockItem.stockQuantity}, Required: ${quantityNeeded}`
            });
        }

        // Deduct stock
        stockItem.stockQuantity -= quantityNeeded;
        await stockItem.save();
        console.log("Stock deducted. Remaining:", stockItem.stockQuantity);

        // Update equipment status
        equipment.status = 'Successfully Inserted';
        await equipment.save();
        console.log("Equipment status updated to Successfully Inserted");

        res.json({
            message: 'Installation confirmed successfully',
            equipment: equipment,
            remainingStock: stockItem.stockQuantity
        });
    } catch (err) {
        console.error("Confirm Installation Error:", err);
        res.status(500).json({ message: err.message });
    }
};


// // NEW: Generate Bill for Equipment
exports.generateEquipmentBill = async (req, res) => {
    try {
        const equipment = await Equipment.findById(req.params.id);

        if (!equipment) {
            return res.status(404).json({ message: 'Equipment not found' });
        }

        equipment.status = 'Invoiced';
        equipment.isBilled = true;
        equipment.pricePerUnit = 2500;
        equipment.totalAmount =
            (equipment.equipmentNeeded || 1) * equipment.pricePerUnit;

        await equipment.save();

        res.json({ message: 'Equipment invoice generated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// NEW: View Equipment Bill PDF
exports.viewEquipmentBill = async (req, res) => {
    try {
        const asset = await Equipment.findById(req.params.id);
        if (!asset) return res.status(404).send("Asset not found");

        const doc = new PDFDocument({ margin: 50 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=Bill-${asset.clientName}.pdf`);

        doc.pipe(res);

        // PDF Layout
        doc.fontSize(20).text('EQUIPMENT SALES INVOICE', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Client: ${asset.clientName}`);
        doc.text(`Email: ${asset.clientEmail || 'N/A'}`); // Added to PDF
        doc.text(`Phone: ${asset.clientPhone}`);
        doc.text(`Address: ${asset.address || 'N/A'}`);
        doc.moveDown();

        // Simple Table
        doc.rect(50, 195, 500, 20).fill('#f2f2f2');
        doc.fillColor('#000').text('Equipment Type', 60, 200);
        doc.text('Qty', 300, 200);
        doc.text('Status', 450, 200);

        doc.moveDown();
        doc.text(asset.equipmentType, 60, 225);
        doc.text(asset.equipmentNeeded?.toString() || "1", 300, 225);
        doc.text(asset.status, 450, 225);

        doc.end();
    } catch (err) {
        res.status(500).send(err.message);
    }
};