import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { Search, Save, Phone, Clock, Eye, EyeOff, Calendar, Layout, RefreshCw, Menu, X } from 'lucide-react';

const AttendanceManagement = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [members, setMembers] = useState([]);
  // derive guard list for OT dropdown
  const guards = members.filter(m => m.memberModel === 'Guard');
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceData, setAttendanceData] = useState({});

  // --- UPDATED STATES ---
  const [memberHistory, setMemberHistory] = useState([]);
  const [selectedMemberForHistory, setSelectedMemberForHistory] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // Added state for month

  // OT states
  const [showOtView, setShowOtView] = useState(false);
  const [otForm, setOtForm] = useState({ guardId: '', date: new Date().toISOString().split('T')[0], otHours: '' });
  const [otHistory, setOtHistory] = useState([]);
  const [settings, setSettings] = useState({});

  const otSectionRef = useRef(null);

  useEffect(() => { 
    fetchAllMembers(); 
    fetchSettings();
  }, []);

  useEffect(() => {
    if (showHistory) {
      // Only fetch if we don't already have history
      if (history.length === 0) {
        const fetchHistoryData = async () => {
          try {
            const res = await axios.get(`http://localhost:5000/api/attendance/history?date=${date}`);
            const validHistory = res.data.filter(record => record.memberId !== null);
            setHistory(validHistory);
          } catch (err) {
            console.error("Error fetching daily history:", err);
          }
        };
        fetchHistoryData();
      }
    }
  }, [showHistory, date]);

  useEffect(() => {
    if (showOtView && otSectionRef.current) {
      otSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [showOtView]);

  const fetchAllMembers = async () => {
    const res = await axios.get('http://localhost:5000/api/attendance/all-members');
    setMembers(res.data);
    const initialStatus = {};
    res.data.forEach(g => { initialStatus[g._id] = 'Present'; });
    setAttendanceData(initialStatus);
  };

  const fetchSettings = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/settings');
      setSettings(res.data);
    } catch (err) {
      console.error('Error fetching settings:', err);
      setSettings({});
    }
  };

  // 1. IMPROVED: Fetch Daily History (Clears old data first)
  const fetchHistory = async () => {
    try {
      // Clear current history to prevent "flicker" of old data
      setHistory([]);

      const res = await axios.get(`http://localhost:5000/api/attendance/history?date=${date}`);

      // Filter out any records that might have lost their guard reference
      const validHistory = res.data.filter(record => record.memberId !== null);
      setHistory(validHistory);
      
      // Toggle the visibility
      setShowHistory(true);
    } catch (err) {
      console.error("Error fetching daily history:", err);
    }
  };

  const closeHistory = () => {
    setShowHistory(false);
  };

  // 2. IMPROVED: Fetch Month History (Clears old state and handles dates)
  const fetchMonthHistory = async () => {
    if (!selectedMemberForHistory || !selectedMonth) {
      alert("Please select both a member and a month");
      return;
    }

    // Reset the member history state before fetching new data
    setMemberHistory([]);

    const startDate = `${selectedMonth}-01`;
    const endDate = `${selectedMonth}-31`;

    try {
      const selected = members.find(m => m._id === selectedMemberForHistory) || {};
      const res = await axios.get(`http://localhost:5000/api/attendance/history/${selectedMemberForHistory}`, {
        params: { startDate, endDate, memberModel: selected.memberModel }
      });

      // Sort history by date so newest is at the top
      const sortedData = res.data.sort((a, b) => new Date(b.date) - new Date(a.date));
      setMemberHistory(sortedData);
    } catch (err) {
      console.error("Error fetching month history:", err);
    }
  };

  const submitAttendance = async () => {
    const records = Object.keys(attendanceData).map(memberId => {
      const member = members.find(m => m._id === memberId) || {};
      return {
        memberId,
        memberModel: member.memberModel || 'Guard',
        date,
        status: attendanceData[memberId]
      };
    });

    try {
      await axios.post('http://localhost:5000/api/attendance/bulk', { attendanceRecords: records });
      alert("Attendance Saved!");
      if (showHistory) fetchHistory();
    } catch (err) { console.error(err); }
  };

  const handleOtSubmit = async () => {
    try {
      await axios.post('http://localhost:5000/api/attendance/mark-ot', otForm);
      alert("Overtime Marked!");
      setOtForm({ guardId: '', date: new Date().toISOString().split('T')[0], otHours: '' });
      fetchOtHistory();
    } catch (err) { console.error(err); alert("Error marking OT"); }
  };

  const fetchOtHistory = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/attendance/ot-history');
      setOtHistory(res.data);
    } catch (err) {
      console.error("Error fetching OT history:", err);
    }
  };

  const filteredMembers = members.filter(g =>
    g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    attendanceData[g._id]?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    /* 1. Page Wrapper: Lock height and prevent double scrollbars */
    <div className="flex h-screen bg-[#f8fafc] font-sans overflow-hidden">

      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-4 right-4 p-2 text-slate-500">
          <X size={24} />
        </button>
        <Sidebar />
      </aside>

      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-[140] lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* 2. Main Content Area */}
      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

        {/* ✅ FIXED HEADER WRAPPER - Stays at the top */}
        <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                <Menu size={20} />
              </button>
              <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                Attendance <span className="text-red-600">managment</span>
              </h1>
            </div>

            {/* View Toggle Button */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full md:w-auto flex items-center justify-center gap-3 bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-red-600 transition-all active:scale-95"
            >
              {showHistory ? <Layout size={18} /> : <RefreshCw size={18} />}
              {showHistory ? 'Switch to Daily Roll-Call' : 'View Intelligence History'}
            </button>

            {/* OT Button */}
            <button
              onClick={() => {
                setShowOtView(!showOtView);
                if (!showOtView) fetchOtHistory();
              }}
              className="w-full md:w-auto flex items-center justify-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-blue-700 transition-all active:scale-95"
            >
              <Clock size={18} />
              {showOtView ? 'Hide Overtime' : 'Manage Overtime'}
            </button>
          </div>

          {/* Designer Welcome/Status Header */}
          <header className="relative mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
            <div className="relative z-10 flex justify-between items-end">
              <div>
                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase italic">Operational Status: Active</p>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                  {showHistory ? 'Deployment' : 'Daily'} <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">{showHistory ? 'History Audit' : 'Roll-Call Log'}</span>
                </h2>
              </div>
              <div className="hidden sm:block">
                <Calendar className="text-slate-100 absolute -right-4 -top-4" size={120} />
              </div>
            </div>
          </header>
        </div>

        {/* ✅ SCROLLABLE BODY AREA - This part scrolls */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">
          {/* --- SEARCH & DATE PICKER --- */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border mb-8 flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <Search className="text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Search Name or Status..."
                className="w-full font-bold outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label htmlFor="attendance-date" className="text-sm font-black uppercase tracking-widest">Date:</label>
              <input
                id="attendance-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-slate-50 p-2 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all"
              />
            </div>
          </div>

          {/* --- MARKING TABLE --- */}
          <div className="bg-white rounded-[2rem] shadow-xl overflow-hidden border">
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[500px]">
                <thead className="bg-slate-900 text-white text-[10px] uppercase tracking-widest">
                  <tr>
                    <th className="p-6">Guard Name</th>
                    <th className="p-6 text-center">Deployment Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map(g => (
                    <tr key={g._id} className="border-b">
                      <td className="p-6 font-black uppercase text-sm">{g.name}</td>
                      <td className="p-6 text-center">
                        <button
                          onClick={() => setAttendanceData({ ...attendanceData, [g._id]: attendanceData[g._id] === 'Present' ? 'Absent' : 'Present' })}
                          className={`px-8 py-2 rounded-full font-black text-[10px] uppercase transition-all ${attendanceData[g._id] === 'Present' ? 'bg-green-100 text-green-600 border border-green-200' : 'bg-red-100 text-red-600 border border-red-200'}`}
                        >
                          {attendanceData[g._id]}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-6 bg-slate-50 flex justify-between items-center">
              <button onClick={() => showHistory ? closeHistory() : fetchHistory()} className="flex items-center gap-2 text-slate-500 font-black uppercase text-xs hover:text-red-600">
                {showHistory ? <><EyeOff size={18} /> Hide History</> : <><Eye size={18} /> View History Log</>}
              </button>
              <button onClick={submitAttendance} className="bg-red-600 text-white px-10 py-4 rounded-2xl font-black uppercase flex items-center gap-2 hover:bg-red-700">
                <Save size={20} /> Submit Records
              </button>
            </div>
          </div>

          {/* --- EXISTING HISTORY LOG --- */}
          {showHistory && (
            <div className="mt-10 animate-in fade-in slide-in-from-bottom-2">
              <h2 className="text-xl font-black text-slate-800 uppercase mb-4 flex items-center gap-2">
                <Clock className="text-red-600" /> Deployment History: {date}
              </h2>
              <div className="bg-white rounded-3xl shadow-sm border overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b text-[10px] font-black uppercase">
                    <tr>
                      <th className="p-5">Name</th>
                      <th className="p-5">Contact</th>
                      <th className="p-5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map(h => (
                      <tr key={h._id} className="border-b">
                        {/* Use Optional Chaining (?.) to prevent crashes if guardId is null */}
                        <td className="p-5 font-black uppercase text-sm">
                          {h.memberId?.name || <span className="text-red-400">Deleted Record</span>}
                        </td>
                        <td className="p-5">
                          {h.memberId?.phone ? (
                            <a href={`tel:${h.memberId.phone}`} className="flex items-center gap-2 text-blue-600 font-bold hover:underline">
                              <Phone size={14} /> {h.memberId.phone}
                            </a>
                          ) : "N/A"}
                        </td>
                        <td className="p-5">
                          <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase ${h.status === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {h.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* --- ADVANCED UI: DATE FILTERED HISTORY SECTION --- */}
          <div className="mt-12 mb-10 overflow-hidden rounded-[2.5rem] border border-slate-200 bg-white shadow-2xl">
            <div className="bg-slate-900 p-8 text-white">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                  <h3 className="flex items-center gap-3 text-2xl font-black uppercase italic tracking-tight">
                    <Layout className="text-red-500" size={28} /> Deployment Analytics
                  </h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Member Attendance History</p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-800 p-2 rounded-2xl border border-slate-700 shadow-inner">
                  <select
                    className="bg-transparent text-sm font-bold border-none outline-none px-4py-3 text-white cursor-pointer w-full"
                    value={selectedMemberForHistory}
                    onChange={(e) => setSelectedMemberForHistory(e.target.value)}
                  >
                    <option className="text-black" value="">Select Member</option>
                    {members.map(g => <option key={g._id} className="text-black" value={g._id}>{g.name}</option>)}
                  </select>
                  <div className="h-6 w-[1px] bg-slate-700 hidden sm:block"></div>
                  <input
                    type="month"
                    value={selectedMonth}
                    className="bg-transparent text-sm font-bold border-none outline-none px-4 py-2 text-white cursor-pointer"
                    onChange={(e) => setSelectedMonth(e.target.value)}
                  />
                  <button
                    onClick={fetchMonthHistory}
                    className="bg-red-600 hover:bg-red-700 text-white py-3 px-6  rounded-xl font-black uppercase text-[10px] transition-all flex items-center gap-2 active:scale-95"
                  >
                    <RefreshCw size={14} /> Get History
                  </button>
                </div>
              </div>

              {memberHistory.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-8">
                  <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
                    <p className="text-[10px] uppercase font-black text-slate-500">Total Records</p>
                    <p className="text-2xl font-black">{memberHistory.length}</p>
                  </div>
                  <div className="bg-green-500/10 p-4 rounded-2xl border border-green-500/20">
                    <p className="text-[10px] uppercase font-black text-green-500">Present</p>
                    <p className="text-2xl font-black text-green-400">{memberHistory.filter(h => h.status === 'Present').length}</p>
                  </div>
                  <div className="bg-red-500/10 p-4 rounded-2xl border border-red-500/20">
                    <p className="text-[10px] uppercase font-black text-red-500">Absent</p>
                    <p className="text-2xl font-black text-red-400">{memberHistory.filter(h => h.status === 'Absent').length}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="rounded-2xl border border-slate-100 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400">
                    <tr>
                      <th className="px-8 py-5 border-b">Log Date</th>
                      <th className="px-8 py-5 border-b text-right">Status Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {memberHistory.map(h => (
                      <tr key={h._id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-8 py-5 font-bold text-slate-700 flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-slate-300 group-hover:bg-red-500 transition-all"></div>
                          {h.date}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${h.status === 'Present' ? 'bg-green-100 text-green-700' :
                            h.status === 'Overtime' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                            }`}>
                            {h.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {memberHistory.length === 0 && (
                  <div className="p-16 text-center">
                    <Calendar className="mx-auto text-slate-200 mb-4" size={48} />
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Select member and month, then click "Get History"</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* OT View */}
        {showOtView && (
          <div ref={otSectionRef} className="mt-8">
            <div className="max-h-[70vh] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-400 scrollbar-track-slate-100 pr-2">
              <div className="space-y-8">
                {/* OT Form */}
                <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                  <h2 className="text-2xl font-black text-slate-800 uppercase italic mb-6">Mark Overtime</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Guard</label>
                      <select value={otForm.guardId} onChange={e => setOtForm({...otForm, guardId: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all">
                        <option value="">Choose Guard</option>
                        {guards.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</label>
                      <input type="date" value={otForm.date} onChange={e => setOtForm({...otForm, date: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Overtime Hours</label>
                      <input type="number" value={otForm.otHours} onChange={e => setOtForm({...otForm, otHours: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                    </div>
                  </div>
                  <div className="mt-6 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Calculated Amount</p>
                    <p className="text-3xl font-black text-slate-800">₹{((otForm.otHours || 0) * (settings.overtimeRate || 0)).toLocaleString()}</p>
                  </div>
                  <button onClick={handleOtSubmit} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-blue-700 transition-all mt-6">
                    Mark Overtime
                  </button>
                </div>

                {/* OT History */}
                <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
                  <div className="p-6 md:p-8 border-b border-slate-50 bg-slate-50/50">
                    <h2 className="text-xl font-black text-slate-800 uppercase italic">Overtime History</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[800px]">
                      <thead className="bg-white text-[10px] font-black text-slate-400 uppercase border-b">
                        <tr>
                          <th className="p-6">Name</th>
                          <th className="p-6">Date</th>
                          <th className="p-6">OT Hours</th>
                          <th className="p-6">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {otHistory.map(record => (
                          <tr key={`${record.guardId._id}-${record.date}`} className="hover:bg-slate-50/50">
                            <td className="p-6 font-black text-slate-800 text-xs uppercase">{record.guardId?.name || 'Unknown'}</td>
                            <td className="p-6 text-xs font-bold text-slate-500">{record.date}</td>
                            <td className="p-6 text-xs font-bold text-slate-500">{record.otHours}</td>
                            <td className="p-6 font-black text-green-600 italic">₹{((record.otHours || 0) * (settings.overtimeRate || 0)).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {otHistory.length === 0 && (
                      <div className="p-16 text-center">
                        <Clock className="mx-auto text-slate-200 mb-4" size={48} />
                        <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">No Overtime Records Found</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
export default AttendanceManagement;