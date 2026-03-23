const ClientBill = require('../models/ClientBill');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

exports.getBillingHistory = async (req, res) => {
    try {
        const history = await ClientBill.find().sort({ createdAt: -1 });
        res.status(200).json(history);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.sendClientInvoice = async (req, res) => {
    try {
        const { clientName, email, phone, guardCount, ratePerGuard, startDate, endDate, month, year } = req.body;

        // 1. Calculations
        const totalGuards = Number(guardCount) || 0;
        const rate = Number(ratePerGuard) || 0;
      let days = 1;

if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
}
        const totalAmount = Math.max(0, totalGuards * rate * days);
        const invoiceNo = `INV-${Date.now().toString().slice(-6)}`;

        // 2. GENERATE STYLIZED PDF USING PDFKIT
        const doc = new PDFDocument({ margin: 50 });
        let buffers = [];
        doc.on('data', buffers.push.bind(buffers));

        // --- Header Section ---
        const logoPath = path.join(__dirname, "../assets/logo.jpg");
        if (fs.existsSync(logoPath)) {
            doc.image(logoPath, 50, 45, { width: 60 });
        }

        doc.fillColor("#1e293b")
            .fontSize(20)
            .font("Helvetica-Bold")
            .text("KRISHA FIRE SECURITY", 125, 50)
            .fontSize(10)
            .font("Helvetica")
            .fillColor("#ef4444")
            .text("SECURITY & FIRE SAFETY SERVICES", 125, 75);

        doc.fillColor("#64748b")
            .fontSize(9)
            .text("Business Terminal, Ahmedabad", 400, 50, { align: "right" })
            .text("Contact: +91 98765 43210", 400, 65, { align: "right" });

        doc.moveTo(50, 105).lineTo(550, 105).strokeColor("#cbd5e1").stroke();

        // --- Bill To Section ---
        doc.fillColor("#1e293b")
            .fontSize(14)
            .font("Helvetica-Bold")
            .text("SALES INVOICE", 50, 130);

        const infoY = 160;
        doc.fontSize(10)
            .font("Helvetica-Bold").text("BILL TO:", 50, infoY)
            .font("Helvetica").text(`Client Name: ${clientName}`, 50, infoY + 20)
            .text(`Phone No   : ${phone || 'N/A'}`, 50, infoY + 35);

        doc.font("Helvetica-Bold").text("Invoice Date:", 380, infoY)
            .font("Helvetica").text(new Date().toLocaleDateString(), 480, infoY);

        // --- TABLE CONSTRUCTION ---
        const tableTop = 240;
        const itemX = 60;
        const qtyX = 280;
        const rateX = 350;
        const totalX = 480;

        doc.rect(50, tableTop, 500, 25).fill("#1e293b");

        doc.fillColor("#ffffff")
            .font("Helvetica-Bold")
            .fontSize(10)
            .text("ITEM DESCRIPTION", itemX, tableTop + 8)
            .text("QTY", qtyX, tableTop + 8)
            .text("RATE/DAY", rateX, tableTop + 8)
            .text("TOTAL", totalX, tableTop + 8);

        const rowHeight = 40;
        const rowY = tableTop + 25;

        doc.lineCap('butt')
            .moveTo(50, rowY + rowHeight).lineTo(550, rowY + rowHeight)
            .strokeColor("#cbd5e1")
            .stroke();

        doc.fillColor("#1e293b")
            .font("Helvetica")
            .text(`Security Guard Deployment (${month})`, itemX, rowY + 15)
            .text(totalGuards, qtyX, rowY + 15)
            .text(`Rs. ${rate}`, rateX, rowY + 15)
            .font("Helvetica-Bold")
            .text(`Rs. ${totalAmount}`, totalX, rowY + 15);

        const summaryY = rowY + rowHeight + 30;

        doc.font("Helvetica")
            .fontSize(10)
            .text("Working Days:", 350, summaryY)
            .text(`${days} Days`, totalX, summaryY);

        doc.moveTo(350, summaryY + 20).lineTo(550, summaryY + 20).stroke("#cbd5e1");

        doc.fontSize(12)
            .font("Helvetica-Bold")
            .fillColor("#ef4444")
            .text("GRAND TOTAL:", 350, summaryY + 35)
            .text(`Rs. ${totalAmount.toLocaleString()}`, totalX, summaryY + 35);

        doc.fillColor("#94a3b8")
            .fontSize(8)
            .font("Helvetica")
            .text("This is a computer-generated invoice and requires no physical signature.", 50, 750, { align: "center" });

        doc.end();

        // 3. SEND EMAIL ONCE PDF IS READY
        doc.on('end', async () => {
            const pdfBuffer = Buffer.concat(buffers);

            let transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: { user:'rananirav474@gmail.com', pass: "wowf ibhx eosg futf" }
            });

            await transporter.sendMail({
                from: `"Krisha Billing" <${process.env.EMAIL}>`,
                to: email,
                subject: `Invoice: ${clientName} - ${month} ${year}`,
                html: `<div style="font-family: Arial;"><h2>Invoice Attached</h2><p>Dear ${clientName}, please find the attached invoice for security services for ${month} ${year}.</p></div>`,
                attachments: [{ filename: `${invoiceNo}.pdf`, content: pdfBuffer }]
            });

            // 4. SAVE OR UPDATE RECORD IN HISTORY
            const query = { clientName, month, year };
            const update = {
                invoiceNo,
                totalGuards,
                ratePerGuard: rate,
                totalAmount,
                status: 'Sent'
            };

            // If a bill already exists for this month/year/client, update it.
            await ClientBill.findOneAndUpdate(query, update, { upsert: true, new: true, setDefaultsOnInsert: true });

            res.status(200).json({ success: true, message: "Stylized Invoice Sent and Saved!" });
        });

    } catch (error) {
        console.error("Billing Error:", error);
        res.status(500).json({ error: error.message });
    }
};