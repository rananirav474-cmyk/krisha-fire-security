const express = require('express');
const router = express.Router();
const Message = require('../models/Message');

// GET all messages (History)
router.get('/history', async (req, res) => {
    try {
        // Fetch last 50 messages to keep the chat fast
        const messages = await Message.find().sort({ timestamp: 1 }).limit(50);
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: "Error fetching chat history", error: err });
    }
});

// DELETE chat history (Admin/Boss only feature)
router.delete('/delete/:id', async (req, res) => {
    try {
        await Message.findByIdAndDelete(req.params.id);
        res.json({ message: "Message deleted" });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});

module.exports = router;