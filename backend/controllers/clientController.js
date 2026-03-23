const Client = require('../models/Client');

// GET all clients
exports.getClients = async (req, res) => {
    try {
        const clients = await Client.find().sort({ createdAt: -1 });
        // FIXED: Only send clients that have a clientName
        const validClients = clients.filter(c => c.clientName);
        res.json(validClients);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// CREATE a client
exports.createClient = async (req, res) => {
    const newClient = new Client(req.body);
    await newClient.save();
    res.status(201).json(newClient);
};

// UPDATE a client
exports.updateClient = async (req, res) => {
    const updatedClient = await Client.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedClient);
};

// DELETE a client
exports.deleteClient = async (req, res) => {
    await Client.findByIdAndDelete(req.params.id);
    res.json({ message: "Client Deleted" });
};