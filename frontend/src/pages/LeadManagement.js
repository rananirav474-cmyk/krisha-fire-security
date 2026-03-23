import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Plus, Search, CheckCircle2, Clock, Menu, X,
    TrendingUp, Users, MapPin, Calendar, Smartphone, Mail,
    Newspaper, Instagram, Facebook, Globe,
    Edit, Trash2, Flame
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

const LeadManagement = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [leads, setLeads] = useState([]);
    const [analytics, setAnalytics] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [teamMembers, setTeamMembers] = useState([]);

    const [formData, setFormData] = useState({
        clientName: '',
        email: '',
        phone: '',
        source: 'Google',
        serviceType: 'Guard Requirement',
        handler: '',
        guardCount: '',
        startDate: '',
        endDate: '',
        eventLocation: '',
        requirement: '',
        status: 'Discuss'
    });

    const API_BASE = 'http://localhost:5000/api/leads';

    const sourceStats = leads.reduce((acc, lead) => {
        const src = lead.source || 'Other';
        acc[src] = (acc[src] || 0) + 1;
        return acc;
    }, {});

    const sourceMeta = {
        "Newspaper": {
            icon: Newspaper,
            bg: "from-slate-50 to-slate-100",
            border: "border-slate-200",
            iconColor: "text-slate-600"
        },
        "Facebook": {
            icon: Facebook,
            bg: "from-blue-50 to-blue-100",
            border: "border-blue-200",
            iconColor: "text-blue-600"
        },
        "Instagram": {
            icon: Instagram,
            bg: "from-pink-50 to-pink-100",
            border: "border-pink-200",
            iconColor: "text-pink-600"
        },
        "Hoarding": {
            icon: Globe,
            bg: "from-amber-50 to-amber-100",
            border: "border-amber-200",
            iconColor: "text-amber-600"
        },
        "JustDial": {
            icon: Globe,
            bg: "from-indigo-50 to-indigo-100",
            border: "border-indigo-200",
            iconColor: "text-indigo-600"
        },
        "Other": {
            icon: Globe,
            bg: "from-slate-50 to-slate-100",
            border: "border-slate-200",
            iconColor: "text-slate-600"
        }
    };

    const [showMarketingModal, setShowMarketingModal] = useState(false);

    const topSources = Object.entries(sourceStats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [leadsRes, anaRes, teamRes] = await Promise.all([
                axios.get(API_BASE),
                axios.get(`${API_BASE}/analytics`),
                axios.get('http://localhost:5000/api/team')
            ]);
            setLeads(leadsRes.data);
            setAnalytics(anaRes.data);
            setTeamMembers(teamRes.data || []);
        } catch (err) {
            console.error("Fetch error", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);



    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            let savedLead;

            // 1. Save or Update the Lead as usual
            if (editId) {
                const res = await axios.put(`${API_BASE}/${editId}`, formData);
                savedLead = res.data;
            } else {
                const res = await axios.post(API_BASE, formData);
                savedLead = res.data;
            }

            // 2. If status is confirm and this was the action
            if (formData.status === 'Confirm') {
                if (!editId) {
                    // only convert when creating (PUT route handles conversion on edit)
                    await axios.post(`${API_BASE}/convert/${savedLead._id}`);
                }
                alert("Lead Confirmed and synced to proper module!");
            } else {
                alert(editId ? "Lead Updated!" : "Lead Recorded!");
            }

            closeModal();
            fetchData();
        } catch (err) {
            console.error("Operation Error:", err);
            alert("Error: " + (err.response?.data?.message || "Check if Backend is running"));
        }
    };
    const handleDelete = async (id) => {
        if (window.confirm("Delete this inquiry permanently?")) {
            try {
                await axios.delete(`${API_BASE}/${id}`);
                fetchData();
            } catch (err) {
                alert("Delete failed.");
            }
        }
    };

    const startEdit = (lead) => {
        setEditId(lead._id);
        setFormData({
            clientName: lead.clientName,
            email: lead.email,
            phone: lead.phone,
            source: lead.source,
            serviceType: lead.serviceType || 'Guard Requirement',
            handler: lead.handler?._id || '',
            guardCount: lead.guardCount || '',
            startDate: lead.startDate ? new Date(lead.startDate).toISOString().split('T')[0] : '',
            endDate: lead.endDate ? new Date(lead.endDate).toISOString().split('T')[0] : '',
            eventLocation: lead.eventLocation || '',
            requirement: lead.requirement || '',
            status: lead.status || 'Discuss'
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditId(null);
        setFormData({ clientName: '', email: '', phone: '', source: 'Google', serviceType: 'Guard Requirement', handler: '', guardCount: '', startDate: '', endDate: '', eventLocation: '', requirement: '', status: 'Discuss' });
    };

    const filteredLeads = leads.filter(lead =>
        (lead.clientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (lead.phone || "").includes(searchTerm)
    );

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

            {/* 2. MAIN CONTENT AREA */}
            <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

                {/* ✅ FIXED HEADER WRAPPER */}
                <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                                <Menu size={20} />
                            </button>
                            <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                                Lead <span className="text-red-600">Inquiry</span>
                            </h1>
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <div className="relative flex-1 md:flex-initial">
                                <Search className="absolute left-3 top-3 text-slate-400" size={20} />
                                <input
                                    className="w-full md:w-72 pl-10 pr-4 py-3 border border-slate-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-red-500 outline-none transition-all font-bold"
                                    placeholder="Search Inquiries..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <button
                                onClick={() => setShowModal(true)}
                                className="bg-red-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-slate-900 transition-all flex items-center gap-2"
                            >
                                <Plus size={18} /> Add Lead
                            </button>
                        </div>
                    </div>

                    {/* STATUS HEADER */}
                    <header className="relative mt-8 mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10">
                            <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase">Marketing & Acquisition</p>
                            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500"> Lead Pipeline</span>
                            </h2>
                        </div>
                    </header>


                </div>



                {/* 3. SCROLLABLE TABLE AREA */}
                <div className="flex-1 overflow-y-auto px-4 md:px-10 pb-10">

                    {/* Lead Status Summary */}
                    <div className="mb-6">
                        <h3 className="text-sm md:text-base font-black text-slate-800 uppercase tracking-widest mb-3 ml-1">
                            Lead <span className="text-red-600">Status</span>
                        </h3>
                        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                            <div className="bg-white min-w-[160px] p-4 rounded-2xl shadow-sm border-b-4 border-green-600 flex-shrink-0">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Confirmed</p>
                                    <CheckCircle2 size={16} className="text-green-600" />
                                </div>
                                <p className="text-3xl font-black text-slate-900 italic">{(leads.filter(l => l.status === 'Confirm').length)}</p>
                                <p className="text-[8px] text-slate-400 font-bold mt-1 uppercase">Total Leads</p>
                            </div>
                            <div className="bg-white min-w-[160px] p-4 rounded-2xl shadow-sm border-b-4 border-amber-500 flex-shrink-0">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Discussing</p>
                                    <Clock size={16} className="text-amber-500" />
                                </div>
                                <p className="text-3xl font-black text-slate-900 italic">{(leads.filter(l => l.status === 'Discuss').length)}</p>
                                <p className="text-[8px] text-slate-400 font-bold mt-1 uppercase">Total Leads</p>
                            </div>
                            <div className="bg-white min-w-[160px] p-4 rounded-2xl shadow-sm border-b-4 border-red-600 flex-shrink-0">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cancelled</p>
                                    <X size={16} className="text-red-600" />
                                </div>
                                <p className="text-3xl font-black text-slate-900 italic">{(leads.filter(l => l.status === 'Cancel').length)}</p>
                                <p className="text-[8px] text-slate-400 font-bold mt-1 uppercase">Total Leads</p>
                            </div>
                        </div>
                    </div>

                    {/* Marketing + Lead Type Cards */}
                    <div className="mb-6 grid gap-6 lg:grid-cols-2">
                        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-6">
                            <h3 className="text-sm md:text-base font-black text-slate-800 uppercase tracking-widest mb-4">
                                Marketing <span className="text-red-600">Performance</span>
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {topSources.map(([source, count], idx) => {
                                    const meta = sourceMeta[source] || sourceMeta.Other;
                                    const Icon = meta.icon;
                                    return (
                                        <div
                                            key={idx}
                                            onClick={() => setShowMarketingModal(true)}
                                            className={`relative min-h-[120px] cursor-pointer overflow-hidden rounded-2xl p-5 shadow-sm border-b-4 ${meta.border} bg-gradient-to-br ${meta.bg} flex flex-col justify-between`}
                                        >
                                            <div className="flex items-start justify-between">
                                                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{source}</p>
                                                <div className={`w-9 h-9 rounded-xl bg-white/70 flex items-center justify-center ${meta.iconColor}`}>
                                                    <Icon size={16} />
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-3xl font-black text-slate-900 italic mt-2">{count}</p>
                                                <p className="text-[8px] text-slate-500 font-bold mt-1 uppercase">Total Leads</p>
                                            </div>
                                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-60" />
                                        </div>
                                    );
                                })}
                            </div>
                            <p className="mt-3 text-[10px] text-slate-500">Click any card to view all sources.</p>
                        </div>

                        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-6">
                            <h3 className="text-sm md:text-base font-black text-slate-800 uppercase tracking-widest mb-4">
                                Lead Type <span className="text-blue-600">Distribution</span>
                            </h3>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="relative min-h-[120px] overflow-hidden rounded-2xl p-5 shadow-sm border-b-4 border-blue-600 bg-gradient-to-br from-blue-50 to-blue-100">
                                    <div className="flex items-start justify-between">
                                        <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest">Guard Leads</p>
                                        <div className="w-9 h-9 rounded-xl bg-white/70 flex items-center justify-center text-blue-600">
                                            <Users size={16} />
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <p className="text-3xl font-black text-blue-900 italic">{leads.filter(l => l.serviceType === 'Guard Requirement').length}</p>
                                        <p className="text-[8px] text-blue-600 font-bold mt-1 uppercase">Guard Requirement</p>
                                    </div>
                                </div>

                                <div className="relative min-h-[120px] overflow-hidden rounded-2xl p-5 shadow-sm border-b-4 border-orange-600 bg-gradient-to-br from-orange-50 to-orange-100">
                                    <div className="flex items-start justify-between">
                                        <p className="text-[9px] font-black text-orange-600 uppercase tracking-widest">Fire Equipment</p>
                                        <div className="w-9 h-9 rounded-xl bg-white/70 flex items-center justify-center text-orange-600">
                                            <Flame size={16} />
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <p className="text-3xl font-black text-orange-900 italic">{leads.filter(l => l.serviceType === 'Fire Equipment').length}</p>
                                        <p className="text-[8px] text-orange-600 font-bold mt-1 uppercase">Equipment Leads</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden">

                        {/* Horizontal Scroll Wrapper */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[1000px]">
                                <thead className="bg-slate-900 text-white sticky top-0">
                                    <tr>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">ID</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">Client Details</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">Service</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">Handler</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">Event Info</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">Requirements</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest">Status</th>
                                        <th className="p-6 text-[10px] font-black uppercase tracking-widest text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loading ? (
                                        <tr><td colSpan="6" className="p-20 text-center font-black text-slate-400 animate-pulse">SYNCING DATABASE...</td></tr>
                                    ) : filteredLeads.map((lead, index) => (
                                        <tr key={lead._id} className="hover:bg-slate-50 transition-all">
                                            <td className="p-6">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600 text-xs border border-slate-200">
                                                    #{index + 1}
                                                </div>
                                            </td>
                                            <td className="p-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center font-black italic shadow-lg shrink-0">
                                                        {lead.clientName?.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <div className="font-black text-slate-800 uppercase text-sm leading-tight">{lead.clientName}</div>
                                                        <div className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">{lead.source}</div>
                                                        <div className="flex gap-2 mt-1">
                                                            <a href={`tel:${lead.phone}`} className="text-blue-600"><Smartphone size={12} /></a>
                                                            <a href={`mailto:${lead.email}`} className="text-blue-600"><Mail size={12} /></a>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-6 text-sm font-bold uppercase text-slate-700">
                                                {lead.serviceType || '-'}
                                            </td>
                                            <td className="p-6 text-sm text-slate-600">
                                                {lead.handler?.name || '-'}
                                            </td>
                                            <td className="p-6">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-700 uppercase">
                                                        <MapPin size={12} className="text-red-600" /> {lead.eventLocation || "TBD"}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                                                        <Calendar size={12} /> {lead.startDate ? new Date(lead.startDate).toLocaleDateString() : 'N/A'}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-6">
                                                <p className="text-slate-500 text-xs italic line-clamp-2 max-w-[200px]">
                                                    "{lead.requirement || "No notes"}"
                                                </p>
                                            </td>
                                            <td className="p-6">
                                                <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${lead.status === 'Confirm' ? 'bg-green-100 text-green-700' :
                                                    lead.status === 'Cancel' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                                                    }`}>
                                                    {lead.status || 'Discuss'}
                                                </span>
                                            </td>
                                            <td className="p-6">
                                                <div className="flex justify-center gap-2">
                                                    <button onClick={() => startEdit(lead)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit size={16} /></button>
                                                    <button onClick={() => handleDelete(lead._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* MODAL remains the same but with responsive check */}
                {showModal && (
                    <div className="fixed inset-0 bg-slate-900/60 z-[200] backdrop-blur-sm flex items-center justify-center p-4">
                        <form onSubmit={handleSubmit} className="bg-white rounded-[2.5rem] p-8 md:p-12 w-full max-w-3xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
                            <button type="button" onClick={closeModal} className="absolute top-8 right-8 text-slate-400 hover:text-red-600"><X size={24} /></button>

                            <div className="mb-8">
                                <h2 className="text-3xl font-black uppercase italic text-slate-800">
                                    {editId ? 'Update' : 'New'} <span className="text-red-600">Inquiry</span>
                                </h2>
                                <div className="h-1 w-16 bg-red-600 mt-2"></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Client Full Name</label>
                                    <input required value={formData.clientName} className="w-full bg-slate-50 p-4 rounded-xl font-bold border-2 border-transparent focus:border-red-600 outline-none transition-all" onChange={e => setFormData({ ...formData, clientName: e.target.value })} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Lead Status</label>
                                    <select className="w-full bg-slate-50 p-4 rounded-xl font-bold border-2 border-transparent focus:border-red-600 outline-none" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                                        <option value="Discuss">Discuss</option>
                                        <option value="Confirm">Confirm</option>
                                        <option value="Cancel">Cancel</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Service Type</label>
                                    <select className="w-full bg-slate-50 p-4 rounded-xl font-bold border-2 border-transparent focus:border-red-600 outline-none" value={formData.serviceType} onChange={e => setFormData({ ...formData, serviceType: e.target.value })}>
                                        <option value="Guard Requirement">Guard Requirement</option>
                                        <option value="Fire Equipment">Fire Equipment</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Handler</label>
                                    <select className="w-full bg-slate-50 p-4 rounded-xl font-bold border-2 border-transparent focus:border-red-600 outline-none" value={formData.handler} onChange={e => setFormData({ ...formData, handler: e.target.value })}>
                                        <option value="">None</option>
                                        {teamMembers.map(m => (
                                            <option key={m._id} value={m._id}>{m.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">
                                        Marketing Source
                                    </label>
                                    <select
                                        className="w-full bg-slate-50 p-4 rounded-xl font-bold border-2 border-transparent focus:border-red-600 outline-none"
                                        value={formData.source}
                                        onChange={e => setFormData({ ...formData, source: e.target.value })}
                                    >
                                        <option value="Google Search">Google Search</option>
                                        <option value="Instagram">Instagram</option>
                                        <option value="Facebook">Facebook</option>
                                        <option value="LinkedIn">LinkedIn</option>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="JustDial">JustDial</option>
                                        <option value="IndiaMart">IndiaMart</option>
                                        <option value="Sulekha">Sulekha</option>
                                        <option value="Newspaper">Newspaper</option>
                                        <option value="Hoarding">Hoarding</option>
                                        <option value="Referral">Referral</option>
                                        <option value="Office Walking">Office Walking</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Contact Number</label>
                                    <input required value={formData.phone} className="w-full bg-slate-50 p-4 rounded-xl font-bold border-2 border-transparent focus:border-red-600 outline-none" onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                                </div>
                            </div>

                            <div className="bg-slate-900 p-6 rounded-[2rem] mb-6">
                                {formData.serviceType === 'Guard Requirement' ? (
                                    <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                            <input type="number" value={formData.guardCount} placeholder="Number of Guards Required" required className="bg-slate-800 text-white p-3 rounded-xl font-bold border border-slate-700 outline-none" onChange={e => setFormData({ ...formData, guardCount: e.target.value })} />
                                            <input value={formData.eventLocation} placeholder="Location" required className="bg-slate-800 text-white p-3 rounded-xl font-bold border border-slate-700 outline-none" onChange={e => setFormData({ ...formData, eventLocation: e.target.value })} />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[9px] text-slate-500 font-bold uppercase">Start Date</label>
                                                <input type="date" value={formData.startDate} required className="w-full bg-slate-800 text-white p-3 rounded-xl font-bold outline-none" onChange={e => setFormData({ ...formData, startDate: e.target.value })} />
                                            </div>
                                            <div>
                                                <label className="text-[9px] text-slate-500 font-bold uppercase">End Date</label>
                                                <input type="date" value={formData.endDate} className="w-full bg-slate-800 text-white p-3 rounded-xl font-bold outline-none" onChange={e => setFormData({ ...formData, endDate: e.target.value })} />
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <input value={formData.eventLocation} placeholder="Equipment Location" required className="bg-slate-800 text-white p-3 rounded-xl font-bold border border-slate-700 outline-none" onChange={e => setFormData({ ...formData, eventLocation: e.target.value })} />
                                            <div>
                                                <label className="text-[9px] text-slate-500 font-bold uppercase">Installation Date</label>
                                                <input type="date" value={formData.startDate} required className="w-full bg-slate-800 text-white p-3 rounded-xl font-bold outline-none" onChange={e => setFormData({ ...formData, startDate: e.target.value })} />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <textarea value={formData.requirement} placeholder="Detailed Requirement..." className="w-full bg-slate-50 p-4 rounded-xl font-bold h-24 border-2 border-transparent focus:border-red-600 outline-none mb-6" onChange={e => setFormData({ ...formData, requirement: e.target.value })}></textarea>

                            <button type="submit" className="w-full bg-red-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-900 transition-all">
                                {editId ? 'Update Data' : 'Record Inquiry'}
                            </button>
                        </form>
                    </div>
                )}

                {/* Marketing Sources Modal */}
                {showMarketingModal && (
                    <div className="fixed inset-0 bg-slate-900/60 z-[200] backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-[2.5rem] p-8 w-full max-w-3xl shadow-2xl max-h-[90vh] overflow-y-auto relative">
                            <button type="button" onClick={() => setShowMarketingModal(false)} className="absolute top-8 right-8 text-slate-400 hover:text-red-600"><X size={24} /></button>
                            <div className="mb-8">
                                <h2 className="text-3xl font-black uppercase italic text-slate-800">
                                    Marketing <span className="text-red-600">Sources</span>
                                </h2>
                                <div className="h-1 w-16 bg-red-600 mt-2"></div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {Object.entries(sourceStats).map(([source, count], index) => {
                                    const meta = sourceMeta[source] || sourceMeta.Other;
                                    const Icon = meta.icon;
                                    return (
                                        <div
                                            key={index}
                                            className={`relative min-h-[105px] overflow-hidden rounded-2xl p-5 shadow-sm border-b-4 ${meta.border} bg-gradient-to-br ${meta.bg} flex flex-col justify-between`}
                                        >
                                            <div className="flex items-start justify-between">
                                                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                                    {source}
                                                </p>
                                                <div className={`w-9 h-9 rounded-xl bg-white/70 flex items-center justify-center ${meta.iconColor}`}>
                                                    <Icon size={16} />
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-2xl font-black text-slate-900 italic mt-3">{count}</p>
                                                <p className="text-[8px] text-slate-500 font-bold mt-1 uppercase">Total Leads</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowMarketingModal(false)}
                                className="mt-6 w-full bg-red-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-900 transition-all"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
};

export default LeadManagement;