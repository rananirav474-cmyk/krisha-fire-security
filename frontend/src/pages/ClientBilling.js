import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    X, ArrowUpRight, Loader2, Mail, Menu, 
    History, Receipt, ShieldCheck, Send, CheckCircle, 
    AlertCircle, Search, Calendar, Package
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

const ClientBilling = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [view, setView] = useState('pending'); 
    const [clients, setClients] = useState([]); 
    const [billingHistory, setBillingHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedClient, setSelectedClient] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // fallbacks for when client record lacks endDate (old data)
    const [leadDateRange, setLeadDateRange] = useState({ start: null, end: null });

    // Form Inputs
    const [ratePerGuard, setRatePerGuard] = useState(1000);
    const [workingDays, setWorkingDays] = useState("30");
    const [processing, setProcessing] = useState(false);

    const selectedMonth = new Date().toLocaleString('default', { month: 'long' });
    const selectedYear = new Date().getFullYear().toString();

    const fetchData = async () => {
        setLoading(true);
        try {
            const clientsRes = await axios.get('http://localhost:5000/api/clients');
            const historyRes = await axios.get('http://localhost:5000/api/client-billing/history');
            setBillingHistory(historyRes.data);
            
            // Filter out clients already billed this month
           const filtered = clientsRes.data.filter(client => {
    return !historyRes.data.some(bill =>
        bill.clientName.trim().toLowerCase() === client.clientName.trim().toLowerCase() &&
        bill.month === selectedMonth &&
        bill.year === selectedYear &&
        bill.status === "Sent"
    );
});
            setClients(filtered);
            setError(null);
        } catch (err) {
            setError("Could not connect to backend.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [view]);

    // When switching selected client, attempt to fetch matching lead to recover missing date range
    useEffect(() => {
        if (!selectedClient) {
            setLeadDateRange({ start: null, end: null });
            return;
        }

        // If client already has endDate, no need to fetch
        if (selectedClient.endDate) {
            setLeadDateRange({ start: null, end: null });
            return;
        }

        (async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/leads', {
                    params: { clientName: selectedClient.clientName }
                });
                const lead = Array.isArray(res.data) && res.data.length ? res.data[0] : null;
                if (lead && lead.startDate && lead.endDate) {
                    setLeadDateRange({ start: lead.startDate, end: lead.endDate });
                } else {
                    setLeadDateRange({ start: null, end: null });
                }
            } catch {
                setLeadDateRange({ start: null, end: null });
            }
        })();
    }, [selectedClient]);

    const handleProcessBill = async () => {
        if (!ratePerGuard || Number(ratePerGuard) <= 0) return alert("Enter valid rate");
        setProcessing(true);
        try {
            const invoiceStart = selectedClient.eventDate || leadDateRange.start;
            const invoiceEnd = selectedClient.endDate || leadDateRange.end;

            await axios.post('http://localhost:5000/api/client-billing/send', {
                clientName: selectedClient.clientName,
                email: selectedClient.email,
                phone: selectedClient.phone,
                guardCount: selectedClient.guardCount,
                ratePerGuard,
                startDate: invoiceStart,
                endDate: invoiceEnd,
                month: selectedMonth,
                year: selectedYear
            });
            alert("Invoice Dispatched Successfully!");
            setShowModal(false);
            setRatePerGuard("");
            fetchData();
        } catch (err) {
            alert("Failed to send invoice.");
        } finally {
            setProcessing(false);
        }
    };

    // AUTO CALCULATE DAYS FROM LEAD (fallback to lead if client record lacks endDate)
