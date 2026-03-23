import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import io from 'socket.io-client';

import {
  MapPin, Phone, X, Calendar, ShieldCheck,
  PlayCircle, Clock, CheckCircle2, Flame,
  Receipt, UserCheck, ChevronRight, ChevronLeft, Hash, Layers, AlertCircle, Users, IndianRupee, Menu,
  TrendingUp
} from 'lucide-react';

const socket = io('http://localhost:5000');

const Dashboard = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [guards, setGuards] = useState([]);
  const [allGuards, setAllGuards] = useState([]);
  const [activities, setActivities] = useState({ today: [], next: [], completed: [] });
  const [equipmentList, setEquipmentList] = useState([]);

  // --- ADDED: Analytics State ---
  const [attStats, setAttStats] = useState({ present: 0, absent: 0, total: 0 });
  const [attStatsGuards, setAttStatsGuards] = useState({ present: 0, absent: 0, total: 0 });
  const [attStatsTeam, setAttStatsTeam] = useState({ present: 0, absent: 0, total: 0 });
  const [totalBilling, setTotalBilling] = useState(0);
  const [billingHistoryCount, setBillingHistoryCount] = useState(0);
  const [currentMonthBilling, setCurrentMonthBilling] = useState(0);
  const [currentMonthEquipmentBilling, setCurrentMonthEquipmentBilling] = useState(0);
  const [equipmentBillingCount, setEquipmentBillingCount] = useState(0);
  const [totalEquipmentBilling, setTotalEquipmentBilling] = useState(0);
  const [salaryStats, setSalaryStats] = useState({ currentMonthPaid:0, totalSalaryPaid: 0, salaryInvoices: 0 });

  // --- NEW: Additional Module Stats ---
  const [leadsStats, setLeadsStats] = useState({ total: 0, pending: 0, confirmed: 0, thisMonth: 0, yearTotal: 0 });


  const [listModal, setListModal] = useState({ show: false, title: '', data: [], type: '' });
  const [detailModal, setDetailModal] = useState({ show: false, item: null, type: '' });
  const [attModal, setAttModal] = useState({ show: false, data: [] });

  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const [stock, setStock] = useState([]);
  const role = localStorage.getItem('userRole') || 'Boss';

  const fetchData = async () => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];

      const [clientsRes, equipRes, guardsRes, attRes] = await Promise.all([
        axios.get('http://localhost:5000/api/clients'),
        axios.get('http://localhost:5000/api/equipment/list'),
        axios.get('http://localhost:5000/api/guards'),
        // Updated to fetch history to ensure unique guard calculation
        axios.get(`http://localhost:5000/api/attendance/history?date=${todayStr}`)
      ]);

      setAllGuards(guardsRes.data);
      setEquipmentList(equipRes.data);

      // --- ADDED: Attendance Unique Calculation ---
      // compute separate stats for guards and team members
      const uniqueMap = {}; // key -> { status, model }
      attRes.data.forEach(record => {
        // determine id and model from returned doc
        let id = null;
        let model = record.memberModel;
        if (!model) {
          if (record.guardId) model = 'Guard';
          else if (record.teamId) model = 'Team';
        }
        if (record.memberId) id = record.memberId._id || record.memberId;
        else if (record.guardId) id = record.guardId._id || record.guardId;
        else if (record.teamId) id = record.teamId._id || record.teamId;
        if (!id) return;
        uniqueMap[id] = { status: record.status, model };
      });

      const guardStatuses = Object.values(uniqueMap).filter(i => i.model === 'Guard').map(i => i.status);
      const teamStatuses = Object.values(uniqueMap).filter(i => i.model === 'Team').map(i => i.status);

      setAttStatsGuards({
        present: guardStatuses.filter(s => s === 'Present').length,
        absent: guardStatuses.filter(s => s === 'Absent').length,
        total: guardStatuses.length
      });
      setAttStatsTeam({
        present: teamStatuses.filter(s => s === 'Present').length,
        absent: teamStatuses.filter(s => s === 'Absent').length,
        total: teamStatuses.length
      });

      // old aggregated stat for compatibility with other components
      setAttStats({
        present: guardStatuses.filter(s => s === 'Present').length + teamStatuses.filter(s => s === 'Present').length,
        absent: guardStatuses.filter(s => s === 'Absent').length + teamStatuses.filter(s => s === 'Absent').length
      });

      const now = new Date();
      now.setHours(0, 0, 0, 0);

      const sortedClients = clientsRes.data.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

      const categorized = sortedClients.reduce((acc, client) => {
        if (!client.eventDate) return acc;
        const eventDate = new Date(client.eventDate);
        eventDate.setHours(0, 0, 0, 0);

        if (eventDate.getTime() === now.getTime()) acc.today.push(client);
        else if (eventDate > now) acc.next.push(client);
        else acc.completed.push(client);
        return acc;
      }, { today: [], next: [], completed: [] });

      setActivities(categorized);
    } catch (err) { console.error("Dashboard Data Fetch Error:", err); }
  };


  // --- ADDED: Client Payment History Fetch Function ---
  const fetchClientBillingStats = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/client-billing/history');
      const payments = res.data || [];
      
      if (payments.length === 0) {
        setTotalBilling(0);
        setCurrentMonthBilling(0);
        setBillingHistoryCount(0);
        return;
      }
      
      // Calculate totals from all payments
      const total = payments.reduce((sum, payment) => {
        return sum + (Number(payment.totalAmount) || 0);
      }, 0);
      setTotalBilling(total);
      setBillingHistoryCount(payments.length);
      
      // Calculate current month total
      const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
      const currSum = payments.reduce((sum, payment) => {
        const paymentDate = new Date(payment.createdAt || payment.timestamps);
        const mString = paymentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
        return mString === currentMonth ? sum + (Number(payment.totalAmount) || 0) : sum;
      }, 0);
      setCurrentMonthBilling(currSum);
    } catch (err) {
      console.error("Error fetching client payment stats:", err);
      setTotalBilling(0);
      setCurrentMonthBilling(0);
      setBillingHistoryCount(0);
    }
  };

  // --- Equipment Invoice History Fetch Function ---
  const fetchEquipmentBillingStats = async () => {
    try {
      // Fetch from EquipmentInvoice collection
      const res = await axios.get('http://localhost:5000/api/equipment-invoices');
      const invoices = res.data || [];
      
      if (invoices.length === 0) {
        setTotalEquipmentBilling(0);
        setCurrentMonthEquipmentBilling(0);
        setEquipmentBillingCount(0);
        return;
      }
      
      // Calculate total from all invoices
      const total = invoices.reduce((sum, invoice) => {
        return sum + (Number(invoice.totalAmount) || 0);
      }, 0);
      setTotalEquipmentBilling(total);
      setEquipmentBillingCount(invoices.length);
      
      // Calculate current month total
      const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
      const currSum = invoices.reduce((sum, invoice) => {
        const invoiceDate = new Date(invoice.billingDate || invoice.createdAt || invoice.timestamps);
        const mString = invoiceDate.toLocaleString('default', { month: 'long', year: 'numeric' });
        return mString === currentMonth ? sum + (Number(invoice.totalAmount) || 0) : sum;
      }, 0);
      setCurrentMonthEquipmentBilling(currSum);
    } catch (err) {
      console.error("Error fetching equipment invoice stats:", err);
      setTotalEquipmentBilling(0);
      setCurrentMonthEquipmentBilling(0);
      setEquipmentBillingCount(0);
    }
  };

  const fetchSalaryStats = async () => {
    try {
      // fetch full salary history and compute stats client-side
      const res = await axios.get("http://localhost:5000/api/finance/salary-history");
      const invoices = res.data || [];
      const totalPaid = invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
      const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
      const currentMonthPaid = invoices.reduce((sum, inv) => {
        const paidDate = new Date(inv.paidOn || inv.createdAt || inv.date);
        const mString = paidDate.toLocaleString('default', { month: 'long', year: 'numeric' });
        return mString === currentMonth ? sum + (inv.totalAmount || 0) : sum;
      }, 0);

      setSalaryStats({ currentMonthPaid, totalSalaryPaid: totalPaid, salaryInvoices: invoices.length });
    } catch (err) {
      console.error("Salary fetch error", err);
    }
  };

  // Fetch Attendance History
  const fetchAttendanceHistory = async () => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const res = await axios.get(`http://localhost:5000/api/attendance/history?date=${todayStr}`);
      setAttModal({ show: true, data: res.data || [] });
    } catch (err) {
      console.error("Attendance history fetch error", err);
    }
  };

  // --- NEW: Fetch Leads Stats ---
  const fetchLeadsStats = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/leads');
      const leads = res.data || [];
      const total = leads.length;
      const pending = leads.filter(lead => lead.status === 'Pending').length;
      const confirmed = leads.filter(lead => lead.status === 'Confirm').length;
      const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
      const currentYear = new Date().getFullYear();

      const thisMonth = leads.filter(lead => {
        const createdDate = new Date(lead.createdAt || lead.date);
        const mString = createdDate.toLocaleString('default', { month: 'long', year: 'numeric' });
        return mString === currentMonth;
      }).length;

      const yearTotal = leads.filter(lead => {
        const createdDate = new Date(lead.createdAt || lead.date);
        return createdDate.getFullYear() === currentYear;
      }).length;

      setLeadsStats({ total, pending, confirmed, thisMonth, yearTotal });
    } catch (err) {
      console.error("Leads stats fetch error", err);
    }
  };


  useEffect(() => {
    fetchClientBillingStats(); // Initializing billing data
    fetchEquipmentBillingStats(); // Initializing equipment billing data
    fetchSalaryStats();
    fetchData();
    fetchLeadsStats(); // New: Leads stats
    const fetchInventory = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/inventory');
        setStock(res.data);
      } catch (err) {
        console.error("Error fetching inventory for dashboard:", err);
      }
    };
    fetchInventory();
  }, []);


  useEffect(() => {
    socket.on('location_feed', (data) => setGuards(data));
    return () => socket.off('location_feed');
  }, []);

  useEffect(() => {
    // Reset the active event index if the upcoming events list changes (e.g., becomes empty)
    if (activeEventIndex >= activities.next.length) {
      setActiveEventIndex(0);
    }
  }, [activities.next.length, activeEventIndex]);

  const handleRemoveGuard = async (guardId, clientId) => {
    if (window.confirm("Are you sure you want to remove this guard from this site?")) {
      try {
        await axios.post('http://localhost:5000/api/guards/remove', {
          guardId: guardId,
          clientId: clientId
        });
        fetchData();
      } catch (err) {
        console.error("Removal failed", err);
        alert("Error removing guard");
      }
    }
  };

  // --- ADDED: Currency Formatter ---
  const formatCurrency = (num) => {
    if (num >= 100000) return `₹ ${(num / 100000).toFixed(2)}L`;
    return `₹ ${num.toLocaleString('en-IN')}`;
  };

  const nextEvent = () => {
    if (activeEventIndex < activities.next.length - 1) setActiveEventIndex(activeEventIndex + 1);
  };
  const prevEvent = () => {
    if (activeEventIndex > 0) setActiveEventIndex(activeEventIndex - 1);
  };

  const ActivityBox = ({ title, count, icon: Icon, color, onClick }) => (
    <div
      onClick={onClick}
      className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 hover:shadow-lg hover:border-slate-300 transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start mb-6">
        <div className={`p-3 rounded-2xl ${color.bg} ${color.text}`}>
          <Icon size={24} />
        </div>
        <span className="text-4xl font-black text-slate-900">{count}</span>
      </div>
      <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">{title}</h3>
      <p className="text-[10px] font-black text-blue-600 uppercase mt-2 flex items-center gap-1">
        VIEW ALL <ChevronRight size={12} />
      </p>
    </div>
  );

  // Calculate Total Purchase Amount from the stock state
  const totalPurchaseValue = stock.reduce((acc, item) => {
    // Sum up the history for this specific item
    const itemTotal = (item.purchaseHistory || []).reduce((sum, history) => {
      return sum + (Number(history.totalPurchaseAmount) || 0);
    }, 0);
    return acc + itemTotal;
  }, 0);

  // current month inventory purchases
  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
  const currentMonthInventory = stock.reduce((acc, item) => {
    const monthTotal = (item.purchaseHistory || []).reduce((sum, history) => {
      const date = new Date(history.purchaseDate || history.createdAt || history.date);
      const mString = date.toLocaleString('default', { month: 'long', year: 'numeric' });
      return mString === currentMonth ? sum + (Number(history.totalPurchaseAmount) || 0) : sum;
    }, 0);
    return acc + monthTotal;
  }, 0);


  return (
    /* 1. Page Wrapper: Locks the screen height to prevent double scrollbars */
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">

      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <Sidebar />
      </aside>

      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-[140] lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* 2. Main Content: flex-col ensures the header and body stack correctly */}
      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

        {/* ✅ FIXED HEADER WRAPPER - This makes your header stay at the top */}
        <div className="sticky top-0 z-40 bg-slate-50 p-4 md:p-8 lg:p-10 pb-0">

          {/* Mobile Header (Menu Button + Brand Title) */}
          <div className="lg:hidden flex items-center gap-4 px-4 mb-6 print:hidden">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-3 bg-slate-900 text-white rounded-xl shadow-lg active:scale-95 transition-transform"
            >
              <Menu size={20} />
            </button>

            <h2 className="text-xl font-black uppercase italic tracking-tighter text-slate-900 leading-none">
              Krisha <span className="text-red-600">Fire & Security</span>
            </h2>
          </div>


          {/* YOUR HEADER DESIGN */}
          <header className="relative mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-visible">
            <div className="relative z-10 flex justify-between items-end">
              <div>
                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase">System Live</p>
                <h1 className="text-2xl sm:text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
                  Welcome, <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">{role}</span>
                </h1>
              </div>
            </div>
          </header>
        </div>

        {/* ✅ SCROLLABLE BODY AREA */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-12">
            {/* 1. Total Guards */}
            {/* <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
             <div className="flex items-center gap-3 mb-4"><div className="p-2 bg-red-50 text-red-600 rounded-xl"><ShieldCheck size={20}/></div><h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Total Guard</h3></div>
             <p className="text-3xl font-black text-slate-900">{allGuards.length}</p>
          </div> */}

            {/* 2.Today's Attendance */}
            <div 
              onClick={fetchAttendanceHistory}
              className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md cursor-pointer"
            >

              {/* Header Section */}
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-50 text-slate-400 rounded-xl">
                  <UserCheck size={20} />
                </div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Attendance Status
                </h3>
              </div>

              {/* Main Stats - side-by-side columns to maintain original card height */}
              <div className="flex justify-between py-2">
                {/* Guards Column */}
                <div className="flex flex-col items-start">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-slate-800 w-8">
                      {attStatsGuards.total}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Guards
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-green-600 w-8">
                      {attStatsGuards.present}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Present
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-red-600 w-8">
                      {attStatsGuards.absent}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Absent
                    </p>
                  </div>
                </div>

                {/* Team Column */}
                <div className="flex flex-col items-start">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-slate-800 w-8">
                      {attStatsTeam.total}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Team
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-green-600 w-8">
                      {attStatsTeam.present}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Present
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-red-600 w-8">
                      {attStatsTeam.absent}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Absent
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer - Visual indicator only */}
              <div className="pt-3 border-t border-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-200"></div>
                  <p className="text-[9px] font-bold text-slate-300 uppercase tracking-tighter">System Updated Live</p>
                </div>
              </div>
            </div>

            {/* 3. Client Billing Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Receipt size={20} /></div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Client Billing</h3>
                </div>
                <div className="bg-blue-100 text-blue-700 text-[9px] font-black px-2 py-1 rounded-lg uppercase">Live</div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-3xl font-black text-slate-900 leading-none">{formatCurrency(currentMonthBilling)}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">This Month</p>
                </div>
                <p className="text-sm font-black text-slate-800 mt-1">Total Year: {formatCurrency(totalBilling)}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center">
                <p className="text-[9px] font-black text-slate-400 uppercase">Invoices Issued</p>
                <p className="text-sm font-black text-blue-600">{billingHistoryCount}</p>
              </div>
            </div>

            {/* Equipment Billing Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-50 text-orange-600 rounded-xl"><Flame size={20} /></div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Equipment Billing</h3>
                </div>
                <div className="bg-orange-100 text-orange-700 text-[9px] font-black px-2 py-1 rounded-lg uppercase">Live</div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-3xl font-black text-slate-900 leading-none">{formatCurrency(currentMonthEquipmentBilling)}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Month Revenue</p>
                </div>
                <p className="text-sm font-black text-slate-800 mt-1">Total Year: {formatCurrency(totalEquipmentBilling)}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center">
                <p className="text-[9px] font-black text-slate-400 uppercase">Rentals Active</p>
                <p className="text-sm font-black text-orange-600">{equipmentBillingCount}</p>
              </div>
            </div>

            {/* 4. Salary Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                    <Receipt size={20} />
                  </div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Total Salary Paid in 2026
                  </h3>
                </div>
                <div className="bg-purple-100 text-purple-700 text-[9px] font-black px-2 py-1 rounded-lg uppercase">
                  Live
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-3xl font-black text-slate-900 leading-none">
                  {formatCurrency(salaryStats.currentMonthPaid || 0)}
                </p>

                <div className="flex items-center gap-2 mt-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                    This Month Paid
                  </p>
                </div>

                <p className="text-sm font-black text-slate-800 mt-1">
                  Total Paid : {formatCurrency(salaryStats.totalSalaryPaid)}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center">
                <p className="text-[9px] font-black text-slate-400 uppercase">
                  Salary Invoices
                </p>
                <p className="text-sm font-black text-purple-600">
                  {salaryStats.salaryInvoices}
                </p>
              </div>
            </div>

            {/* Inventory Value Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                    <IndianRupee size={20} />
                  </div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Inventory Purchases This Month
                  </h3>
                </div>
                <div className="bg-green-100 text-green-700 text-[9px] font-black px-2 py-1 rounded-lg uppercase">
                  Assets
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-3xl font-black text-slate-900 leading-none">
                  ₹{currentMonthInventory.toLocaleString('en-IN')}
                </p>

                <div className="flex items-center gap-2 mt-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                    Factory Investment
                  </p>
                </div>
                <p className="text-sm font-black text-slate-800 mt-1">Total Value : ₹{totalPurchaseValue.toLocaleString('en-IN')}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center">
                <p className="text-[9px] font-black text-slate-400 uppercase">
                  Stock Categories
                </p>
                <p className="text-sm font-black text-green-600">
                  {stock.length} Items
                </p>
              </div>
            </div>

            {/* NEW: Leads Management Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-50 text-yellow-600 rounded-xl">
                    <TrendingUp size={20} />
                  </div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Lead Management</h3>
                </div>
                <div className="bg-yellow-100 text-yellow-700 text-[9px] font-black px-2 py-1 rounded-lg uppercase">Sales</div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-3xl font-black text-slate-900 leading-none">{leadsStats.thisMonth}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">This Month</p>
                </div>
                <p className="text-sm font-black text-slate-800 mt-1">Total Year: {leadsStats.yearTotal}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center">
                <p className="text-[9px] font-black text-slate-400 uppercase">Pending</p>
                <p className="text-sm font-black text-yellow-600">{leadsStats.pending}</p>
              </div>
            </div>

          </div>

          {/* SECOND ROW: Equipment Status and Client Events */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-12">
            
            {/* Equipment Status Card */}
            <div 
              onClick={() => setListModal({ show: true, title: "Asset Inventory", data: equipmentList, type: 'equip' })}
              className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
                  <Flame size={20} />
                </div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Equipment Status</h3>
              </div>
              <p className="text-3xl font-black text-slate-900 mb-4">{equipmentList.length}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-3">Total Rentals</p>
              <div className="space-y-2">
                {equipmentList.slice(0, 2).map((item, idx) => (
                  <div key={idx} className="text-[9px] text-slate-600">
                    <span className="font-bold">{item.equipmentType}</span> - {item.capacity || 'N/A'}
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-black text-orange-600 uppercase mt-3 flex items-center gap-1">
                VIEW ALL <ChevronRight size={12} />
              </p>
            </div>

            {/* Today's Client Event */}
            <div 
              onClick={() => setListModal({ show: true, title: "Today's Deployment", data: activities.today, type: 'client' })}
              className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                    <PlayCircle size={20} />
                  </div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Today's Event</h3>
                </div>
                {activities.today.length > 0 && <span className="bg-red-100 text-red-700 text-[8px] font-black px-2 py-1 rounded-lg">LIVE</span>}
              </div>
              <p className="text-3xl font-black text-slate-900 mb-4">{activities.today.length}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-3">Client Deployments</p>
              <div className="space-y-2">
                {activities.today.slice(0, 2).map((item, idx) => (
                  <div key={idx} className="text-[9px] text-slate-600">
                    <span className="font-bold">{item.clientName?.substring(0, 15)}</span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-black text-red-600 uppercase mt-3 flex items-center gap-1">
                VIEW ALL <ChevronRight size={12} />
              </p>
            </div>

            {/* Upcoming Client Event */}
            <div 
              onClick={() => setListModal({ show: true, title: "Upcoming Schedule", data: activities.next, type: 'client' })}
              className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <Clock size={20} />
                </div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Upcoming Event</h3>
              </div>
              <p className="text-3xl font-black text-slate-900 mb-4">{activities.next.length}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-3">Scheduled Clients</p>
              <div className="space-y-2">
                {activities.next.slice(0, 2).map((item, idx) => (
                  <div key={idx} className="text-[9px] text-slate-600">
                    <span className="font-bold">{item.clientName?.substring(0, 15)}</span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-black text-blue-600 uppercase mt-3 flex items-center gap-1">
                VIEW ALL <ChevronRight size={12} />
              </p>
            </div>

            {/* Completed Client Event */}
            <div 
              onClick={() => setListModal({ show: true, title: "Operation History", data: activities.completed, type: 'client' })}
              className="bg-white p-6 rounded-[2rem] shadow-sm border border-transparent hover:border-slate-300 transition-all hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                  <CheckCircle2 size={20} />
                </div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Completed Event</h3>
              </div>
              <p className="text-3xl font-black text-slate-900 mb-4">{activities.completed.length}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-3">Completed Operations</p>
              <div className="space-y-2">
                {activities.completed.slice(0, 2).map((item, idx) => (
                  <div key={idx} className="text-[9px] text-slate-600">
                    <span className="font-bold">{item.clientName?.substring(0, 15)}</span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-black text-green-600 uppercase mt-3 flex items-center gap-1">
                VIEW ALL <ChevronRight size={12} />
              </p>
            </div>

          </div>

          {(() => {
            const hasUpcoming = activities.next.length > 0;
            const currentEvent = hasUpcoming ? activities.next[activeEventIndex] : null;
            const assignedGuards = hasUpcoming ? allGuards.filter(g => g.assignedSite?._id === currentEvent?._id) : [];
            const assignedCount = assignedGuards.length;
            const requiredCount = hasUpcoming ? (currentEvent.guardCount || currentEvent.noOfGuards || 0) : 0;
            const remainingCount = hasUpcoming ? requiredCount - assignedCount : 0;

            return (
              <section className="mb-12 bg-slate-900 rounded-[2rem] p-5 md:p-10 shadow-2xl text-white relative border border-slate-800">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <div className="bg-red-600 p-2 rounded-lg"><AlertCircle size={20} /></div>
                      <h3 className="text-xl font-black uppercase italic tracking-tighter">Guards: Deployment Status</h3>
                    </div>

                    {hasUpcoming ? (
                      <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/10">
                        <button
                          onClick={prevEvent}
                          disabled={activeEventIndex === 0}
                          className={`p-2 rounded-xl transition-all ${activeEventIndex === 0 ? 'text-slate-700 cursor-not-allowed' : 'text-white hover:bg-white/10'}`}
                        >
                          <ChevronLeft size={24} />
                        </button>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                          {activeEventIndex + 1} / {activities.next.length}
                        </span>
                        <button
                          onClick={nextEvent}
                          disabled={activeEventIndex === activities.next.length - 1}
                          className={`p-2 rounded-xl transition-all ${activeEventIndex === activities.next.length - 1 ? 'text-slate-700 cursor-not-allowed' : 'text-white hover:bg-white/10'}`}
                        >
                          <ChevronRight size={24} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        No upcoming events.
                      </span>
                    )}
                  </div>

                  {hasUpcoming ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
                      <div>
                        <div className="mb-4">
                          <span className="bg-red-600 text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest">
                            Scheduled: {new Date(currentEvent.eventDate).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                        <h2 className="text-5xl font-black uppercase mb-2 leading-none">{currentEvent.clientName}</h2>
                        <p className="text-slate-400 flex items-center gap-2 mb-6 font-bold uppercase text-xs tracking-widest">
                          <MapPin size={14} className="text-red-500" /> {currentEvent.address}
                        </p>

                        <div className="flex gap-4">
                          <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex-1 text-center">
                            <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Target Strength</p>
                            <p className="text-2xl font-black text-red-500">{requiredCount} UNITS</p>
                          </div>
                          <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex-1 text-center">
                            <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Assignment Status</p>
                            <p className="text-xl font-black uppercase italic">
                              {assignedCount > requiredCount ? (
                                <span className="text-red-500 animate-pulse">Over Strength! Remove Units</span>
                              ) : remainingCount <= 0 ? (
                                <span className="text-green-400">Guards Assigned Successfully</span>
                              ) : (
                                <span className="text-orange-400 animate-pulse">{remainingCount} Guards Still Pending</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white/5 rounded-[2rem] p-8 border border-white/10">
                        <p className="text-xs font-black text-slate-400 uppercase mb-4 tracking-widest">Assigned Force ({assignedCount})</p>
                        <div className="space-y-3">
                          {assignedCount > 0 ? (
                            assignedGuards.map((g, idx) => (
                              <div key={idx} className="flex items-center gap-4 bg-slate-800 p-3 rounded-xl border border-white/5 group transition-all">
                                <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center font-black">{g.name.charAt(0)}</div>
                                <div>
                                  <p className="font-black uppercase text-sm">{g.name}</p>
                                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{g.phone}</p>
                                </div>
                                <button
                                  onClick={() => handleRemoveGuard(g._id, currentEvent._id)}
                                  className="ml-auto opacity-0 group-hover:opacity-100 bg-red-500/20 text-red-500 p-2 rounded-lg hover:bg-red-600 hover:text-white transition-all"
                                  title="Remove Guard"
                                >
                                  <X size={16} strokeWidth={3} />
                                </button>
                              </div>
                            ))
                          ) : (
                            <div className="py-8 text-center border-2 border-dashed border-white/10 rounded-2xl">
                              <AlertCircle size={40} className="mx-auto text-red-600 mb-2 opacity-50" />
                              <p className="text-red-600 font-black uppercase text-sm">Action Required</p>
                              <p className="text-[10px] text-slate-500 uppercase font-bold mt-1 italic">Assign guards to update status</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center border-2 border-dashed border-white/10 rounded-2xl">
                      <p className="text-white font-black text-lg">No upcoming events.</p>
                      <p className="text-sm text-slate-200 mt-2">This section will show deployment status once you schedule your next event.</p>
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

          {/* --- MODALS SECTION --- */}
          {listModal.show && (
            <div className="fixed inset-0 z-[8888] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-6">
              {/* Added overflow-hidden to the main container to keep rounded corners clean */}
              <div className="bg-white w-full max-w-xl rounded-t-[2rem] sm:rounded-[2.5rem] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">

                {/* Modal Header - Fixed at top */}
                <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-white">
                  <h2 className="text-2xl font-black uppercase text-slate-800">{listModal.title}</h2>
                  <button
                    onClick={() => setListModal({ ...listModal, show: false })}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X />
                  </button>
                </div>

                {/* --- SCROLLABLE LIST AREA --- */}
                {/* max-h-[60vh] ensures it doesn't push the modal off-screen */}
                {/* overflow-y-auto adds the scrollbar when content is too long */}
                {/* custom-scrollbar class used to match your sidebar style */}
                <div className="p-8 overflow-y-auto space-y-3 max-h-[60vh] custom-scrollbar bg-white">
                  {listModal.data.map((item, i) => (
                    <div key={i} className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center border border-slate-100">
                      <div>
                        <p className="font-black text-slate-800 uppercase text-sm">
                          {item.equipmentType || item.clientName}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400">
                          {item.address || 'No Site Address'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setListModal({ ...listModal, show: false });
                          setDetailModal({ show: true, item, type: listModal.type });
                        }}
                        className="bg-slate-900 text-white text-[10px] px-4 py-2 rounded-xl font-black uppercase whitespace-nowrap"
                      >
                        View Details
                      </button>
                    </div>
                  ))}

                  {/* Empty state handling */}
                  {listModal.data.length === 0 && (
                    <div className="text-center py-10">
                      <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">No Records Found</p>
                    </div>
                  )}
                </div>

                {/* Modal Footer Spacer - Optional, ensures bottom padding feels right */}
                <div className="h-6 bg-white shrink-0"></div>
              </div>
            </div>
          )}
          {detailModal.show && detailModal.item && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
              <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95">

                <div className="bg-slate-900 p-8 text-white relative">
                  <button onClick={() => setDetailModal({ show: false, item: null })} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full transition-colors"><X size={20} /></button>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-red-600 p-2 rounded-lg"><ShieldCheck size={20} /></div>
                    <span className="text-[10px] font-black uppercase text-red-400 tracking-widest">
                      {detailModal.type === 'equip' ? 'Asset Intelligence' : 'Tactical Deployment'}
                    </span>
                  </div>
                  <h2 className="text-3xl font-black uppercase leading-tight tracking-tight">
                    {detailModal.item.equipmentType || detailModal.item.clientName || "Unknown Asset"}
                  </h2>
                </div>

                <div className="p-8 space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-tighter">
                        {detailModal.type === 'equip' ? 'Category/Capacity' : 'Deployment Date'}
                      </p>
                      <div className="flex items-center gap-2 font-black text-slate-800">
                        {detailModal.type === 'equip' ? <Layers size={14} className="text-orange-600" /> : <Calendar size={14} className="text-red-600" />}
                        {detailModal.type === 'equip'
                          ? (detailModal.item.capacity || 'N/A')
                          : (detailModal.item.eventDate ? new Date(detailModal.item.eventDate).toLocaleDateString('en-GB') : 'N/A')}
                      </div>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-tighter">
                        {detailModal.type === 'equip' ? 'Quantity Needed' : 'Guard Force'}
                      </p>
                      <div className="flex items-center gap-2 font-black text-slate-800 uppercase">
                        <Hash size={14} className="text-blue-600" />
                        {detailModal.item.equipmentNeeded || detailModal.item.guardCount || detailModal.item.noOfGuards || '0'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="p-2 bg-white text-red-600 rounded-xl shadow-sm"><MapPin size={20} /></div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Site Address / Location</p>
                      <p className="font-bold text-slate-700 leading-tight text-sm">{detailModal.item.address || 'Location Not Defined'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="p-2 bg-white text-blue-600 rounded-xl shadow-sm"><Phone size={20} /></div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Client Contact Details</p>
                      <a href={`tel:${detailModal.item.clientPhone || detailModal.item.phone}`} className="font-black text-slate-900 block hover:text-blue-600 text-lg transition-colors">
                        {detailModal.item.clientPhone || detailModal.item.phone || 'No Number'}
                      </a>
                    </div>
                  </div>

                  {detailModal.type === 'equip' && (
                    <div className="p-5 bg-orange-50/50 rounded-3xl border border-orange-100">
                      <p className="text-[10px] font-bold text-orange-600 uppercase mb-3 italic tracking-widest">Maintenance Intelligence</p>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs font-bold uppercase">
                          <span className="text-slate-400">Current Status:</span>
                          <span className={`px-2 py-0.5 rounded-lg border italic ${detailModal.item.status === 'Functional' ? 'text-green-600 bg-white border-green-100' : 'text-red-600 bg-white border-red-100'}`}>
                            {detailModal.item.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-xs font-bold uppercase">
                          <span className="text-red-400">Expiry Date:</span>
                          <span className="text-red-600">
                            {detailModal.item.expiryDate ? new Date(detailModal.item.expiryDate).toLocaleDateString('en-GB') : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Attendance History Modal */}
          {attModal.show && (
            <div className="fixed inset-0 z-[8888] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-6">
              <div className="bg-white w-full max-w-xl rounded-t-[2rem] sm:rounded-[2.5rem] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
                
                {/* Modal Header */}
                <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-white">
                  <h2 className="text-2xl font-black uppercase text-slate-800">Today's Attendance</h2>
                  <button
                    onClick={() => setAttModal({ show: false, data: [] })}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X />
                  </button>
                </div>

                {/* Attendance List */}
                <div className="p-8 overflow-y-auto space-y-3 max-h-[60vh] custom-scrollbar bg-white">
                  {attModal.data?.length > 0 ? (
                    <div className="space-y-3">
                      {attModal.data.map((record, i) => (
                        <div key={i} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-black text-slate-800 uppercase text-sm">
                                {record.memberId?.name || record.guardId?.name || record.teamId?.name || 'Unknown'}
                              </p>
                              <p className="text-[10px] font-bold text-slate-400 mt-1">
                                Type: <span className="font-black">
                                  {record.memberModel || (record.guardId ? 'Guard' : 'Team')}
                                </span>
                              </p>
                              <p className="text-[10px] font-bold text-slate-400 mt-1">
                                Status: <span className={`${record.status === 'Present' ? 'text-green-600' : 'text-red-600'} font-black`}>
                                  {record.status || 'N/A'}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10">
                      <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">No Attendance Records Found</p>
                    </div>
                  )}
                </div>

                <div className="h-6 bg-white shrink-0"></div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;