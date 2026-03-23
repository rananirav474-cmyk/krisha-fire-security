import React, { useState, useEffect, useCallback } from 'react'; // Added useCallback
import axios from 'axios';
import Sidebar from '../components/Sidebar';
// Removed unused icons: X, CheckCircle2, Calculator to fix warnings
import {
    ShieldCheck, ArrowUpRight,
    History, Calendar, ChevronRight, Menu, X, IndianRupee, CreditCard, Search, Users
} from 'lucide-react';

const Finance = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [view, setView] = useState('payroll');
    const [members, setMembers] = useState([]);
    const [selectedMember, setSelectedMember] = useState(null);
    const [isPayrollModal, setIsPayrollModal] = useState(false);
    const [salaryHistory, setSalaryHistory] = useState([]);
    const [selectedMonth, setSelectedMonth] = useState(null);
    const [offRollHistory, setOffRollHistory] = useState([]);
    const [offRollForm, setOffRollForm] = useState({ name: '', phone: '', email: '', totalHours: '', date: '' });
    const [otHistory, setOtHistory] = useState([]);
    const [selectedMonthForOt, setSelectedMonthForOt] = useState(null);
    const [settings, setSettings] = useState({});

    const [searchTerm, setSearchTerm] = useState(''); const currentMonthLabel = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

    // FIX: useCallback prevents the 'missing dependency' warning and infinite loops
    const fetchData = useCallback(async () => {
        try {
            if (view === 'payroll') {
                const res = await axios.get(`http://localhost:5000/api/finance/payroll-data`);
                setMembers(res.data);
            } else if (view === 'history') {
                const res = await axios.get(`http://localhost:5000/api/finance/salary-history`);
                setSalaryHistory(res.data);
            } else if (view === 'off-roll') {
                const res = await axios.get(`http://localhost:5000/api/finance/off-roll-history`);
                setOffRollHistory(res.data);
            } else if (view === 'overtime') {
                const res = await axios.get(`http://localhost:5000/api/attendance/ot-history`);
                setOtHistory(res.data);
            }
        } catch (err) {
            console.error("Axios Error in Finance:", err);
        }
    }, [view]);

    useEffect(() => {
        fetchData();
    }, [fetchData]); // Now fetchData is a safe dependency

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/settings');
                setSettings(res.data);
            } catch (err) {
                console.error('Error fetching settings:', err);
                setSettings({});
            }
        };
        fetchSettings();
    }, []);

    // Logic for History Filtering
    const groupedHistory = salaryHistory
        .filter(item => {
            const search = searchTerm.toLowerCase();
            return (
                item.month.toLowerCase().includes(search) ||
                item.memberName?.toLowerCase().includes(search)
            );
        })
        .reduce((acc, curr) => {
            if (!acc[curr.month]) acc[curr.month] = { records: [], totalMonthSalary: 0 };
            acc[curr.month].records.push(curr);
            acc[curr.month].totalMonthSalary += curr.totalAmount;
            return acc;
        }, {});

    const handleSendSalary = async () => {
        try {
            const genRes = await axios.post('http://localhost:5000/api/finance/generate-salary-invoice', {
                memberId: selectedMember._id,
                memberModel: selectedMember.memberModel
            });
            await axios.post(`http://localhost:5000/api/finance/send-salary-invoice/${genRes.data._id}`);
            alert(`Salary Processed Successfully!`);
            setIsPayrollModal(false);
            fetchData();
        } catch (err) { alert("Error processing salary"); }
    };

    const handleCreateOffRoll = async () => {
        try {
            const createRes = await axios.post('http://localhost:5000/api/finance/create-off-roll-salary', offRollForm);
            await axios.post(`http://localhost:5000/api/finance/send-off-roll-invoice/${createRes.data._id}`);
            alert('Off-Roll Payment Processed Successfully! Invoice sent to email.');
            setOffRollForm({ name: '', phone: '', email: '', totalHours: '', date: '' });
            fetchData();
        } catch (err) { alert("Error processing payment"); }
    };

    return (
        /* 1. Page Wrapper: Lock height */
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

                {/* ✅ FIXED HEADER WRAPPER */}
                <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                                <Menu size={20} />
                            </button>
                            <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                                salary <span className="text-red-600">management</span>
                            </h1>
                        </div>

                        {/* View Toggle */}
                        <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-100 w-full md:w-auto">
                            <button
                                onClick={() => setView('payroll')}
                                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'payroll' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                <div className="flex items-center gap-2">
                                    <CreditCard size={14} /> Disburse
                                </div>
                            </button>
                            <button
                                onClick={() => setView('history')}
                                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'history' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                <div className="flex items-center gap-2">
                                    <History size={14} /> Records
                                </div>
                            </button>
                            <button
                                onClick={() => setView('off-roll')}
                                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'off-roll' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                <div className="flex items-center gap-2">
                                    <Users size={14} /> Off-Roll
                                </div>
                            </button>
                            <button
                                onClick={() => setView('overtime')}
                                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'overtime' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                <div className="flex items-center gap-2">
                                    <Calendar size={14} /> Overtime
                                </div>
                            </button>
                        </div>
                    </div>


                    {/* Designer Status Card */}
                    <header className="relative mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10 flex justify-between items-end">
                            <div>
                                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase italic">Financial</p>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                    {view === 'payroll' ? 'Salary' : 'Audit'} <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">{view === 'payroll' ? 'Disbursement' : 'Ledger History'}</span>
                                </h2>
                            </div>
                            <div className="hidden sm:block">
                                <IndianRupee className="text-slate-100 absolute -right-4 -top-4" size={120} />
                            </div>

                            {/* Simple Search Bar */}
                            <div className="flex items-center bg-slate-50 border border-slate-100 px-4 py-2 rounded-2xl group focus-within:bg-white focus-within:shadow-md transition-all w-64">
                                <Search size={14} className="text-slate-400 group-focus-within:text-red-600" />
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="bg-transparent outline-none ml-3 text-[11px] font-bold uppercase text-slate-700 w-full placeholder:text-slate-300"
                                />
                                {searchTerm && (
                                    <button onClick={() => setSearchTerm('')} className="text-slate-300 hover:text-red-600">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </header>
                </div>


                {/* ✅ SCROLLABLE BODY AREA */}
                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">

                    {view === 'payroll' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {members
                                .filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()))
                                .map(m => (
                                    <div key={m._id} className="bg-white border border-slate-100 rounded-[2.5rem] p-6 md:p-8 shadow-sm hover:shadow-2xl transition-all group">
                                        <div className="flex justify-between items-start mb-6">
                                            <span className="bg-slate-900 text-white text-[9px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest">{m.employmentType || m.employmentStatus}</span>
                                            <ShieldCheck className="text-slate-200" />
                                        </div>
                                        <h3 className="text-2xl font-black uppercase text-slate-800">{m.name}</h3>
                                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest italic">{m.email}</p>

                                        <div className="mt-8 bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center">
                                            <p className="text-[10px] uppercase font-black text-red-600 mb-1 tracking-widest">Active Payroll Month</p>
                                            <p className="text-2xl font-black text-slate-900 uppercase italic">{currentMonthLabel.split(' ')[0]} <span className="text-slate-300">{currentMonthLabel.split(' ')[1]}</span></p>
                                        </div>

                                        <button onClick={() => { setSelectedMember(m); setIsPayrollModal(true); }} className="w-full mt-6 bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-2 hover:bg-red-600 transition-colors">
                                            Process Payout <ArrowUpRight size={16} />
                                        </button>
                                    </div>
                                ))}
                        </div>
                    )}

                    {view === 'history' && !selectedMonth && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {Object.keys(groupedHistory).map(month => (
                                <button key={month} onClick={() => setSelectedMonth(month)} className="bg-white border-2 border-slate-100 p-8 rounded-[2.5rem] shadow-sm hover:border-slate-900 transition-all text-center relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity"><Calendar size={60} /></div>
                                    <p className="text-[10px] font-black text-red-600 uppercase mb-2 tracking-[0.2em]">Fiscal Month</p>
                                    <h2 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">{month}</h2>
                                    <div className="mt-4 pt-4 border-t border-slate-50">
                                        <p className="text-[10px] font-black text-slate-400 uppercase italic">Total Outflow</p>
                                        <p className="text-lg font-black text-green-600">₹{groupedHistory[month].totalMonthSalary.toLocaleString()}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}

                    {view === 'history' && selectedMonth && (
                        <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
                            <div className="p-6 md:p-8 border-b border-slate-50 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <button onClick={() => setSelectedMonth(null)} className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-400 hover:text-slate-900 transition-colors">
                                    <ChevronRight size={16} className="rotate-180" /> Back to Months
                                </button>
                                <div className="text-right">
                                    <h2 className="text-xl font-black text-slate-800 uppercase italic">{selectedMonth} Statement</h2>
                                    <p className="text-[10px] font-black text-green-600 uppercase">Grand Total: ₹{groupedHistory[selectedMonth]?.totalMonthSalary.toLocaleString() || 0}</p>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left min-w-[800px]">
                                    <thead className="bg-white text-[10px] font-black text-slate-400 uppercase border-b">
                                        <tr>
                                            <th className="p-6">Member Identity</th>
                                            <th className="p-6">Base Pay</th>
                                            <th className="p-6">OT Hours</th>
                                            <th className="p-6">Final Amount</th>
                                            <th className="p-6">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {/* Added filtered records here */}
                                        {groupedHistory[selectedMonth]?.records.map(row => (
                                            <tr key={row._id} className="hover:bg-slate-50/50">
                                                <td className="p-6 font-black text-slate-800 text-xs uppercase">{row.memberName} ({row.memberModel})</td>
                                                <td className="p-6 text-xs font-bold text-slate-500">₹{row.baseSalary}</td>
                                                <td className="p-6 text-xs font-bold text-slate-500">{row.otHours}</td>
                                                <td className="p-6 font-black text-green-600 italic">₹{row.totalAmount.toLocaleString()}</td>
                                                <td className="p-6"><span className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase">Paid</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {view === 'off-roll' && (
                        <div className="space-y-8">
                            {/* Off-Roll Form */}
                            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                                <h2 className="text-2xl font-black text-slate-800 uppercase italic mb-6">Direct Pay Form</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Name</label>
                                        <input type="text" value={offRollForm.name} onChange={e => setOffRollForm({...offRollForm, name: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone</label>
                                        <input type="text" value={offRollForm.phone} onChange={e => setOffRollForm({...offRollForm, phone: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email</label>
                                        <input type="email" value={offRollForm.email} onChange={e => setOffRollForm({...offRollForm, email: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Hours Worked</label>
                                        <input type="number" value={offRollForm.totalHours} onChange={e => setOffRollForm({...offRollForm, totalHours: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</label>
                                        <input type="date" value={offRollForm.date} onChange={e => setOffRollForm({...offRollForm, date: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all" />
                                    </div>
                                </div>
                                <div className="mt-6 text-center">
                                    <p className="text-slate-500 font-black text-[10px] uppercase mb-2">Calculated Amount</p>
                                    <p className="text-3xl font-black text-slate-800">₹{(offRollForm.totalHours * 200).toLocaleString()}</p>
                                </div>
                                <button onClick={handleCreateOffRoll} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-blue-700 transition-all mt-6">
                                    Process Payment
                                </button>
                            </div>

                            {/* Off-Roll History */}
                            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
                                <div className="p-6 md:p-8 border-b border-slate-50 bg-slate-50/50">
                                    <h2 className="text-xl font-black text-slate-800 uppercase italic">Off-Roll Payment History</h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-white text-[10px] font-black text-slate-400 uppercase border-b">
                                            <tr>
                                                <th className="p-6">Name</th>
                                                <th className="p-6">Phone</th>
                                                <th className="p-6">Email</th>
                                                <th className="p-6">Hours</th>
                                                <th className="p-6">Amount</th>
                                                <th className="p-6">Date</th>
                                                <th className="p-6">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {offRollHistory.map(row => (
                                                <tr key={row._id} className="hover:bg-slate-50/50">
                                                    <td className="p-6 font-black text-slate-800 text-xs uppercase">{row.name}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">{row.phone}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">{row.email}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">{row.totalHours}</td>
                                                    <td className="p-6 font-black text-green-600 italic">₹{row.amount.toLocaleString()}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">{new Date(row.date).toLocaleDateString()}</td>
                                                    <td className="p-6"><span className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase">Paid</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {isPayrollModal && (
                        <div className="fixed inset-0 bg-slate-900/60 z-[60] backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white rounded-[2.5rem] md:rounded-[3rem] p-8 md:p-12 w-full max-w-lg shadow-2xl border border-slate-100">
                                <div className="text-center mb-8">
                                    <h2 className="text-3xl font-black uppercase italic text-slate-800">Final Payout</h2>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{selectedMember?.name} ({selectedMember?.memberModel}) • {currentMonthLabel}</p>
                                </div>
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4 text-center">
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base Salary</p>
                                            <p className="text-xl font-black text-slate-800">₹{selectedMember?.baseSalary?.toLocaleString()}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Absent Days</p>
                                            <p className="text-xl font-black text-red-600">{selectedMember?.absentDays}</p>
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Deduction (Absent)</p>
                                        <p className="text-lg font-black text-red-600">-₹{((selectedMember?.absentDays || 0) * ((selectedMember?.baseSalary || 0) / 30)).toFixed(2)}</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Overtime Hours</p>
                                        <p className="text-lg font-black text-green-600">{selectedMember?.otHours || 0}</p>
                                    </div>
                                    <div className="bg-slate-900 p-8 rounded-[2rem] text-center">
                                        <p className="text-slate-500 font-black text-[10px] uppercase mb-1">Total Authorized Amount</p>
                                        <p className="text-5xl font-black text-white italic">₹{(
                                            (selectedMember?.baseSalary || 0) - 
                                            ((selectedMember?.absentDays || 0) * ((selectedMember?.baseSalary || 0) / 30)) + 
                                            (selectedMember?.role === 'Guard' ? (selectedMember?.otHours || 0) * (settings.overtimeRate || 0) : 0)
                                        ).toFixed(2)}</p>
                                    </div>
                                    <button onClick={handleSendSalary} className="w-full bg-red-600 text-white py-6 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-red-700 transition-all">
                                        Confirm & Pay Now
                                    </button>
                                    <button onClick={() => setIsPayrollModal(false)} className="w-full text-slate-400 font-black uppercase text-[10px]">Cancel Transaction</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {view === 'overtime' && (
                        <div className="space-y-8">
                            {/* Month Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                {[...new Set(otHistory.map(r => r.month))].sort().reverse().map(month => {
                                    const monthRecords = otHistory.filter(r => r.month === month);
                                    const totalHours = monthRecords.reduce((sum, r) => sum + (r.otHours || 0), 0);
                                    const totalAmount = totalHours * 200;
                                    const uniqueGuards = [...new Set(monthRecords.map(r => r.guardId._id))].length;
                                    
                                    return (
                                        <button
                                            key={month}
                                            onClick={() => setSelectedMonthForOt(selectedMonthForOt === month ? null : month)}
                                            className={`bg-white border-2 p-6 rounded-[2.5rem] shadow-sm hover:shadow-lg transition-all text-left ${selectedMonthForOt === month ? 'border-orange-400 bg-orange-50' : 'border-slate-100 hover:border-orange-300'}`}
                                        >
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <p className="text-[10px] font-black text-orange-600 uppercase mb-1 tracking-[0.2em]">Month</p>
                                                    <h3 className="text-xl font-black text-slate-900 uppercase italic">{month}</h3>
                                                </div>
                                                <span className="bg-orange-100 text-orange-700 font-black text-[10px] px-3 py-1 rounded-lg">{uniqueGuards}G</span>
                                            </div>
                                            <div className="pt-4 border-t border-slate-100">
                                                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Total OT</p>
                                                <p className="text-3xl font-black text-orange-600">{totalHours}h</p>
                                                <p className="text-sm font-black text-green-600 mt-1">₹{totalAmount.toLocaleString()}</p>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Guards in Selected Month */}
                            {selectedMonthForOt && (
                                <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                                    <div className="mb-6 pb-6 border-b border-slate-100">
                                        <button onClick={() => setSelectedMonthForOt(null)} className="text-[10px] font-black text-slate-400 uppercase mb-4 hover:text-slate-900">← Back to Months</button>
                                        <h2 className="text-3xl font-black text-slate-900 uppercase italic">{selectedMonthForOt} | Overtime Records</h2>
                                    </div>

                                    {/* Guards in this month */}
                                    <div className="space-y-6">
                                        {[...new Set(otHistory.filter(r => r.month === selectedMonthForOt).map(r => r.guardId._id))].map(guardId => {
                                            const guardMonthRecords = otHistory.filter(r => r.month === selectedMonthForOt && r.guardId._id === guardId);
                                            const guard = guardMonthRecords[0]?.guardId;
                                            const guardMonthHours = guardMonthRecords.reduce((sum, r) => sum + (r.otHours || 0), 0);
                                            const guardMonthAmount = guardMonthHours * 200;
                                            
                                            return (
                                                <div key={guardId} className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                                    {/* Guard Header */}
                                                    <div className="flex justify-between items-start mb-4">
                                                        <div>
                                                            <h3 className="text-lg font-black text-slate-900 uppercase">{guard?.name}</h3>
                                                            <p className="text-[10px] text-slate-400 italic">{guard?.phone} • {guard?.email}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-[10px] font-black text-slate-400 uppercase">Hours</p>
                                                            <p className="text-2xl font-black text-orange-600">{guardMonthHours}h</p>
                                                        </div>
                                                    </div>
                                                    
                                                    {/* Total for guard in month */}
                                                    <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-200">
                                                        <p className="text-[10px] font-black text-slate-400 uppercase">Total Earnings</p>
                                                        <p className="text-lg font-black text-green-600">₹{guardMonthAmount.toLocaleString()}</p>
                                                    </div>

                                                    {/* Daily Records for this guard in this month */}
                                                    <div className="space-y-2">
                                                        <p className="text-[10px] font-black text-slate-400 uppercase mb-3">Daily Breakdown</p>
                                                        {guardMonthRecords.sort((a, b) => new Date(b.date) - new Date(a.date)).map((record, idx) => (
                                                            <div key={idx} className="flex justify-between items-center text-[10px] bg-white p-3 rounded-lg">
                                                                <span className="font-bold text-slate-600">{record.date}</span>
                                                                <div className="flex items-center gap-4">
                                                                    <span className="text-orange-600 font-black">{record.otHours}h</span>
                                                                    <span className="text-slate-500 font-bold">₹{((record.otHours || 0) * (settings.overtimeRate || 0)).toLocaleString()}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Month Summary */}
                                    {(() => {
                                        const monthRecords = otHistory.filter(r => r.month === selectedMonthForOt);
                                        const monthTotal = monthRecords.reduce((sum, r) => sum + (r.otHours || 0), 0);
                                        const monthAmount = monthTotal * 200;
                                        return (
                                            <div className="mt-8 bg-orange-50 border-2 border-orange-200 p-6 rounded-2xl">
                                                <div className="grid grid-cols-3 gap-4 text-center">
                                                    <div>
                                                        <p className="text-[10px] font-black text-orange-600 uppercase mb-1">Total Guards</p>
                                                        <p className="text-3xl font-black text-orange-700">{[...new Set(monthRecords.map(r => r.guardId._id))].length}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-orange-600 uppercase mb-1">Total Hours</p>
                                                        <p className="text-3xl font-black text-orange-700">{monthTotal}h</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-orange-600 uppercase mb-1">Total Payout</p>
                                                        <p className="text-3xl font-black text-green-600">₹{monthAmount.toLocaleString()}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default Finance;