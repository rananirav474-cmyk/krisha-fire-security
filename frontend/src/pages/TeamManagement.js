import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users, Phone, Trash2, Plus, X,
    Edit3, Search,
    UserCheck, LayoutGrid, ArrowUpRight, Calendar,
    ClipboardList, Mail, Save, Menu,
    Settings, MapPin, UserMinus
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

const TeamManagement = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [members, setMembers] = useState([]);
    const [leads, setLeads] = useState([]);
    const [clients, setClients] = useState([]);
    const [equipment, setEquipment] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [isEditing, setIsEditing] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [historyRecords, setHistoryRecords] = useState([]);
    const [monthFilter, setMonthFilter] = useState('');
    const [assignment, setAssignment] = useState({ memberId: '', siteId: '', siteType: 'Client' });

    const [newMember, setNewMember] = useState({
        name: '', phone: '', email: '', address: '', designation: '', employmentStatus: 'Active'
    });

    const fetchData = async () => {
        try {
            const [mRes, lRes, cRes, eRes] = await Promise.all([
                axios.get(`http://localhost:5000/api/team?search=${searchTerm}`),
                axios.get('http://localhost:5000/api/leads'),
                axios.get('http://localhost:5000/api/clients'),
                axios.get('http://localhost:5000/api/equipment/list')
            ]);
            setMembers(Array.isArray(mRes.data) ? mRes.data : []);
            setLeads(Array.isArray(lRes.data) ? lRes.data : []);
            if (Array.isArray(cRes.data)) {
                const sorted = cRes.data.sort((a,b)=>{
                    const da = a.eventDate ? new Date(a.eventDate) : null;
                    const db = b.eventDate ? new Date(b.eventDate) : null;
                    if (da && db) return da - db;
                    if (da) return -1;
                    if (db) return 1;
                    return 0;
                });
                setClients(sorted);
            } else {
                setClients([]);
            }
            // store equipment separately for dropdown
            if (Array.isArray(eRes.data)) {
                const sortedEq = eRes.data.sort((a,b)=>{
                    const da = a.installationDate ? new Date(a.installationDate) : null;
                    const db = b.installationDate ? new Date(b.installationDate) : null;
                    if (da && db) return da - db;
                    if (da) return -1;
                    if (db) return 1;
                    return 0;
                });
                setEquipment(sortedEq);
            } else {
                setEquipment([]);
            }
        } catch (err) { console.error("Fetch Error:", err); }
    };

    const fetchHistory = async () => {
        try {
            let url = 'http://localhost:5000/api/team/history';
            if (monthFilter) url += `?month=${monthFilter}`;
            const res = await axios.get(url);
            setHistoryRecords(res.data);
        } catch (err) {
            console.error('Error fetching history', err);
        }
    };

    useEffect(() => { fetchData(); }, [searchTerm]);

    useEffect(() => { fetchHistory(); }, [monthFilter]);

    const handleAddMember = async (e) => {
        if (e) e.preventDefault();
        try {
            if (isEditing) {
                await axios.put(`http://localhost:5000/api/team/${isEditing}`, newMember);
                setIsEditing(null);
            } else {
                await axios.post('http://localhost:5000/api/team/add', newMember);
            }
            setShowAddModal(false);
            setNewMember({ name: '', phone: '', email: '', address: '', designation: '', employmentStatus: 'Active' });
            fetchData();
            fetchHistory();
        } catch (err) { alert("Action failed"); }
    };


    const deleteMember = (id) => {
        if (window.confirm('PERMANENT DELETE: This will remove the member from the system entirely. Proceed?')) {
            axios.delete(`http://localhost:5000/api/team/${id}`).then(() => { fetchData(); fetchHistory(); });
        }
    };

    const handleAssign = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/team/assign', assignment);
            setShowAssignModal(false);
            fetchData();
            fetchHistory();
        } catch (err) {
            const msg = err.response?.data?.message || 'Deployment failed';
            alert(msg);
        }
    };

    const handleRelieve = async (memberId) => {
        if (window.confirm('Relieve this person? They will become Available again.')) {
            try {
                await axios.put(`http://localhost:5000/api/team/${memberId}`, {
                    status: 'Available',
                    assignedSite: null
                });
                fetchData();
                fetchHistory();
            } catch (err) { alert('Relieve failed'); }
        }
    };

    const availableMembers = () => {
        // find chosen site either in clients or equipment
        let site = clients.find(c => c._id === assignment.siteId && assignment.siteType === 'Client');
        if (!site && assignment.siteType === 'Equipment') {
            site = equipment.find(e => e._id === assignment.siteId);
        }
        if (!site) {
            return members.filter(m => m.status !== 'Deployed');
        }
        const targetDateStr = site.eventDate ? new Date(site.eventDate).toDateString() :
                              site.installationDate ? new Date(site.installationDate).toDateString() : null;
        return members.filter(m => {
            if (m.status === 'Deployed') return false;
            if (!targetDateStr) return true;
            if (!m.assignmentHistory) return true;
            return !m.assignmentHistory.some(h => {
                const ed = (h.site && h.site.eventDate) || (h.site && h.site.installationDate);
                return ed && new Date(ed).toDateString() === targetDateStr;
            });
        });
    };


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
                                team <span className="text-red-600">managment</span>
                            </h1>
                        </div>

                        <div className="flex flex-wrap gap-3 w-full md:w-auto">
                            <button
                                onClick={() => { setIsEditing(null); setNewMember({ name: '', phone: '', email: '', address:'', designation:'', employmentStatus:'Active' }); setShowAddModal(true); }}
                                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-red-600 transition-all active:scale-95"
                            >
                                <Plus size={18} /> Enroll Member
                            </button>
                            <button
                                onClick={() => { setAssignment({ memberId:'', siteId:'', siteType:'Client' }); setShowAssignModal(true); }}
                                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white text-slate-900 border-2 border-slate-100 px-6 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-sm hover:border-red-500 transition-all active:scale-95"
                            >
                                <Settings size={18} /> Deploy Force
                            </button>
                        </div>
                    </div>

                    {/* Search and Status Card */}
                    <header className="relative mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                            <div>
                                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase italic">deploy for installtion</p>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                    Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500"> Squads</span>
                                </h2>
                            </div>

                            {/* Integrated Search Bar */}
                            <div className="relative w-full md:w-80">
                                <Search className="absolute left-4 top-4 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search Technicians..."
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-red-500/20 outline-none transition-all shadow-inner"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        <Users className="hidden lg:block text-slate-50 absolute -right-6 -top-6 opacity-50" size={160} />
                    </header>
                </div>

                {/* ✅ SCROLLABLE BODY AREA - This part scrolls */}
                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">
                    {/* --- INLINE REGISTER/EDIT FORM (Styled from GuardManagement) --- */}
                    {showAddModal && (
                        <div className="mb-10 bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-2xl animate-in fade-in slide-in-from-top-4">
                            <div className="flex justify-between mb-8">
                                <h3 className="font-black text-2xl uppercase italic tracking-tight">
                                    {isEditing ? "Update" : "Register New"} <span className="text-red-600">Personnel</span>
                                </h3>
                                <X className="cursor-pointer text-slate-400 hover:text-red-600" onClick={() => setShowAddModal(false)} />
                            </div>
                            <form onSubmit={handleAddMember} className="grid grid-cols-3 gap-6">
                                <input type="text" placeholder="Full Name" required className="p-5 bg-slate-50 rounded-2xl border-none outline-red-500 font-bold text-slate-700"
                                    value={newMember.name} onChange={(e) => setNewMember({ ...newMember, name: e.target.value })} />
                                <input type="text" placeholder="Phone Number" required className="p-5 bg-slate-50 rounded-2xl border-none outline-red-500 font-bold text-slate-700"
                                    value={newMember.phone} onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })} />
                                <input type="email" placeholder="Email Address" required className="p-5 bg-slate-50 rounded-2xl border-none outline-red-500 font-bold text-slate-700"
                                    value={newMember.email} onChange={(e) => setNewMember({ ...newMember, email: e.target.value })} />
                                <input type="text" placeholder="Address" className="p-5 bg-slate-50 rounded-2xl border-none outline-red-500 font-bold text-slate-700"
                                    value={newMember.address} onChange={(e) => setNewMember({ ...newMember, address: e.target.value })} />
                                <input type="text" placeholder="Designation / Job Title" className="p-5 bg-slate-50 rounded-2xl border-none outline-red-500 font-bold text-slate-700"
                                    value={newMember.designation} onChange={(e) => setNewMember({ ...newMember, designation: e.target.value })} />
                                <select value={newMember.employmentStatus} onChange={e=>setNewMember({...newMember,employmentStatus:e.target.value})} className="p-5 bg-slate-50 rounded-2xl border-none outline-red-500 font-bold text-slate-700">
                                    <option>Active</option>
                                    <option>Inactive</option>
                                </select>

                                <button className="bg-red-600 text-white font-black rounded-2xl uppercase hover:bg-red-700 col-span-3 py-5 shadow-lg shadow-red-100 flex items-center justify-center gap-2">
                                    {isEditing ? <><Save size={20} /> Save Changes</> : "Submit Record"}
                                </button>
                            </form>
                        </div>
                    )}

                    {showAssignModal && (
                        <div className="mb-10 bg-slate-900 p-10 rounded-[2.5rem] text-white shadow-2xl">
                            <h3 className="font-black text-2xl uppercase italic mb-6">Assign <span className="text-red-600">Deployment</span></h3>
                            <form onSubmit={handleAssign} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <select className="p-5 bg-slate-800 rounded-2xl border-none font-bold text-white" required value={assignment.memberId} onChange={e => setAssignment({ ...assignment, memberId: e.target.value })}>
                                    <option value="">Select Member</option>
                                    {availableMembers().map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
                                </select>
                                <select className="p-5 bg-slate-800 rounded-2xl border-none font-bold text-white" required value={assignment.siteId} onChange={e => {
                                        const val = e.target.value;
                                        const isClient = clients.some(c => c._id === val);
                                        setAssignment({ ...assignment, siteId: val, memberId: '', siteType: isClient ? 'Client' : 'Equipment' });
                                    }}>
                                    <option value="">Select Site</option>
                                    {clients.length > 0 && (
                                        <optgroup label="Client Sites">
                                            {clients
                                                .filter(c => {
                                                    if (!c.eventDate) return true;
                                                    const eventDate = new Date(c.eventDate);
                                                    eventDate.setHours(0, 0, 0, 0);
                                                    const now = new Date();
                                                    now.setHours(0, 0, 0, 0);
                                                    return eventDate.getTime() >= now.getTime();
                                                })
                                                .map(c => (
                                                    <option key={c._id} value={c._id}>
                                                        {c.clientName || c.name}
                                                        {c.eventDate ? ` (${new Date(c.eventDate).toLocaleDateString('en-GB')})` : ''}
                                                    </option>
                                                ))}
                                        </optgroup>
                                    )}
                                    {equipment.length > 0 && (
                                        <optgroup label="Equipment Sites">
                                            {equipment
                                                .filter(e => {
                                                    if (!e.installationDate) return true;
                                                    const inst = new Date(e.installationDate);
                                                    inst.setHours(0,0,0,0);
                                                    const now = new Date(); now.setHours(0,0,0,0);
                                                    return inst.getTime() >= now.getTime();
                                                })
                                                .map(e => (
                                                    <option key={e._id} value={e._id}>
                                                        {e.clientName} (Equip)
                                                        {e.installationDate ? ` (${new Date(e.installationDate).toLocaleDateString('en-GB')})` : ''}
                                                    </option>
                                                ))}
                                        </optgroup>
                                    )}
                                </select>
                                <button className="bg-green-600 text-white font-black rounded-2xl uppercase col-span-1 md:col-span-2 py-5">Confirm Deployment</button>
                            </form>
                        </div>
                    )}

                    {/* --- INLINE DEPLOYMENT FORM (Styled from GuardManagement) --- */}

                    {/* 1. PERSONNEL INVENTORY (Table preserved as requested) */}
                    <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
                        <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <h3 className="font-black uppercase italic text-slate-800 tracking-widest text-sm">Personnel Inventory</h3>
                            <div className="relative w-full md:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                                <input type="text" placeholder="Search..." className="w-full bg-slate-50 pl-10 pr-4 py-3 rounded-xl text-xs font-bold outline-none" onChange={(e) => setSearchTerm(e.target.value)} />
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[800px]">
                                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <tr>
                                        <th className="px-10 py-5">Member Name</th>
                                        <th>Designation</th>
                                        <th>Contact Access</th>
                                        <th>Status</th>
                                        <th className="text-right px-10">Control</th>
                                    </tr>
                                </thead>
                                {/* PERSONNEL INVENTORY TABLE SECTION */}
                                <tbody className="divide-y divide-slate-50">
                                    {members
                                        .filter(m =>
                                            // Updated Filter Logic: Checks Name, Phone, Email, Designation
                                            m.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                            m.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                            m.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                            m.designation?.toLowerCase().includes(searchTerm.toLowerCase())
                                        )
                                        .map(m => (
                                            <tr key={m._id} className="hover:bg-slate-50/50 transition-all">
                                                <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">{m.name}</td>
                                                <td className="px-10 py-6 text-slate-700 text-xs font-bold">{m.designation || '-'}
                                                </td>
                                                <td className="text-slate-500 text-xs font-bold">
                                                    <div className="flex items-center gap-4">
                                                        <a href={`tel:${m.phone}`} className="flex items-center gap-1 hover:text-red-600"><Phone size={12} /> {m.phone}</a>
                                                        <a href={`mailto:${m.email}`} className="flex items-center gap-1 text-blue-500"><Mail size={12} /> Email</a>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={`px-4 py-1 text-[9px] font-black uppercase rounded-lg border ${m.status === 'Deployed' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-green-50 text-green-600 border-green-100'
                                                        }`}>
                                                        {m.status}
                                                    </span>
                                                </td>
                                                <td className="px-10 text-right">
                                                    <div className="flex justify-end gap-2">
                                                        <button onClick={() => { setIsEditing(m._id); setNewMember(m); setShowAddModal(true); }} className="p-3 text-slate-400 hover:text-black hover:bg-slate-100 rounded-xl transition-all"><Edit3 size={16} /></button>
                                                        <button onClick={() => deleteMember(m._id)} className="p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={16} /></button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    }
                                </tbody>
                            </table>
                        </div>
                    </div>


                    {/* 2. ACTIVE TEAM DEPLOYMENT TABLE */}
                    <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
                        <div className="p-8 border-b border-slate-50 bg-red-600">
                            <h3 className="font-black uppercase italic text-white tracking-widest text-sm">Active Team Deployment</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[800px]">
                                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <tr>
                                        <th className="px-10 py-5">Member</th>
                                        <th>Assignment / Site Name</th>
                                        <th className="text-right px-10">Operation</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {members.filter(m => m.status === 'Deployed').map(m => {
                                        const site = m.assignedSite;
                                        return (
                                            <tr key={m._id} className="hover:bg-red-50/20 transition-all group">
                                                <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">{m.name}</td>
                                                <td className="py-6">
                                                    <div className="flex flex-col">
                                                        <span className="text-slate-900 font-black text-[11px] uppercase tracking-tighter">
                                                            {site ? site.clientName : "Site Not Found"}
                                                        </span>
                                                        <span className="text-red-500 font-bold text-[10px] italic flex items-center gap-1 uppercase">
                                                            <MapPin size={10} /> {site ? (site.location || site.address || "Active Site") : "Address Missing"}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-10 text-right">
                                                    <button
                                                        onClick={() => handleRelieve(m._id)}
                                                        className="flex items-center gap-3 ml-auto px-6 py-3 bg-white border-2 border-red-100 text-red-600 rounded-xl hover:bg-red-600 hover:text-white hover:border-red-600 transition-all shadow-sm group/btn"
                                                    >
                                                        <div className="flex flex-col items-end">
                                                            <span className="text-[10px] font-black leading-none uppercase tracking-tighter">RELIEVE</span>
                                                            <span className="text-[8px] font-bold opacity-70 uppercase tracking-tighter">END DUTY</span>
                                                        </div>
                                                        <UserMinus size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* 3. DEPLOYMENT HISTORY WITH MONTH FILTER */}
                    <div className="mb-8">
                        <div className="flex items-center gap-4 mb-4">
                            <label className="font-bold text-sm">Site Event Month:</label>
                            <input
                                type="month"
                                value={monthFilter}
                                onChange={e => setMonthFilter(e.target.value)}
                                className="border p-2 rounded-xl"
                            />
                            {monthFilter && (
                                <button onClick={() => setMonthFilter('')} className="text-red-600 underline">clear</button>
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
                        <div className="p-8 border-b border-slate-50">
                            <h3 className="font-black uppercase italic text-slate-800 tracking-widest text-sm">
                                Deployment History{monthFilter ? ` – ${new Date(monthFilter).toLocaleDateString('en-GB',{year:'numeric',month:'long'})}` : ''}
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[800px]">
                                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <tr>
                                        <th className="px-10 py-5">Member(s)</th>
                                        <th className="text-center">Total</th>
                                        <th>Date</th>
                                        <th>Site</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {(() => {
                                        const groups = {};
                                        historyRecords.forEach(rec => {
                                            const key = `${rec.siteName}||${rec.eventDate || ''}`;
                                            if (!groups[key]) {
                                                groups[key] = {
                                                    siteName: rec.siteName,
                                                    siteType: rec.siteType,
                                                    eventDate: rec.eventDate,
                                                    members: new Set()
                                                };
                                            }
                                            groups[key].members.add(rec.memberName);
                                        });
                                        const sorted = Object.values(groups).sort((a,b)=> new Date(b.eventDate || 0) - new Date(a.eventDate || 0));
                                        return sorted.map((grp, idx) => {
                                            const total = grp.members.size || Array.from(grp.members).length;
                                            return (
                                                <tr key={idx} className="hover:bg-slate-50/50 transition-all">
                                                    <td className="px-10 py-6 text-slate-600 text-xs">
                                                        {Array.from(grp.members).join(', ')}
                                                    </td>
                                                    <td className="px-10 py-6 text-center text-slate-600 text-xs">
                                                        {total}
                                                    </td>
                                                    <td className="px-10 py-6 text-slate-600 text-xs">
                                                        {grp.eventDate ? new Date(grp.eventDate).toLocaleDateString('en-GB') : '-'}
                                                    </td>
                                                    <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">
                                                        {grp.siteName} {grp.siteType ? `(${grp.siteType})` : ''}
                                                    </td>
                                                </tr>
                                            );
                                        });
                                    })()}
                                    {historyRecords.length === 0 && (
                                        <tr>
                                            <td colSpan="3" className="p-10 text-center text-slate-400 italic">
                                                No history records found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* 3. LEAD HANDLING HISTORY */}
                    <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
                        <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <h3 className="font-black uppercase italic text-slate-800 tracking-widest text-sm">Lead Handling History</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[800px]">
                                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <tr>
                                        <th className="px-10 py-5">Team Member</th>
                                        <th>Client Name</th>
                                        <th>Service</th>
                                        <th>Assigned On</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {leads.filter(l => l.handler).map(l => {
                                        const member = members.find(m => m._id === (l.handler._id || l.handler));
                                        return (
                                            <tr key={l._id} className="hover:bg-slate-50 transition-all">
                                                <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">{member?.name || l.handler?.name || 'N/A'}</td>
                                                <td className="px-10 py-6 text-slate-700">{l.clientName}</td>
                                                <td className="px-10 py-6 text-slate-700">{l.serviceType}</td>
                                                <td className="px-10 py-6 text-slate-500 text-xs">
                                                    {l.handlerAssignedAt ? new Date(l.handlerAssignedAt).toLocaleDateString('en-GB') : '-'}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {leads.filter(l => l.handler).length === 0 &&
                                        <tr><td colSpan="4" className="p-10 text-center text-slate-400 italic">No lead assignments recorded</td></tr>
                                    }
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default TeamManagement;