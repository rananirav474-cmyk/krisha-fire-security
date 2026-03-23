const Guard = require('../models/Guard');
const Attendance = require('../models/Attendance');
const Client = require('../models/Client');
const Overtime = require('../models/Overtime');
const Settings = require('../models/Settings');
const SalaryInvoice = require('../models/SalaryInvoice');
const OffRollSalary = require('../models/OffRollSalary');
const sendEmail = require('../utils/sendEmail');
const path = require('path');

/* =========================
    PAYROLL
========================= */

exports.getPayrollData = async (req, res) => {
  try {
    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthLabel = previousMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
    const monthRegex = `^${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}`;

    const settings = await Settings.getCurrentSettings();
    const overtimeRate = settings.overtimeRate || 0;

    const [guards, teamMembers] = await Promise.all([
      Guard.find({ employmentType: 'On Roll' }),
      require('../models/Team').find({ employmentStatus: 'Active' })
    ]);

    const guardData = await Promise.all(
      guards.map(async (g) => {
        const alreadyPaid = await SalaryInvoice.findOne({
          guardId: g._id,
          month: previousMonthLabel,
          emailSent: true
        });

        if (alreadyPaid) return null;

        const presentDays = await Attendance.countDocuments({
          $or: [
            { memberId: g._id, memberModel: 'Guard' },
            { guardId: g._id }
          ],
          date: { $regex: monthRegex },
          status: { $in: ['Present', 'Half Day'] }
        });

        const absentDays = await Attendance.countDocuments({
          $or: [
            { memberId: g._id, memberModel: 'Guard' },
            { guardId: g._id }
          ],
          date: { $regex: monthRegex },
          status: 'Absent'
        });

        const otRecords = await Overtime.find({
          guardId: g._id,
          month: previousMonthLabel
        });
        const totalOtHours = otRecords.reduce((sum, r) => sum + (r.otHours || 0), 0) || 0;

        const individualAdjustment = settings.individualSalaries.find(
          adj => adj.memberId.toString() === g._id.toString() &&
                 adj.memberModel === 'Guard' &&
                 adj.isActive
        );

        const baseSalary = individualAdjustment ?
          individualAdjustment.adjustedSalary :
          (g.role === 'Guard' ? settings.guardBaseSalary : settings.teamBaseSalary);

        const perDayRate = baseSalary / 30; // 30 working days per month

        return {
          _id: g._id,
          name: g.name,
          email: g.email,
          attendance: presentDays,
          absentDays,
          otHours: totalOtHours,
          baseSalary,
          perDayRate,
          employmentType: g.employmentType,
          role: g.role,
          month: previousMonthLabel,
          memberModel: 'Guard'
        };
      })
    );

    const teamData = await Promise.all(
      teamMembers.map(async (t) => {
        const alreadyPaid = await SalaryInvoice.findOne({
          month: previousMonthLabel,
          emailSent: true,
          $or: [
            { memberId: t._id, memberModel: 'Team' },
            { teamId: t._id }
          ]
        });
        if (alreadyPaid) return null;

        const presentDays = await Attendance.countDocuments({
          memberId: t._id,
          memberModel: 'Team',
          date: { $regex: monthRegex },
          status: { $in: ['Present', 'Half Day'] }
        });

        const absentDays = await Attendance.countDocuments({
          memberId: t._id,
          memberModel: 'Team',
          date: { $regex: monthRegex },
          status: 'Absent'
        });

        const individualAdjustment = settings.individualSalaries.find(
          adj => adj.memberId.toString() === t._id.toString() &&
                 adj.memberModel === 'Team' &&
                 adj.isActive
        );

        const baseSalary = individualAdjustment ? individualAdjustment.adjustedSalary : settings.teamBaseSalary;
        const perDayRate = baseSalary / 30; // 30 working days per month

        return {
          _id: t._id,
          name: t.name,
          email: t.email,
          attendance: presentDays,
          absentDays,
          otHours: 0,
          baseSalary,
          perDayRate,
          employmentType: t.employmentStatus,
          role: t.designation,
          month: previousMonthLabel,
          memberModel: 'Team'
        };
      })
    );

    res.json([...guardData, ...teamData].filter(item => item !== null));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.generateSalaryInvoice = async (req, res) => {
  try {
    const { memberId, memberModel } = req.body;
    if (!memberId || !memberModel || !['Guard','Team'].includes(memberModel)) {
      return res.status(400).json({ error: 'memberId and valid memberModel are required' });
    }

    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthLabel = previousMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
    const monthRegex = `^${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}`;

    const settings = await Settings.getCurrentSettings();
    const overtimeRate = settings.overtimeRate || 0;

    let baseSalary, perDayRate, deduction, absentDays, otHours, otAmount, totalAmount;
    let entity;

    if (memberModel === 'Guard') {
      entity = await Guard.findById(memberId);
      if (!entity) return res.status(404).json({ error: 'Guard not found' });

      absentDays = await Attendance.countDocuments({
        $or: [{ memberId, memberModel: 'Guard' }, { guardId: memberId }],
        date: { $regex: monthRegex },
        status: 'Absent'
      });

      const otRecords = await Overtime.find({ guardId: memberId, month: previousMonthLabel });
      otHours = otRecords.reduce((sum, r) => sum + (r.otHours || 0), 0) || 0;

      const individualAdjustment = settings.individualSalaries.find(
        adj => adj.memberId.toString() === memberId && adj.memberModel === 'Guard' && adj.isActive
      );

      baseSalary = individualAdjustment ? individualAdjustment.adjustedSalary : (entity.role === 'Guard' ? settings.guardBaseSalary : settings.teamBaseSalary);
      perDayRate = baseSalary / 30; // 30 working days per month
      deduction = absentDays * perDayRate;
      otAmount = otHours * overtimeRate;
      totalAmount = baseSalary - deduction + otAmount;
    } else {
      const Team = require('../models/Team');
      entity = await Team.findById(memberId);
      if (!entity) return res.status(404).json({ error: 'Team member not found' });

      absentDays = await Attendance.countDocuments({
        memberId, memberModel: 'Team', date: { $regex: monthRegex }, status: 'Absent'
      });

      const individualAdjustment = settings.individualSalaries.find(
        adj => adj.memberId.toString() === memberId && adj.memberModel === 'Team' && adj.isActive
      );

      baseSalary = individualAdjustment ? individualAdjustment.adjustedSalary : settings.teamBaseSalary;
      perDayRate = baseSalary / 30; // 30 working days per month
      deduction = absentDays * perDayRate;
      otHours = 0;
      otAmount = 0;
      totalAmount = baseSalary - deduction;
    }

    const invoiceData = {
      memberId, memberModel, month: previousMonthLabel, baseSalary, absentDays, perDayRate, deduction, otHours, otAmount, totalAmount, emailSent: false
    };

    if (memberModel === 'Guard') invoiceData.guardId = memberId;
    else if (memberModel === 'Team') invoiceData.teamId = memberId;

    const invoice = await SalaryInvoice.create(invoiceData);
    res.json(invoice);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.sendSalaryInvoice = async (req, res) => {
  try {
    let invoice = await SalaryInvoice.findById(req.params.id)
      .populate('memberId')
      .populate('guardId', 'name email')
      .populate('teamId', 'name email');
    
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const settings = await Settings.getCurrentSettings();
    const overtimeRate = settings.overtimeRate || 0;

    const isGuard = invoice.memberModel === 'Guard' || !!invoice.guardId;
    const guardObjectId = invoice.memberId?._id || invoice.guardId?._id;

    if (isGuard && guardObjectId) {
      const otRecords = await Overtime.find({ guardId: guardObjectId, month: invoice.month });
      const actualOtHours = otRecords.reduce((sum, r) => sum + (r.otHours || 0), 0) || 0;
      const actualOtAmount = actualOtHours * overtimeRate;
      invoice.otHours = actualOtHours;
      invoice.otAmount = actualOtAmount;
      invoice.totalAmount = invoice.baseSalary - invoice.deduction + actualOtAmount;
      await invoice.save();
    }

    const displayName = invoice.memberId?.name || invoice.guardId?.name || invoice.teamId?.name || 'Unknown';
    const displayEmail = invoice.memberId?.email || invoice.guardId?.email || invoice.teamId?.email || '';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background-color: #f8fafc; padding: 20px; }
    .invoice-box { max-width: 700px; margin: auto; background: #ffffff; border-radius: 10px; padding: 30px; border: 1px solid #e5e7eb; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .company { font-size: 22px; font-weight: bold; color: #111827; }
    .subtitle { font-size: 12px; color: #6b7280; }
    .invoice-title { font-size: 20px; font-weight: bold; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    table th { background: #f1f5f9; text-align: left; padding: 10px; font-size: 12px; text-transform: uppercase; }
    table td { padding: 10px; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
    .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
    .footer { margin-top: 30px; font-size: 12px; color: #6b7280; text-align: center; }
  </style>
</head>
<body>
  <div class="invoice-box">
    <div class="header">
      <div>
        <div class="company">KRISHA FIRE SECURITY</div>
        <div class="subtitle">Payroll Department</div>
      </div>
      <div><img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR4mb0bhXAPfE9KArT-lZoRu9ol6mBDrayoiA&s" alt="Logo" height="50" /></div>
    </div>
    <div class="invoice-title">Salary Invoice</div>
    <p><strong>Name:</strong> ${displayName}</p>
    <p><strong>Month:</strong> ${invoice.month}</p>
    <table>
      <thead><tr><th>Description</th><th>Amount (₹)</th></tr></thead>
      <tbody>
        <tr><td>Base Salary</td><td>₹${invoice.baseSalary}</td></tr>
        <tr><td>Deduction (${invoice.absentDays} absent days @ ₹${invoice.perDayRate.toFixed(2)}/day)</td><td>-₹${invoice.deduction.toFixed(2)}</td></tr>
        ${invoice.memberModel === 'Guard' ? `<tr><td>Overtime (${invoice.otHours} hours)</td><td>₹${invoice.otAmount}</td></tr>` : ''}
      </tbody>
    </table>
    <div class="total">Total Payable: ₹${invoice.totalAmount.toFixed(2)}</div>
    <div class="footer">This is a system generated salary invoice.<br/>© ${new Date().getFullYear()} Krisha Fire Security</div>
  </div>
</body>
</html>`;

    await sendEmail(displayEmail, 'Salary Invoice', html);
    invoice.emailSent = true;
    await invoice.save();

    res.json({ message: 'Salary invoice sent successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* =========================
    SALARY HISTORY
========================= */

exports.getSalaryHistory = async (req, res) => {
  try {
    const history = await SalaryInvoice.find()
      .populate('memberId', 'name email')
      .populate('guardId', 'name email')
      .populate('teamId', 'name email')
      .sort({ createdAt: -1 });

    const formatted = history.map(inv => {
      const name = inv.memberId?.name || inv.guardId?.name || inv.teamId?.name || "Unknown";
      const email = inv.memberId?.email || inv.guardId?.email || inv.teamId?.email || "N/A";
      return {
        _id: inv._id, memberName: name, memberModel: inv.memberModel, email, month: inv.month,
        baseSalary: inv.baseSalary, absentDays: inv.absentDays, deduction: inv.deduction,
        otHours: inv.otHours, otAmount: inv.otAmount, totalAmount: inv.totalAmount,
        emailSent: inv.emailSent, paidOn: inv.createdAt
      };
    });
    res.json(formatted);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* =========================
    OFF-ROLL SALARY
========================= */

exports.createOffRollSalary = async (req, res) => {
  try {
    const { name, phone, email, totalHours, date } = req.body;
    const hours = Number(totalHours);
    if (isNaN(hours) || hours <= 0) return res.status(400).json({ error: 'Invalid total hours' });
    const amount = hours * 200;

    const offRoll = await OffRollSalary.create({
      name, phone, email, totalHours: hours, date: new Date(date), amount
    });
    res.json(offRoll);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.sendOffRollInvoice = async (req, res) => {
  try {
    const offRollInvoice = await OffRollSalary.findById(req.params.id);
    if (!offRollInvoice) return res.status(404).json({ error: 'Off-roll invoice not found' });

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background-color: #f8fafc; padding: 20px; }
    .invoice-box { max-width: 700px; margin: auto; background: #ffffff; border-radius: 10px; padding: 30px; border: 1px solid #e5e7eb; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .company { font-size: 22px; font-weight: bold; color: #111827; }
    .invoice-title { font-size: 20px; font-weight: bold; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    table th { background: #f1f5f9; text-align: left; padding: 10px; font-size: 12px; }
    table td { padding: 10px; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
    .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
    .footer { margin-top: 30px; font-size: 12px; color: #6b7280; text-align: center; }
  </style>
</head>
<body>
  <div class="invoice-box">
    <div class="header">
      <div><div class="company">KRISHA FIRE SECURITY</div></div>
      <div><img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR4mb0bhXAPfE9KArT-lZoRu9ol6mBDrayoiA&s" alt="Logo" height="50" /></div>
    </div>
    <div class="invoice-title">Off-Roll Payment Invoice</div>
    <p><strong>Name:</strong> ${offRollInvoice.name}</p>
    <p><strong>Date:</strong> ${offRollInvoice.date.toLocaleDateString()}</p>
    <table>
      <thead><tr><th>Description</th><th>Amount (₹)</th></tr></thead>
      <tbody><tr><td>Total Hours Worked (${offRollInvoice.totalHours} hrs @ ₹200/hr)</td><td>₹${offRollInvoice.amount}</td></tr></tbody>
    </table>
    <div class="total">Total Payable: ₹${offRollInvoice.amount}</div>
    <div class="footer">© ${new Date().getFullYear()} Krisha Fire Security</div>
  </div>
</body>
</html>`;

    await sendEmail(offRollInvoice.email, 'Off-Roll Payment Invoice', html);
    res.json({ message: 'Off-roll invoice sent successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.getOffRollHistory = async (req, res) => {
  try {
    const history = await OffRollSalary.find().sort({ createdAt: -1 });
    res.json(history);
  } catch (err) { res.status(500).json({ error: err.message }); }
};