const days = (() => {
    const start = selectedClient?.eventDate || leadDateRange.start;
    const end = selectedClient?.endDate || leadDateRange.end;

    if (!start || !end) return 30;

    const diff = Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1;
    return diff > 0 ? diff : 30;
})();

    return (
        /* 1. Page Wrapper: Lock height and prevent double scrollbars */
        <div className="flex h-screen bg-[#f8fafc] font-sans overflow-hidden">

            {/* SIDEBAR */}
            <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
                <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-4 right-4 p-2 text-slate-500"><X size={24} /></button>
                <Sidebar />
            </aside>

            {/* Mobile Backdrop */}
            {isSidebarOpen && <div className="fixed inset-0 bg-black/20 z-[140] lg:hidden" onClick={() => setIsSidebarOpen(false)} />}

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
                                security <span className="text-red-600">billing</span>
                            </h1>
                        </div>

                        {/* View Toggle */}
                        <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-100 w-full md:w-auto">
                            <button
                                onClick={() => setView("pending")}
                                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'pending' ? 'bg-red-600 text-white shadow-lg shadow-red-200' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                Pending Deployment
                            </button>
                            <button
                                onClick={() => setView("history")}
                                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'history' ? 'bg-slate-900 text-white shadow-lg shadow-slate-200' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                Billing History
                            </button>
                        </div>
                    </div>

                    {/* Designer Status Header */}
                    <header className="relative mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10 flex justify-between items-end">
                            <div>
                                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase italic">Guard Ledger Intelligence</p>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                    {view === 'pending' ? 'Generate' : 'Audit'} <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">{view === 'pending' ? 'Service Invoices' : 'Financial History'}</span>
                                </h2>
                            </div>
                            <div className="hidden sm:block">
                                {view === 'pending' ? <Receipt className="text-slate-100 absolute -right-4 -top-4" size={120} /> : <History className="text-slate-100 absolute -right-4 -top-4" size={120} />}
                            </div>
                        </div>
                    </header>
                </div>

                {/* ✅ SCROLLABLE BODY AREA */}
                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">
                    {error && (
                        <div className="bg-red-50 border border-red-100 p-4 rounded-2xl mb-6 flex items-center gap-2 text-red-600 font-bold italic">
                            <AlertCircle /> {error}
                        </div>
                    )}

                    {/* PENDING VIEW */}
                    {view === "pending" && (
                        <>
                            {loading ? (
                                <div className="flex justify-center p-20"><Loader2 className="animate-spin text-red-600" size={40} /></div>
                            ) : clients.length === 0 ? (
                                <div className="bg-white p-20 text-center rounded-3xl border border-dashed">
                                    <ShieldCheck size={40} className="mx-auto text-slate-300" />
                                    <p className="mt-4 font-bold text-slate-400">All deployment billed for {selectedMonth}</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {clients.map(client => (
                                        <div key={client._id} className="bg-white p-8 rounded-3xl border hover:shadow-xl transition-all group">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-red-50 transition-colors">
                                                    <ShieldCheck className="text-slate-400 group-hover:text-red-600" size={24} />
                                                </div>
                                                <span className="text-[10px] font-black bg-slate-100 px-3 py-1 rounded-full text-slate-500 uppercase tracking-widest">Active Site</span>
                                            </div>
                                            <h3 className="text-xl font-black uppercase tracking-tighter text-slate-800">{client.clientName}</h3>
                                            <p className="text-slate-400 text-sm mt-1 mb-4">{client.serviceType}</p>
                                            <div className="bg-slate-50 p-4 rounded-2xl flex items-center justify-between">
                                                <p className="text-xs font-bold text-slate-500 uppercase">Deployed Guards</p>
                                                <p className="font-black text-slate-900">{client.guardCount}</p>
                                            </div>
                                            <button
                                                onClick={() => { setSelectedClient(client); setShowModal(true); }}
                                                className="w-full mt-6 bg-slate-900 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-600 transition-all shadow-lg shadow-slate-200"
                                            >
                                                Generate Invoice <ArrowUpRight size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {/* HISTORY VIEW */}
                    {view === "history" && (
                        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse min-w-[1000px]">
                                    <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-[0.2em]">
                                        <tr>
                                            <th className="p-5">Client Name</th>
                                            <th className="p-5">Month/Year</th>
                                            <th className="p-5 text-center">Guards</th>
                                            <th className="p-5">Total Amount</th>
                                            <th className="p-5">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {billingHistory.map((h) => (
                                            <tr key={h._id} className="hover:bg-slate-50 transition-colors">
                                                <td className="p-5 font-black text-slate-800 uppercase tracking-tighter">{h.clientName}</td>
                                                <td className="p-5"><span className="px-3 py-1 rounded-full text-[10px] font-black bg-red-100 text-red-700 uppercase">{h.month} {h.year}</span></td>
                                                <td className="p-5 text-center font-bold text-slate-600">{h.totalGuards}</td>
                                                <td className="p-5 font-black text-green-600">₹{h.totalAmount.toLocaleString()}</td>
                                                <td className="p-5"><span className="text-green-600 font-bold text-[10px] uppercase tracking-widest flex items-center gap-1"><CheckCircle size={14}/> {h.status}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>

                {/* MODAL */}
                {showModal && selectedClient && (
                    <div className="fixed inset-0 z-[1000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white p-8 md:p-10 rounded-[2.5rem] w-full max-w-lg relative shadow-2xl animate-in zoom-in-95">
                            <button onClick={() => setShowModal(false)} className="absolute top-5 right-5 text-gray-400 hover:text-slate-900"><X /></button>
                            <h2 className="text-3xl font-black mb-1 uppercase italic">Dispatch <span className="text-red-600">Bill</span></h2>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-6">Service Period: {selectedMonth} {selectedYear}</p>

                            <div className="space-y-4">
                                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Billing Entity</p>
                                    <p className="font-black text-slate-800 text-xl">{selectedClient.clientName}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-slate-500 uppercase ml-2">Rate / Guard</label>
                                        <input type="number" placeholder="₹" value={ratePerGuard} onChange={e => setRatePerGuard(e.target.value)} className="w-full bg-slate-50 p-4 rounded-xl font-black border-2 border-transparent focus:border-red-600 outline-none" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-slate-500 uppercase ml-2">Days</label>
                                        <input
                                            type="number"
                                            value={days}
                                            readOnly
                                            className="w-full bg-slate-50 p-4 rounded-xl font-black border-2 border-transparent"
                                        />
                                    </div>
                                </div>

                                <div className="bg-slate-900 p-8 rounded-[2rem] text-center border-b-8 border-red-600 shadow-xl">
                                    <p className="text-slate-500 font-black text-[10px] uppercase mb-1">Total Payable</p>
                                    <p className="text-4xl font-black text-white italic tracking-tighter">
₹{((Number(selectedClient.guardCount) || 0) * (Number(ratePerGuard) || 0) * days).toLocaleString()}
                                    </p>
                                </div>

                                <button onClick={handleProcessBill} disabled={processing} className="w-full bg-red-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest flex justify-center items-center gap-3 hover:bg-slate-900 transition-all disabled:opacity-50">
                                    {processing ? <Loader2 className="animate-spin" /> : <><Send size={18} /> Confirm & Send Email</>}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default ClientBilling;