const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
    sender: String, 
    role: String,   
    text: String,
    // Add these two fields
    messageType: { type: String, default: 'text' },
    fileUrl: String, 
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Message', MessageSchema);