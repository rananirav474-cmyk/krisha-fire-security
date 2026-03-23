const Equipment = require('../models/Equipment');
const EquipmentInvoice = require('../models/EquipmentInvoice');
const PDFDocument = require("pdfkit");
const path = require("path");
const nodemailer = require("nodemailer");
const fs = require('fs');

// 1. Fetch equipment that needs billing
exports.getPendingBilling = async (req, res) => {
  try {
    const items = await Equipment.find({ isBilled: false }).populate('masterItem');
    // attach human-friendly name
    const formatted = items.map((eq) => ({
      ...eq._doc,
      equipmentName: eq.masterItem?.name || eq.equipmentType || ""
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 2. Process the invoice
exports.processInvoice = async (req, res) => {
  try {
    const { equipmentId, pricePerUnit, installationCharge } = req.body;

    // populate masterItem so we can use the canonical name
    const equipment = await Equipment.findById(equipmentId).populate('masterItem');

    if (!equipment) {
      return res.status(404).json({ message: "Equipment not found" });
    }

    const quantity = equipment.equipmentNeeded || 1;

    const totalAmount =
      Number(pricePerUnit) * quantity + Number(installationCharge || 0);

    // determine a readable equipment name using masterItem as first choice
    const equipmentName =
      equipment.masterItem?.name || equipment.equipmentType || "";

    const invoice = await EquipmentInvoice.create({
      equipmentId: equipment._id,
      clientName: equipment.clientName,
      clientPhone: equipment.clientPhone,
      equipmentType: equipmentName,
      capacity: equipment.capacity,
      quantity,
      pricePerUnit,
      installationCharge,
      totalAmount
    });

    equipment.status = "Invoiced";
    equipment.isBilled = true;
    await equipment.save();

    res.json(invoice);
  } catch (error) {
    console.error("Billing Error:", error);
    res.status(500).json({ message: "Failed to generate invoice" });
  }
};

// 3. GET BILLING HISTORY
exports.getBillingHistory = async (req, res) => {
  try {
    // populate the equipment record so we can read masterItem as needed
    const history = await EquipmentInvoice.find()
      .sort({ createdAt: -1 })
      .populate({
        path: 'equipmentId',
        populate: { path: 'masterItem', select: 'name' }
      });

    // convert to plain objects and attach a normalized display field
    const formatted = history.map((inv) => {
      const equipmentName =
        inv.equipmentId?.masterItem?.name || inv.equipmentType || "";
      return {
        ...inv._doc,
        equipmentName
      };
    });

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Helper function to generate the stylized PDF content
const generateStylizedPDF = (doc, invoice) => {
  // --- Header Section ---
  const logoPath = path.join(__dirname, "../assets/logo.jpg");
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, 50, 45, { width: 60 });
  }

  doc
    .fillColor("#1e293b")
    .fontSize(20)
    .font("Helvetica-Bold")
    .text("KRISHA FIRE SECURITY", 125, 50)
    .fontSize(10)
    .font("Helvetica")
    .fillColor("#ef4444")
    .text("FIRE SAFETY EQUIPMENT & SERVICES", 125, 75);

  doc
    .fillColor("#64748b")
    .fontSize(9)
    .text("Business Terminal, Ahmedabad", 400, 50, { align: "right" })
    .text("Contact: +91 98765 43210", 400, 65, { align: "right" });

  doc.moveTo(50, 105).lineTo(550, 105).strokeColor("#cbd5e1").stroke();

  // --- Bill To Section ---
  doc
    .fillColor("#1e293b")
    .fontSize(14)
    .font("Helvetica-Bold")
    .text("SALES INVOICE", 50, 130);

  const infoY = 160;
  doc
    .fontSize(10)
    .font("Helvetica-Bold").text("BILL TO:", 50, infoY)
    .font("Helvetica").text(`Client Name: ${invoice.clientName}`, 50, infoY + 20)
    .text(`Phone No   : ${invoice.clientPhone}`, 50, infoY + 35);

  doc
    .font("Helvetica-Bold").text("Invoice Date:", 380, infoY)
    .font("Helvetica").text(new Date(invoice.createdAt).toLocaleDateString(), 480, infoY);

  // --- TABLE CONSTRUCTION ---
  const tableTop = 240;
  const itemX = 60;
  const qtyX = 280;
  const rateX = 350;
  const totalX = 480;

  doc.rect(50, tableTop, 500, 25).fill("#1e293b");

  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("ITEM DESCRIPTION", itemX, tableTop + 8)
    .text("QTY", qtyX, tableTop + 8)
    .text("RATE", rateX, tableTop + 8)
    .text("TOTAL", totalX, tableTop + 8);

  const rowHeight = 40;
  const rowY = tableTop + 25;

  doc
    .lineCap('butt')
    .moveTo(50, rowY + rowHeight).lineTo(550, rowY + rowHeight)
    .strokeColor("#cbd5e1")
    .stroke();

  doc
    .fillColor("#1e293b")
    .font("Helvetica")
    .text(invoice.equipmentType, itemX, rowY + 15)
    .text(invoice.quantity || 1, qtyX, rowY + 15)
    .text(`Rs. ${invoice.pricePerUnit}`, rateX, rowY + 15)
    .font("Helvetica-Bold")
    .text(`Rs. ${invoice.totalAmount - (invoice.installationCharge || 0)}`, totalX, rowY + 15);

  const summaryY = rowY + rowHeight + 30;

  doc
    .font("Helvetica")
    .fontSize(10)
    .text("Installation Charges:", 350, summaryY)
    .text(`Rs. ${invoice.installationCharge || 0}`, totalX, summaryY);

  doc.moveTo(350, summaryY + 20).lineTo(550, summaryY + 20).stroke("#cbd5e1");

  doc
    .fontSize(12)
    .font("Helvetica-Bold")
    .fillColor("#ef4444")
    .text("GRAND TOTAL:", 350, summaryY + 35)
    .text(`Rs. ${invoice.totalAmount}`, totalX, summaryY + 35);

  doc
    .fillColor("#94a3b8")
    .fontSize(8)
    .font("Helvetica")
    .text("This is a computer-generated invoice and requires no physical signature.", 50, 750, { align: "center" });
};

// View PDF in Browser
exports.viewInvoicePDF = async (req, res) => {
  try {
    const invoice = await EquipmentInvoice.findById(req.params.id);
    if (!invoice) return res.status(404).send("Invoice not found");

    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename=Invoice-${invoice.clientName}.pdf`);
    doc.pipe(res);

    generateStylizedPDF(doc, invoice);

    doc.end();
  } catch (err) {
    console.error("PDF Generation Error:", err);
    res.status(500).send("Error generating PDF");
  }
};

// ... existing imports

// 4. Send Invoice via Email 
exports.sendEmail = async (req, res) => {
  try {
    const invoice = await EquipmentInvoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const equipment = await Equipment.findById(invoice.equipmentId);
    const targetEmail = equipment?.clientEmail;

    if (!targetEmail) {
      return res.status(400).json({ message: "No email address found for this client." });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'rananirav474@gmail.com', // Your email
        pass: 'wowf ibhx eosg futf'  // Your app password
      }
    });

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    let buffers = [];
    doc.on('data', buffers.push.bind(buffers));

    doc.on('end', async () => {
      let pdfData = Buffer.concat(buffers);

      const mailOptions = {
        from: `"Krisha Fire Security" <rananirav474@gmail.com>`,
        to: targetEmail,
        subject: `Invoice for ${invoice.equipmentType} - Krisha Fire Security`,
        text: `Hello ${invoice.clientName},\n\nPlease find your invoice attached for the ${invoice.equipmentType} installation.\n\nTotal Amount: Rs. ${invoice.totalAmount}\n\nRegards,\nKrisha Fire Security`,
        attachments: [
          {
            filename: `Invoice-${invoice.clientName}.pdf`,
            content: pdfData
          }
        ]
      };

      await transporter.sendMail(mailOptions);
      res.json({ message: "Email sent successfully to " + targetEmail });
    });

    // Uses your helper to keep PDF styling consistent
    generateStylizedPDF(doc, invoice);
    doc.end();

  } catch (error) {
    console.error("Email Error:", error);
    res.status(500).json({ message: "Failed to send email" });
  }
};