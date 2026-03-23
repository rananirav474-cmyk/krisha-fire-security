import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import PrintReport from '../components/PrintReport';
import { Printer, Menu, X, Search } from 'lucide-react';

const Reports = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('bills');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    clients: [],
    inventory: [],
    bills: [],
    equipInvoices: [],
    // salaries array is used to hold salary-invoice records from backend
    salaries: [],
    leads: [],
    clientBills: [],
    equipments: [],
    guards: [],
    teams: [],
    offRolls: [],
    attendance: [],
    attendanceSummary: []
  });
  const [expandedInventory, setExpandedInventory] = useState({});

  const [timeFilter, setTimeFilter] = useState('full_year');
  const [customDates, setCustomDates] = useState({ start: '', end: '' });

  useEffect(() => {
    fetchReportData();
  }, []);

  useEffect(() => {
    if (activeTab === 'attendance') {
      fetchAttendanceSummary();
    }
  }, [timeFilter, customDates, activeTab]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/reports/summary');
      setData(res.data.data);
    } catch (err) {
      console.error('Report Sync Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceSummary = async () => {
    try {
      const now = new Date();
      let startDate, endDate;

      if (timeFilter === 'current_month') {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      } else if (timeFilter === 'last_month') {
        const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        startDate = new Date(year, lastMonth, 1).toISOString().split('T')[0];
        endDate = new Date(year, lastMonth + 1, 0).toISOString().split('T')[0];
      } else if (timeFilter === 'full_year') {
        startDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        endDate = new Date(now.getFullYear(), 11, 31).toISOString().split('T')[0];
      } else if (timeFilter === 'custom' && customDates.start && customDates.end) {
        startDate = customDates.start;
        endDate = customDates.end;
      } else {
        return; // No valid date range
      }

      const res = await axios.get(`http://localhost:5000/api/attendance/summary?startDate=${startDate}&endDate=${endDate}`);
      setData(prev => ({ ...prev, attendanceSummary: Array.isArray(res.data) ? res.data : [] }));
    } catch (err) {
      console.error('Attendance Summary Error:', err);
      setData(prev => ({ ...prev, attendanceSummary: [] }));
    }
  };

  const getFilteredByTime = (items) => {
    if (!Array.isArray(items)) return [];
    const now = new Date();
    return items.filter(item => {
      const itemDate = new Date(
        item.billingDate ||
        item.installationDate ||
        item.paymentDate ||
        item.date ||
        item.createdAt ||
        (item.purchaseHistory?.[0]?.purchaseDate) ||
        now
      );

      if (timeFilter === 'current_month') {
        return itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear();
      }
      if (timeFilter === 'last_month') {
        const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        return itemDate.getMonth() === lastMonth && itemDate.getFullYear() === year;
      }
      if (timeFilter === 'full_year') {
        return itemDate.getFullYear() === now.getFullYear();
      }
      if (timeFilter === 'custom' && customDates.start && customDates.end) {
        return itemDate >= new Date(customDates.start) && itemDate <= new Date(customDates.end);
      }
      return true;
    });
  };

  const currentViewData = activeTab === 'attendance' ? (Array.isArray(data.attendanceSummary) ? data.attendanceSummary : []) : getFilteredByTime(data[activeTab] || []);

  const filteredData = currentViewData.filter(item => {
    const search = searchTerm.toLowerCase();
    const values = [
      item.clientName,
      item.clientPhone,
      item.clientEmail,
      item.name,
      item.memberName,
      item.employeeName,
      item.phone,
      item.email,
      item.address,
      item.gstNo,
      item.serviceType,
      item.guardCount,
      item.eventDate,
      item.assignedGuards?.map(g => g.name).join(' '),
      item.assignedTeam?.map(t => t.name).join(' '),
      item.invoiceNo,
      item.totalGuards,
      item.ratePerGuard,
      item.status,
      item.itemName,
      item.masterItem?.name,
      item.masterItem?.category,
      item.source,
      item.requirement,
      item.capacity,
      item.equipmentNeeded,
      item.quantity,
      item.locationOnSite,
      item.installationDate,
      item.pricePerUnit,
      item.installationCharge,
      item.billingDate,
      item.isBilled,
      item.eventLocation,
      item.handler?.name,
      item.role,
      item.memberModel,
      item.employeeType,
      item.assignedSite?.clientName,
      item.assignedSite?.equipmentType,
      item.assignedSite?.name,
      item.address,
      item.designation,
      item.employmentStatus,
      item.status,
      item.age,
      item.experience,
      item.month,
      item.year,
      item.baseSalary,
      item.perDayRate,
      item.deduction,
      item.otHours,
      item.otAmount,
      item.totalAmount,
      item.totalHours,
      item.paymentDate,
      // Attendance specific fields
      item.totalDays?.toString(),
      item.present?.toString(),
      item.absent?.toString()
    ];
    return values.some(v => v && v.toString().toLowerCase().includes(search));
  });




  const tabList = [
    { key: 'bills', label: 'Bills' },
    // salary tab remains but renamed to indicate invoices
    { key: 'salaries', label: 'Salary Invoices' },
    { key: 'leads', label: 'Leads' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'clients', label: 'Clients' },
    { key: 'clientBills', label: 'Client Billing' },
    { key: 'equipments', label: 'Fire Equipment' },
    { key: 'equipInvoices', label: 'Equipment Billing' },
    { key: 'guards', label: 'Guard Management' },
    { key: 'offRolls', label: 'Off-Roll Salary' },
    { key: 'teams', label: 'Team Management' },
    { key: 'attendance', label: 'Attendance' }
  ];

  return (
    <div className="flex h-screen bg-[#f8fafc] font-sans overflow-hidden">
      <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-4 right-4 p-2 text-slate-500"><X size={24} /></button>
        <Sidebar />
      </aside>

      {isSidebarOpen && <div className="fixed inset-0 bg-black/20 z-[140] lg:hidden" onClick={() => setIsSidebarOpen(false)} />}

      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

        <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0 no-print">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg"><Menu size={20} /></button>
              <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                Audit <span className="text-red-600">Records</span>
              </h1>
            </div>

            <div className="flex flex-wrap bg-white p-1 rounded-2xl shadow-sm border border-slate-100 w-full md:w-auto overflow-x-auto">
              {['current_month', 'last_month', 'full_year', 'custom'].map((f) => (
                <button
                  key={f} onClick={() => setTimeFilter(f)}
                  className={`px-4 py-2 rounded-xl font-black uppercase text-[9px] tracking-widest transition-all ${timeFilter === f ? 'bg-red-600 text-white shadow-md' : 'text-slate-400'}`}
                >
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <header className="relative mb-6 bg-white p-6 md:p-8 rounded-[2rem] shadow-xl border border-white overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="bg-red-100 p-3 rounded-2xl text-red-600"><Search size={24} /></div>
                <div>
                  <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] uppercase italic">Audit Intelligence</p>
                  <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                    Reviewing <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">{timeFilter.replace('_', ' ')} Records</span>
                  </h2>
                </div>
              </div>

              {timeFilter === 'custom' && (
                <div className="flex items-center gap-2">
                  <input type="date" className="p-2 border rounded-lg text-xs font-bold" onChange={(e) => setCustomDates({ ...customDates, start: e.target.value })} />
                  <span className="font-black">TO</span>
                  <input type="date" className="p-2 border rounded-lg text-xs font-bold" onChange={(e) => setCustomDates({ ...customDates, end: e.target.value })} />
                </div>
              )}

              <button onClick={() => window.print()} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-red-600 transition-all flex items-center gap-2">
                <Printer size={14} /> Print
              </button>
            </div>
          </header>



          <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide border-b">
            {tabList.map(tab => (
              <button
                key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-3 rounded-t-xl font-black uppercase text-[10px] tracking-widest transition-all ${activeTab === tab.key ? 'bg-white border-x border-t text-red-600' : 'text-slate-400'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">
          <div className="bg-white rounded-[2.5rem] shadow-2xl border border-white p-6 md:p-10">
            <PrintReport activeTab={activeTab} filteredData={filteredData} timeFilter={timeFilter} customDates={customDates} />
            <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text" placeholder="Search by name..."
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 rounded-xl font-bold text-sm outline-none border-2 border-transparent focus:border-red-600"
                  value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Showing {filteredData.length} Records</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b-2 border-slate-100">
                  <tr>
                    <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Timeline</th>
                    {activeTab === 'bills' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Type</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Client / Details</th>
                        <th className="py-4 px-2 text-right text-[10px] font-black uppercase text-slate-400">Amount</th>
                      </>
                    )}

                    {activeTab === 'leads' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Client Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Phone</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Source</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Service Type</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Location</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Start Date</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">End Date</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Handler</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Status</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Created</th>
                      </>
                    )}
                    {activeTab === 'inventory' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Item Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Stock</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Last Updated</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Purchases</th>
                      </>
                    )}
                    {activeTab === 'clients' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Client Details</th>
                        <th className="py-4 px-2 text-right text-[10px] font-black uppercase text-slate-400">GST / Address</th>
                      </>
                    )}
                    {activeTab === 'clientBills' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Invoice #</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Client Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Month</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Guards</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Rate/Guard</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Status</th>
                        <th className="py-4 px-2 text-right text-[10px] font-black uppercase text-slate-400">Amount</th>
                      </>
                    )}
                    {activeTab === 'equipments' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Client</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Phone</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Email</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Address</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Item</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Qty</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Capacity</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Installed</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Status</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Price/Unit</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Total</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Billed</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Team</th>
                      </>
                    )}
                    {activeTab === 'equipInvoices' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Client</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Phone</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Item</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Capacity</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Qty</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Price/Unit</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Install Charge</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Billing Date</th>
                        <th className="py-4 px-2 text-right text-[10px] font-black uppercase text-slate-400">Total</th>
                      </>
                    )}
                    {activeTab === 'guards' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Phone</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Email</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Age</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Exp</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Type</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Role</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Status</th>
                      </>
                    )}
                    {activeTab === 'salaries' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Role</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Month</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Base</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Rate/Day</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Absent</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Deduction</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">OT Hrs</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">OT Amt</th>
                        <th className="py-4 px-2 text-right text-[10px] font-black uppercase text-slate-400">Total</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Email Sent</th>
                      </>
                    )}
                    {activeTab === 'offRolls' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Phone</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Email</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Total Hours</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Date</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Payment Date</th>
                        <th className="py-4 px-2 text-right text-[10px] font-black uppercase text-slate-400">Amount</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Status</th>
                      </>
                    )}
                    {activeTab === 'teams' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Name</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Phone</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Email</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Address</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Designation</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Employment</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Status</th>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Assigned Site</th>
                      </>
                    )}
                    {activeTab === 'attendance' && (
                      <>
                        <th className="py-4 px-2 text-[10px] font-black uppercase text-slate-400">Name</th>
                        <th className="py-4 px-2 text-center text-[10px] font-black uppercase text-slate-400">Total Days</th>
                        <th className="py-4 px-2 text-center text-[10px] font-black uppercase text-slate-400">Present</th>
                        <th className="py-4 px-2 text-center text-[10px] font-black uppercase text-slate-400">Absent</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredData.map((item, idx) => {
                    const rowKey = item._id || idx;
                    const isInventoryExpanded = activeTab === 'inventory' && expandedInventory[item._id];

                    return (
                      <React.Fragment key={rowKey}>
                        <tr className="hover:bg-slate-50/50 transition-all">
                          <td className="py-5 px-2">
                            <span className="font-black text-slate-900 text-xs uppercase">
                              {activeTab === 'attendance' ? timeFilter.replace('_', ' ') : new Date(item.createdAt || item.date || item.billingDate || item.installationDate || item.paymentDate || (item.purchaseHistory?.[0]?.purchaseDate)).toLocaleDateString('en-GB')}
                            </span>
                          </td>
                          {activeTab === 'bills' && (
                            <>
                              <td className="py-5 px-2">
                                <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${item.billType === 'Security Guard' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-orange-50 text-orange-600 border-orange-200'
                                  }`}>
                                  {item.billType || 'Fire Equipment'}
                                </span>
                              </td>
                              <td className="py-5 px-2">
                                <p className="font-black text-slate-800 uppercase text-sm">{item.clientName}</p>
                                <p className="text-[10px] font-bold text-slate-400 italic">
                                  {item.month ? `${item.month} ${item.year}` : `${item.equipmentType || 'Equipment'} (${item.quantity || 1} Qty)`}
                                </p>
                              </td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-sm">
                                ₹{(item.totalAmount || 0).toLocaleString()}
                              </td>
                            </>
                          )}

                          {activeTab === 'leads' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientName}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.phone || 'N/A'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.source || 'N/A'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.serviceType}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.eventLocation || 'N/A'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.startDate ? new Date(item.startDate).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.endDate ? new Date(item.endDate).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.handler?.name || 'N/A'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.status}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{new Date(item.createdAt).toLocaleDateString('en-GB')}</td>
                            </>
                          )}
                          {activeTab === 'inventory' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.masterItem ? `${item.masterItem.name} (${item.masterItem.category})` : item.itemName}</td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-sm">
                                {item.stockQuantity} Units
                              </td>
                              <td className="py-5 px-2 font-black text-slate-800 text-sm">{item.lastUpdated ? new Date(item.lastUpdated).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 text-sm">
                                <button
                                  onClick={() => setExpandedInventory(prev => ({ ...prev, [item._id]: !prev[item._id] }))}
                                  className="px-3 py-1 bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition"
                                >
                                  {expandedInventory[item._id] ? 'Hide' : 'View'} ({(item.purchaseHistory || []).length})
                                </button>
                              </td>
                            </>
                          )}
                          {activeTab === 'clients' && (
                            <>
                              <td className="py-5 px-2">
                                <p className="font-black text-slate-800 uppercase text-sm">{item.clientName}</p>
                                <p className="text-[9px] font-bold text-slate-400">{item.email}</p>
                                {item.phone && (
                                  <p className="text-[10px] text-slate-500">Phone: {item.phone}</p>
                                )}
                                {item.serviceType && (
                                  <p className="text-[10px] text-slate-500">Service: {item.serviceType}</p>
                                )}
                                {item.guardCount && (
                                  <p className="text-[10px] text-slate-500">Guards: {item.guardCount}</p>
                                )}
                                {item.eventDate && (
                                  <p className="text-[10px] text-slate-500">Event: {new Date(item.eventDate).toLocaleDateString('en-GB')}</p>
                                )}
                                {item.assignedGuards?.length > 0 && (
                                  <p className="text-[10px] text-slate-500">Assigned Guards: {item.assignedGuards.map(g => g.name).join(', ')}</p>
                                )}
                                {item.assignedTeam?.length > 0 && (
                                  <p className="text-[10px] text-slate-500">Assigned Team: {item.assignedTeam.map(t => t.name).join(', ')}</p>
                                )}
                              </td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-[10px] uppercase">
                                {item.gstNo || 'No GST'} | {item.address}
                              </td>
                            </>
                          )}
                          {activeTab === 'clientBills' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.invoiceNo || '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientName}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.month} {item.year}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.totalGuards || 0}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.ratePerGuard || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.status || '—'}</td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-sm">₹{(item.totalAmount || 0).toLocaleString()}</td>
                            </>
                          )}
                          {activeTab === 'equipments' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientName}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientPhone}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientEmail}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.address}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.masterItem ? item.masterItem.name : ''}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.equipmentNeeded || 0}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.capacity}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.installationDate ? new Date(item.installationDate).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.status}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.pricePerUnit || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.totalAmount || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.isBilled ? 'Yes' : 'No'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{(item.assignedTeam || []).map(t => t.name).join(', ')}</td>
                            </>
                          )}
                          {activeTab === 'equipInvoices' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientName}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.clientPhone}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.equipmentType || item.equipmentId?.masterItem?.name}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.capacity || item.equipmentId?.capacity}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.quantity || 0}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.pricePerUnit || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.installationCharge || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.billingDate ? new Date(item.billingDate).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-sm">₹{(item.totalAmount || 0).toLocaleString()}</td>
                            </>
                          )}
                          {activeTab === 'guards' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.name}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.phone}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.email}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.age}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.experience}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.employmentType}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.role}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.status}</td>
                            </>
                          )}

                          {activeTab === 'salaries' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.memberName || item.employeeName || item.memberId?.name || item.guardId?.name || item.teamId?.name || item.name}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.memberModel || item.employeeType || item.role}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.month}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.baseSalary || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.perDayRate || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.absentDays || 0}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.deduction || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.otHours || 0}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">₹{(item.otAmount || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-sm">₹{(item.totalAmount || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.emailSent ? 'Yes' : 'No'}</td>
                            </>
                          )}
                          {activeTab === 'offRolls' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.name || item.employeeName || item.memberName || '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.phone}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.email}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.totalHours}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.date ? new Date(item.date).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.paymentDate ? new Date(item.paymentDate).toLocaleDateString('en-GB') : '—'}</td>
                              <td className="py-5 px-2 text-right font-black text-slate-900 text-sm">₹{(item.amount || 0).toLocaleString()}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.status}</td>
                            </>
                          )}
                          {activeTab === 'teams' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.name}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.phone}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.email}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.address}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.designation}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.employmentStatus}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.status}</td>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.assignedSite ? (item.assignedSite.clientName || item.assignedSite.equipmentType || item.assignedSite.name || '—') : '—'}</td>
                            </>
                          )}
                          {activeTab === 'attendance' && (
                            <>
                              <td className="py-5 px-2 font-black text-slate-800 uppercase text-sm">{item.name}</td>
                              <td className="py-5 px-2 text-center font-black text-slate-800 uppercase text-sm">{item.totalDays}</td>
                              <td className="py-5 px-2 text-center font-black text-green-600 uppercase text-sm">{item.present}</td>
                              <td className="py-5 px-2 text-center font-black text-red-600 uppercase text-sm">{item.absent}</td>
                            </>
                          )}
                        </tr>
                        {isInventoryExpanded && (
                          <tr key={`${rowKey}-details`} className="bg-slate-50">
                            <td colSpan={10} className="py-5 px-2">
                              <div className="space-y-2">
                                <p className="text-[10px] font-black text-slate-400 uppercase">Purchase History</p>
                                {(item.purchaseHistory || []).length === 0 ? (
                                  <p className="text-sm text-slate-600">No purchase history recorded.</p>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {(item.purchaseHistory || []).map((ph, idx) => (
                                      <div key={idx} className="bg-white rounded-xl p-4 border border-slate-100">
                                        <p className="text-[11px] font-black text-slate-800">{ph.vendorName} • {new Date(ph.purchaseDate).toLocaleDateString('en-GB')}</p>
                                        <p className="text-[10px] text-slate-500">Qty: {ph.quantityBought} @ ₹{ph.purchasePricePerUnit.toLocaleString()}</p>
                                        <p className="text-[10px] font-black text-slate-800">Total: ₹{ph.totalPurchaseAmount.toLocaleString()}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Reports;