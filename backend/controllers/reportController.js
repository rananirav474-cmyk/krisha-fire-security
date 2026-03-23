const Client = require('../models/Client');
const Billing = require('../models/Billing'); // Fire 
const ClientBill = require('../models/ClientBill'); // Security
const EquipmentInvoice = require('../models/EquipmentInvoice'); // Added
const SalaryInvoice = require('../models/SalaryInvoice');
const Lead = require('../models/Lead');
const Inventory = require('../models/Inventory');
const Attendance = require('../models/Attendance');
const Guard = require('../models/Guard');
const Team = require('../models/Team');
const OffRollSalary = require('../models/OffRollSalary');
const Equipment = require('../models/Equipment');

exports.getFullCompanyReport = async (req, res) => {
    try {
        const [clients, inventory, fireBills, guardBills, equipInvoices, salaries, leads, attendance, guards, teams, offRolls, equipments] = await Promise.all([
            Client.find().sort({ createdAt: -1 }),
            Inventory.find().sort({ createdAt: -1 }),
            Billing.find().sort({ date: -1 }),
            ClientBill.find().sort({ createdAt: -1 }),
            EquipmentInvoice.find().sort({ billingDate: -1 }),
            SalaryInvoice.find().populate('guardId', 'name').sort({ createdAt: -1 }),
            Lead.find().sort({ createdAt: -1 }),
            Attendance.find().populate('memberId', 'name').sort({ createdAt: -1 }),
            Guard.find().sort({ createdAt: -1 }),
            Team.find().sort({ createdAt: -1 }),
            OffRollSalary.find().sort({ createdAt: -1 }),
            Equipment.find().sort({ createdAt: -1 })
        ]);

        // Merge all 3 billing sources
        const allBills = [
            ...fireBills.map(b => ({ ...b._doc, billType: 'Fire (General)', date: b.date || b.createdAt })),
            ...guardBills.map(b => ({ ...b._doc, billType: 'Security Guard', date: b.createdAt })),
            ...equipInvoices.map(b => ({ ...b._doc, billType: 'Equipment Invoice', date: b.billingDate || b.createdAt }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        res.status(200).json({
            success: true,
            data: {
                clients,
                inventory,
                bills: allBills,
                equipInvoices,
                salaries: salaries.map(s => ({
                    ...s._doc,
                    guardName: s.guardId ? s.guardId.name : "Unknown Guard"
                })),
                leads,
                clientBills: guardBills,
                equipments,
                guards,
                teams,
                offRolls,
                attendance: attendance.map(a => ({
                    ...a._doc,
                    memberName: a.memberId ? a.memberId.name : "Unknown Member"
                }))
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};