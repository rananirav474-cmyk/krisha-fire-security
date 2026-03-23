import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit, Search, MapPin, Users, Calendar, Phone, Mail, Menu, X, History } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const ClientModule = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [clients, setClients] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [editId, setEditId] = useState(null);
    const [formData, setFormData] = useState({
        clientName: '', email: '', phone: '', address: '', gstNo: '',
        serviceType: 'Security (Guards)',
        guardCount: '',
        eventDate: ''
    });

    // history state
    const [historyVisible, setHistoryVisible] = useState(false);
    const [historyRecords, setHistoryRecords] = useState([]);
    const [historyClientName, setHistoryClientName] = useState('');
    const [historyClientId, setHistoryClientId] = useState(null);

    const API_BASE = 'http://localhost:5000/api/clients';

    const fetchClients = async () => {
        try {
            const res = await axios.get(API_BASE);
            setClients(res.data);
        } catch (err) { console.error("Fetch Error:", err); }
    };

    useEffect(() => { fetchClients(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editId) {
                await axios.put(`${API_BASE}/${editId}`, formData);
                alert("Client Updated Successfully!");
            } else {
                await axios.post(API_BASE, formData);
                alert("Client Profile Created!");
            }
            resetForm();
            fetchClients();
        } catch (err) {
            const errorMsg = err.response?.data?.message || "Server Error";
            alert(`Save Failed: ${errorMsg}`);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this client?")) {
            try {
                await axios.delete(`${API_BASE}/${id}`);
                fetchClients();
            } catch (err) { alert("Error deleting client"); }
        }
    };

    const startEdit = (client) => {
        setEditId(client._id);
        setFormData({
            clientName: client.clientName,
            email: client.email,
            phone: client.phone,
            address: client.address,
            gstNo: client.gstNo || '',
            serviceType: client.serviceType,
            guardCount: client.guardCount || '',
            eventDate: client.eventDate ? new Date(client.eventDate).toISOString().split('T')[0] : ''
        });
        window.scrollTo(0, 0);
    };

    const showHistory = async (client) => {
        try {
            const res = await axios.get(`http://localhost:5000/api/guards/history/${client._id}`);
            setHistoryRecords(res.data);
            setHistoryClientName(client.clientName);
            setHistoryClientId(client._id);
            setHistoryVisible(true);
            // scroll to history section
            setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 100);
        } catch (err) {
            console.error("Failed to load history", err);
            alert("Could not load deployment history");
        }
    };

    const resetForm = () => {
        setEditId(null);
        setFormData({
            clientName: '', email: '', phone: '', address: '', gstNo: '',
            serviceType: 'Security (Guards)', guardCount: '', eventDate: ''
        });
    };

    const filteredClients = clients.filter(c =>
        // FIXED: Added ?. and fallback to empty string ""
        (c.clientName || "").toLowerCase().includes(searchTerm.toLowerCase())
    );

    // split into upcoming and past based on date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingClients = filteredClients.filter(client => {
        if (!client.eventDate) return true;
        const ev = new Date(client.eventDate);
        ev.setHours(0, 0, 0, 0);
        return ev >= today;
    });

    const pastClients = filteredClients.filter(client => {
        if (!client.eventDate) return false;
        const ev = new Date(client.eventDate);
        ev.setHours(0, 0, 0, 0);
        return ev < today;
    });

    return (
        /* 1. PAGE WRAPPER: Locks height to prevent whole-page scrolling */
        <div className="flex h-screen bg-[#f8fafc] font-sans overflow-hidden">

            {/* SIDEBAR */}
            <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
                <button
                    onClick={() => setIsSidebarOpen(false)}
                    className="lg:hidden absolute top-4 right-4 p-2 text-slate-500"
                >
                    <X size={24} />
                </button>
                <Sidebar />
            </aside>

            {/* Mobile Backdrop */}
            {isSidebarOpen && (
                <div className="fixed inset-0 bg-black/20 z-[140] lg:hidden" onClick={() => setIsSidebarOpen(false)} />
            )}

            {/* 2. MAIN CONTENT AREA: flex-col with h-full is essential */}
            <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

                {/* ✅ FIXED HEADER WRAPPER - This part stays at the top */}
                <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">

                    {/* Mobile Toggle & Search Layout */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                                <Menu size={20} />
                            </button>
                            <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                                Client & Site <span className="text-red-600">Management</span>
                            </h1>
                        </div>

                        {/* Responsive Search Bar */}
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-3 top-3 text-slate-400" size={20} />
                            <input
                                className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-red-500 outline-none transition-all"
                                placeholder="Search database..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* STATUS HEADER - Similar to Dashboard Welcome box */}
                    <header className="relative mt-8 mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10 flex justify-between items-end">
                            <div>
                                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase">Operational Intel</p>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                    Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500"> Client & Sites</span>
                                </h2>
                            </div>
                        </div>
                    </header>
                </div>

                {/* ✅ SCROLLABLE BODY AREA - Only the form and table move */}
                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">

                    {/* FORM SECTION */}
                    <form onSubmit={handleSubmit} className={`bg-white p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 border mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-all ${editId ? 'border-blue-500 bg-blue-50/10' : 'border-white'}`}>
                        <input className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all" placeholder="Client Name" value={formData.clientName} onChange={(e) => setFormData({ ...formData, clientName: e.target.value })} required />
                        <input className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all" placeholder="Email Address" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                        <input className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all" placeholder="Phone Number" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required />
                        <input className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all" placeholder="GST Number (Optional)" value={formData.gstNo} onChange={(e) => setFormData({ ...formData, gstNo: e.target.value })} />

                        <input className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all md:col-span-2" placeholder="Site Physical Address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} required />
                        <input className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all" type="number" placeholder="No. of Guards" value={formData.guardCount} onChange={(e) => setFormData({ ...formData, guardCount: e.target.value })} />

                        <div className="relative border rounded-xl bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-red-500 transition-all">
                            <input
                                className="w-full p-3 bg-transparent outline-none"
                                type={formData.eventDate ? "date" : "text"}
                                placeholder="DD/MM/YYYY"
                                onFocus={(e) => (e.target.type = "date")}
                                onBlur={(e) => { if (!e.target.value) e.target.type = "text"; }}
                                value={formData.eventDate}
                                onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                            />
                            {!formData.eventDate && (
                                <span className="absolute right-3 top-3.5 text-slate-400 pointer-events-none">
                                    <Calendar size={18} />
                                </span>
                            )}
                        </div>

                        <select className="border p-3 rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-red-500 transition-all lg:col-span-2 font-bold text-slate-600" value={formData.serviceType} onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}>
                            <option value="Security (Guards)">Security (Guards)</option>
                            <option value="Fire Safety">Fire Safety</option>
                            <option value="Both Services">Both Services</option>
                        </select>

                        <div className="lg:col-span-4 flex gap-3 mt-2">
                            <button type="submit" className={`flex-1 text-white py-4 rounded-2xl font-black flex justify-center items-center gap-2 shadow-lg transition-transform active:scale-95 ${editId ? 'bg-blue-600 shadow-blue-200' : 'bg-red-600 shadow-red-200'}`}>
                                {editId ? <Edit size={20} /> : <Plus size={20} />}
                                {editId ? 'UPDATE OPERATIONAL PROFILE' : 'REGISTER NEW CLIENT SITE'}
                            </button>
                            {editId && (
                                <button type="button" onClick={resetForm} className="bg-slate-200 text-slate-600 px-8 rounded-2xl font-bold hover:bg-slate-300 transition-colors">Cancel</button>
                            )}
                        </div>
                    </form>

                    {/* UPCOMING EVENTS TABLE */}
                    <h2 className="text-lg font-black text-slate-900 mb-4">Upcoming Events</h2>
                    <div className="bg-white rounded-[2rem] shadow-xl border overflow-hidden mb-12">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[800px]">
                                <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-[0.2em]">
                                    <tr>
                                        <th className="p-5">Client Site Intelligence</th>
                                        <th className="p-5">Secure Contact</th>
                                        <th className="p-5">Deployment Details</th>
                                        <th className="p-5 text-center">Control</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {upcomingClients.map(client => (
                                        <tr key={client._id} className="hover:bg-red-50/30 transition-colors group">
                                            <td className="p-5">
                                                <div className="font-black text-slate-800 text-lg leading-tight uppercase tracking-tighter">{client.clientName}</div>
                                                <div className="text-[12px] text-slate-400 flex items-center gap-1 mt-1 font-medium italic"><MapPin size={12} className="text-red-500" />{client.address}</div>
                                            </td>
                                            <td className="p-5">
                                                <div className="text-sm">
                                                    {/* CHANGED: Now redirects to Gmail Web Compose directly */}
                                                    <a
                                                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${client.email}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-2 transition-colors"
                                                    >
                                                        <Mail size={14} /> {client.email}
                                                    </a>
                                                </div>
                                                <div className="text-xs mt-2 font-mono">
                                                    <a href={`tel:${client.phone}`} className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg hover:bg-red-600 hover:text-white transition-all flex items-center w-fit gap-2 font-bold">
                                                        <Phone size={12} /> {client.phone}
                                                    </a>
                                                </div>
                                            </td>
                                            <td className="p-5">
                                                <div className="flex flex-col gap-2">
                                                    <span className="px-3 py-1 rounded-full text-[10px] font-black w-fit bg-red-100 text-red-700 uppercase tracking-widest">
                                                        {client.serviceType}
                                                    </span>
                                                    <div className="flex gap-4">
                                                        {client.guardCount && (
                                                            <div className="text-[11px] text-slate-600 flex items-center gap-1 font-bold bg-slate-50 px-2 py-1 rounded-lg">
                                                                <Users size={14} className="text-slate-400" /> {client.guardCount} Units
                                                            </div>
                                                        )}
                                                        {client.assignedGuards && client.assignedGuards.length > 0 && (
                                                            <div className="text-[11px] text-green-600 flex items-center gap-1 font-bold bg-green-50 px-2 py-1 rounded-lg">
                                                                <Users size={14} className="text-green-400" /> Active {client.assignedGuards.length}
                                                            </div>
                                                        )}
                                                        {client.eventDate && (
                                                            <div className="text-[11px] text-slate-600 flex items-center gap-1 font-bold bg-slate-50 px-2 py-1 rounded-lg">
                                                                <Calendar size={14} className="text-slate-400" />
                                                                {new Date(client.eventDate).toLocaleDateString('en-GB')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-5 text-center">
                                                <div className="flex justify-center gap-3">
                                                    <button onClick={() => startEdit(client)} className="p-3 text-blue-600 hover:bg-blue-100 rounded-2xl transition-all"><Edit size={18} /></button>
                                                    <button onClick={() => handleDelete(client._id)} className="p-3 text-red-600 hover:bg-red-100 rounded-2xl transition-all"><Trash2 size={18} /></button>
                                                    <button onClick={() => showHistory(client)} className="p-3 text-slate-600 hover:bg-slate-100 rounded-2xl transition-all">
                                                        <History size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* COMPLETED EVENTS TABLE */}
                    <h2 className="text-lg font-black text-slate-900 mb-4">Completed Events</h2>
                    <div className="bg-white rounded-[2rem] shadow-xl border overflow-hidden mb-12">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[800px]">
                                <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-[0.2em]">
                                    <tr>
                                        <th className="p-5">Client Site Intelligence</th>
                                        <th className="p-5">Secure Contact</th>
                                        <th className="p-5">Deployment Details</th>
                                        <th className="p-5 text-center">Control</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {pastClients.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="p-10 text-center text-slate-400 italic">
                                                No completed events found.
                                            </td>
                                        </tr>
                                    ) : (
                                        pastClients.map(client => (
                                            <tr key={client._id} className="hover:bg-red-50/30 transition-colors group">
                                                <td className="p-5">
                                                    <div className="font-black text-slate-800 text-lg leading-tight uppercase tracking-tighter">{client.clientName}</div>
                                                    <div className="text-[12px] text-slate-400 flex items-center gap-1 mt-1 font-medium italic"><MapPin size={12} className="text-red-500" />{client.address}</div>
                                                </td>
                                                <td className="p-5">
                                                    <div className="text-sm">
                                                        <a
                                                            href={`https://mail.google.com/mail/?view=cm&fs=1&to=${client.email}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-2 transition-colors"
                                                        >
                                                            <Mail size={14} /> {client.email}
                                                        </a>
                                                    </div>
                                                    <div className="text-xs mt-2 font-mono">
                                                        <a href={`tel:${client.phone}`} className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg hover:bg-red-600 hover:text-white transition-all flex items-center w-fit gap-2 font-bold">
                                                            <Phone size={12} /> {client.phone}
                                                        </a>
                                                    </div>
                                                </td>
                                                <td className="p-5">
                                                    <div className="flex flex-col gap-2">
                                                        <span className="px-3 py-1 rounded-full text-[10px] font-black w-fit bg-red-100 text-red-700 uppercase tracking-widest">
                                                            {client.serviceType}
                                                        </span>
                                                        <div className="flex gap-4">
                                                            {client.guardCount && (
                                                                <div className="text-[11px] text-slate-600 flex items-center gap-1 font-bold bg-slate-50 px-2 py-1 rounded-lg">
                                                                    <Users size={14} className="text-slate-400" /> {client.guardCount} Units
                                                                </div>
                                                            )}
                                                            {client.assignedGuards && client.assignedGuards.length > 0 && (
                                                                <div className="text-[11px] text-green-600 flex items-center gap-1 font-bold bg-green-50 px-2 py-1 rounded-lg">
                                                                    <Users size={14} className="text-green-400" /> Active {client.assignedGuards.length}
                                                                </div>
                                                            )}
                                                            {client.eventDate && (
                                                                <div className="text-[11px] text-slate-600 flex items-center gap-1 font-bold bg-slate-50 px-2 py-1 rounded-lg">
                                                                    <Calendar size={14} className="text-slate-400" />
                                                                    {new Date(client.eventDate).toLocaleDateString('en-GB')}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="p-5 text-center">
                                                    <div className="flex justify-center gap-3">
                                                        <button onClick={() => startEdit(client)} className="p-3 text-blue-600 hover:bg-blue-100 rounded-2xl transition-all"><Edit size={18} /></button>
                                                        <button onClick={() => handleDelete(client._id)} className="p-3 text-red-600 hover:bg-red-100 rounded-2xl transition-all"><Trash2 size={18} /></button>
                                                        <button onClick={() => showHistory(client)} className="p-3 text-slate-600 hover:bg-slate-100 rounded-2xl transition-all">
                                                            <History size={18} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* HISTORY SECTION FOR SELECTED CLIENT */}
                    {historyVisible && (
                        <div className="mt-12 bg-white rounded-[2rem] shadow-xl border overflow-hidden">
                            <div className="p-8 border-b border-slate-50 bg-red-600 flex justify-between items-center">
                                <h3 className="font-black uppercase italic text-white tracking-widest text-sm">
                                    Deployment History for {historyClientName} ({historyRecords.length} guard{historyRecords.length!==1?"s":""})
                                </h3>
                                <button onClick={() => setHistoryVisible(false)} className="text-white bg-red-800 px-4 py-2 rounded-xl text-xs">
                                    Close
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left min-w-[800px]">
                                    <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        <tr>
                                            <th className="px-10 py-5">Guard</th>
                                            <th>Assigned On</th>
                                            <th>Relieved On</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {historyRecords.map((rec, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/50 transition-all">
                                                <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">
                                                    {rec.guardName}
                                                </td>
                                                <td className="px-10 py-6 text-slate-600 text-xs">
                                                    {new Date(rec.assignedAt).toLocaleDateString('en-GB')}
                                                </td>
                                                <td className="px-10 py-6 text-slate-600 text-xs">
                                                    {rec.relievedAt ? new Date(rec.relievedAt).toLocaleDateString('en-GB') : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                        {historyRecords.length === 0 && (
                                            <tr>
                                                <td colSpan="3" className="p-10 text-center text-slate-400 italic">
                                                    No history found for this client.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default ClientModule;