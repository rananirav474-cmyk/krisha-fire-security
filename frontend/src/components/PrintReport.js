import React from 'react';

const formatAmount = (value) => {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB');
};

const getRow = (item) => {
  const timeline = formatDate(item.createdAt || item.date || item.billingDate || item.installationDate || item.paymentDate);
  const type = item.billType || item.serviceType || item.role || item.status || '';
  const clientOrDetails = item.clientName || item.name || item.memberName || item.employeeName || item.clientEmail || item.clientPhone || '';
  const amount = item.totalAmount ?? item.amount ?? item.ratePerGuard ?? 0;

  return {
    timeline,
    type,
    clientOrDetails,
    amount: formatAmount(amount)
  };
};

const PrintReport = ({ activeTab, filteredData, timeFilter, customDates }) => {
  const getDateLabel = () => {
    const now = new Date();
    if (timeFilter === 'current_month') {
      return `Current month (${now.toLocaleString('en-GB', { month: 'long' })} ${now.getFullYear()})`;
    }
    if (timeFilter === 'last_month') {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return `Last month (${lastMonth.toLocaleString('en-GB', { month: 'long' })} ${lastMonth.getFullYear()})`;
    }
    if (timeFilter === 'full_year') {
      return `Year ${now.getFullYear()}`;
    }
    if (timeFilter === 'custom' && customDates?.start && customDates?.end) {
      return `Custom: ${formatDate(customDates.start)} – ${formatDate(customDates.end)}`;
    }
    return 'All time';
  };

  const reportTitles = {
    bills: 'Audit Records',
    salaries: 'Salary Invoices',
    leads: 'Leads',
    inventory: 'Inventory',
    clients: 'Clients',
    clientBills: 'Client Billing',
    equipments: 'Fire Equipment',
    equipInvoices: 'Equipment Billing',
    guards: 'Guard Management',
    offRolls: 'Off-Roll Salary',
    teams: 'Team Management',
    attendance: 'Attendance'
  };

  const reportTitle = reportTitles[activeTab] || 'Audit Records';
  const reportDateLabel = getDateLabel();

  const columnsByTab = {
    bills: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'type', label: 'Type' },
      { key: 'customerDetails', label: 'Client / Details' },
      { key: 'amount', label: 'Amount' }
    ],
    leads: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'clientName', label: 'Client Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'source', label: 'Source' },
      { key: 'serviceType', label: 'Service Type' },
      { key: 'eventLocation', label: 'Location' },
      { key: 'startDate', label: 'Start Date', formatter: (v) => formatDate(v) },
      { key: 'endDate', label: 'End Date', formatter: (v) => formatDate(v) },
      { key: 'handler', label: 'Handler' },
      { key: 'status', label: 'Status' },
      { key: 'createdAt', label: 'Created', formatter: (v) => formatDate(v) }
    ],
    inventory: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'itemName', label: 'Item Name' },
      { key: 'stockQuantity', label: 'Stock' },
      { key: 'lastUpdated', label: 'Last Updated', formatter: (v) => formatDate(v) }
    ],
    clients: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'clientName', label: 'Client Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'address', label: 'Address' },
      { key: 'gstNo', label: 'GST No' },
      { key: 'serviceType', label: 'Service Type' }
    ],
    clientBills: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'invoiceNo', label: 'Invoice #' },
      { key: 'clientName', label: 'Client' },
      { key: 'monthYear', label: 'Month' },
      { key: 'totalGuards', label: 'Guards' },
      { key: 'ratePerGuard', label: 'Rate/Guard', formatter: (v) => formatAmount(v) },
      { key: 'status', label: 'Status' },
      { key: 'totalAmount', label: 'Amount', formatter: (v) => formatAmount(v) }
    ],
    equipments: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'clientName', label: 'Client' },
      { key: 'clientPhone', label: 'Phone' },
      { key: 'clientEmail', label: 'Email' },
      { key: 'address', label: 'Address' },
      { key: 'itemName', label: 'Item' },
      { key: 'equipmentNeeded', label: 'Qty' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'installationDate', label: 'Installed', formatter: (v) => formatDate(v) },
      { key: 'status', label: 'Status' },
      { key: 'pricePerUnit', label: 'Price/Unit', formatter: (v) => formatAmount(v) },
      { key: 'totalAmount', label: 'Total', formatter: (v) => formatAmount(v) },
      { key: 'isBilled', label: 'Billed' },
      { key: 'assignedTeamNames', label: 'Team' }
    ],
    equipInvoices: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'clientName', label: 'Client' },
      { key: 'clientPhone', label: 'Phone' },
      
      { key: 'equipmentType', label: 'Item' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'quantity', label: 'Qty' },
      { key: 'pricePerUnit', label: 'Price/Unit', formatter: (v) => formatAmount(v) },
      { key: 'installationCharge', label: 'Install Charge', formatter: (v) => formatAmount(v) },
      { key: 'billingDate', label: 'Billing Date', formatter: (v) => formatDate(v) },
      { key: 'totalAmount', label: 'Total', formatter: (v) => formatAmount(v) }
    ],
    guards: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'age', label: 'Age' },
      { key: 'experience', label: 'Exp' },
      { key: 'employmentType', label: 'Type' },
      { key: 'role', label: 'Role' },
      { key: 'status', label: 'Status' }
    ],
    salaries: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'memberName', label: 'Name' },
      { key: 'memberModel', label: 'Role' },
      { key: 'month', label: 'Month' },
      { key: 'baseSalary', label: 'Base', formatter: (v) => formatAmount(v) },
      { key: 'perDayRate', label: 'Rate/Day', formatter: (v) => formatAmount(v) },
      { key: 'absentDays', label: 'Absent' },
      { key: 'deduction', label: 'Deduction', formatter: (v) => formatAmount(v) },
      { key: 'otHours', label: 'OT Hrs' },
      { key: 'otAmount', label: 'OT Amt', formatter: (v) => formatAmount(v) },
      { key: 'totalAmount', label: 'Total', formatter: (v) => formatAmount(v) },
      { key: 'emailSent', label: 'Email Sent' }
    ],
    offRolls: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'totalHours', label: 'Total Hours' },
      { key: 'date', label: 'Date', formatter: (v) => formatDate(v) },
      { key: 'paymentDate', label: 'Payment Date', formatter: (v) => formatDate(v) },
      { key: 'amount', label: 'Amount', formatter: (v) => formatAmount(v) },
      { key: 'status', label: 'Status' }
    ],
    teams: [
      { key: 'timeline', label: 'Timeline', formatter: (v) => formatDate(v) },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Address' },
      { key: 'designation', label: 'Designation' },
      { key: 'employmentStatus', label: 'Employment' },
      { key: 'status', label: 'Status' },
      { key: 'assignedSiteName', label: 'Assigned Site' }
    ],
    attendance: [
      { key: 'name', label: 'Member Name' },
      { key: 'totalDays', label: 'Total Days' },
      { key: 'present', label: 'Present' },
      { key: 'absent', label: 'Absent' }
    ]
  };

  const columns = columnsByTab[activeTab] || columnsByTab.bills;

  const getValue = (item, key) => {
    switch (key) {
      case 'timeline':
        return formatDate(item.createdAt || item.date || item.billingDate || item.installationDate || item.paymentDate);
      case 'type':
        return item.billType || item.serviceType || item.role || item.status || '';
      case 'customerDetails':
      case 'clientName':
        return item.clientName || item.name || item.memberName || item.employeeName || '';
      case 'email':
      case 'clientEmail':
        return item.email || item.clientEmail || '';
      case 'phone':
      case 'clientPhone':
        return item.phone || item.clientPhone || '';
      case 'source':
        return item.source || '';
      case 'serviceType':
        return item.serviceType || '';
      case 'status':
        return item.status || '';
      case 'eventLocation':
        return item.eventLocation || '';
      case 'startDate':
        return item.startDate;
      case 'endDate':
        return item.endDate;
      case 'handler':
        return item.handler?.name || '';
      case 'createdAt':
        return item.createdAt;
      case 'itemName':
        return item.itemName || item.masterItem?.name || '';
      case 'stockQuantity':
        return item.stockQuantity || '';
      case 'lastUpdated':
        return item.lastUpdated;
      case 'address':
        return item.address || '';
      case 'gstNo':
        return item.gstNo || '';
      case 'invoiceNo':
        return item.invoiceNo || '';
      case 'monthYear':
        return item.month ? `${item.month} ${item.year || ''}`.trim() : '';
      case 'totalGuards':
        return item.totalGuards ?? '';
      case 'ratePerGuard':
        return item.ratePerGuard ?? 0;
      case 'totalAmount':
      case 'amount':
        return item.totalAmount ?? item.amount ?? item.ratePerGuard ?? 0;
      case 'equipmentNeeded':
        return item.equipmentNeeded ?? '';
      case 'capacity':
        return item.capacity || item.masterItem?.capacity || '';
      case 'installationDate':
        return item.installationDate;
      case 'pricePerUnit':
        return item.pricePerUnit || 0;
      case 'isBilled':
        return item.isBilled ? 'Yes' : 'No';
      case 'assignedTeamNames':
        return item.assignedTeam?.map(t => t.name).join(', ') || '';
      case 'equipmentType':
        return item.equipmentType || item.masterItem?.name || '';
      case 'quantity':
        return item.quantity || '';
      case 'installationCharge':
        return item.installationCharge || 0;
      case 'billingDate':
        return item.billingDate;
      case 'name':
        return item.name || item.employeeName || item.memberName || item.clientName || '';
      case 'age':
        return item.age || '';
      case 'experience':
        return item.experience || '';
      case 'employmentType':
        return item.employmentType || '';
      case 'role':
        return item.role || item.memberModel || item.employeeType || '';
      case 'memberName':
        return item.memberName || item.memberId?.name || item.guardId?.name || item.teamId?.name || item.name || '';
      case 'memberModel':
        return item.memberModel || item.employeeType || item.role || '';
      case 'month':
        return item.month || '';
      case 'baseSalary':
        return item.baseSalary ?? 0;
      case 'perDayRate':
        return item.perDayRate ?? 0;
      case 'absentDays':
        return item.absentDays || 0;
      case 'deduction':
        return item.deduction ?? 0;
      case 'otHours':
        return item.otHours || 0;
      case 'otAmount':
        return item.otAmount ?? 0;
      case 'emailSent':
        return item.emailSent ? 'Yes' : 'No';
      case 'totalHours':
        return item.totalHours ?? '';
      case 'date':
        return item.date;
      case 'paymentDate':
        return item.paymentDate;
      case 'designation':
        return item.designation || '';
      case 'employmentStatus':
        return item.employmentStatus || '';
      case 'assignedSiteName':
        return item.assignedSite?.clientName || item.assignedSite?.equipmentType || item.assignedSite?.name || '';
      default:
        return item[key] ?? '';
    }
  };

  const rows = (filteredData || []).map((item) => {
    const row = {};
    columns.forEach(col => {
      row[col.key] = getValue(item, col.key);
    });
    return row;
  });

  return (
    <div className="print-only" style={{ fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <style>
        {`.print-only { display: none; }
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          body * { visibility: hidden; }
          .print-only, .print-only * { visibility: visible; }
          .print-only { display: block; position: absolute; top: 0; left: 0; width: 100%; padding: 0; margin: 0; }
          .print-content { width: 100%; overflow-x: auto; }
          .print-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 10px; }
          .print-table th, .print-table td { border: 1px solid #d1d5db; padding: 6px; vertical-align: top; word-break: break-word; }
          .print-table th { background: #f3f4f6; text-align: left; font-weight: 700; }
          .print-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; gap: 8px; }
          .print-header h1 { margin: 0; font-size: 18px; color: #0f172a; }
          .print-header p { margin: 0; font-size: 10px; }
          .print-logo-img { width: 50px; height: auto; object-fit: contain; }
          .print-company { color: #0f172a; font-weight: 900; font-size: 16px; margin: 0; }
          .print-tagline { color: #b91c1c; font-weight: 700; font-size: 10px; margin: 0; letter-spacing: 0.1em; }
          .print-meta { text-align: right; font-size: 10px; color: #1f2937; }
          .print-report-title { font-weight: 700; margin: 4px 0 0; font-size: 12px; color: #0f172a; }
          .print-date-label { font-weight: 500; margin: 2px 0 0; font-size: 10px; color: #334155; }
          .print-footer { margin-top: 6px; font-size: 10px; color: #334155; }
        }`}
      </style>

      <div className="print-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <img src="/logo.jpg" alt="Krisha Fire Security" className="print-logo-img" />
          <div>
            <p className="print-company">KRISHA FIRE SECURITY</p>
            <p className="print-tagline">FIRE SAFETY EQUIPMENT & SERVICES</p>
            <p className="print-report-title">{reportTitle}</p>
            <p className="print-date-label">{reportDateLabel}</p>
          </div>
        </div>
        <div className="print-meta">
          <p>Business Terminal, Ahmedabad</p>
          <p>Contact: +91 98765 43210</p>
        </div>
      </div>

      <div className="print-content">
        <table className="print-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(filteredData || []).map((item, index) => (
            <tr key={index}>
              {columns.map(col => {
                const rawValue = getValue(item, col.key);
                const displayValue = col.formatter ? col.formatter(rawValue) : rawValue;
                return (
                  <td key={col.key}>
                    {displayValue || '—'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        </table>
      </div>
    </div>
  );
};

export default PrintReport;