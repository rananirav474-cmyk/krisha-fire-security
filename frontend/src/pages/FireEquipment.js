import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit3, Search, Flame, MapPin, Calendar, Phone, User, Home, FileText, Mail, History, Clock, Menu, X } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const FireEquipment = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [equipment, setEquipment] = useState([]);
    const [masterItems, setMasterItems] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [editId, setEditId] = useState(null);

    const [formData, setFormData] = useState({
        clientName: '',
        clientPhone: '',
        clientEmail: '',
        address: '',
        equipmentNeeded: '',
        masterItemId: '',
        installationDate: '',
        locationOnSite: '',
        status: 'Functional'
    });

    const API_BASE = 'http://localhost:5000/api/equipment';

    const fetchData = async () => {
        try {
            const res = await axios.get(`${API_BASE}/list`);
            setEquipment(res.data);
        } catch (err) { console.error("Sync Error:", err); }
    };

    const fetchMasterItems = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/master-items');
            setMasterItems(res.data || []);
        } catch (err) { console.error("Master items error:", err); }
    };

    useEffect(() => { fetchData(); fetchMasterItems(); }, []);

    const handleInstallationDateChange = (date) => {
        setFormData({ ...formData, installationDate: date });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editId) {
                await axios.put(`${API_BASE}/update/${editId}`, formData);
                alert("Equipment Updated!");
            } else {
                // This is the call that will now trigger the stock check
                await axios.post(`${API_BASE}/add`, formData);
                alert("New Asset Registered!");
            }
            resetForm();
            fetchData();
        } catch (err) {
            // MODIFIED: Read the specific error message from the backend
            const errorMessage = err.response?.data?.message || "Save Failed: Check backend fields";

            // This will now show "OUT OF STOCK: Only X units available" 
            // if the backend sends that specific error.
            alert(errorMessage);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this asset?")) {
            await axios.delete(`${API_BASE}/delete/${id}`);
            fetchData();
        }
    };

    const handleConfirmInstallation = async (id) => {
        if (window.confirm("Confirm installation? This will deduct stock from inventory.")) {
            try {
                const response = await axios.post(`${API_BASE}/confirm-installation/${id}`);
                alert("Installation confirmed successfully!");
                fetchData();
            } catch (err) {
                const errorMessage = err.response?.data?.message || "Confirmation failed";
                alert(errorMessage);
            }
        }
    };

    const startEdit = (item) => {
        setEditId(item._id);
        setFormData({
            clientName: item.clientName || '',
            clientPhone: item.clientPhone || '',
            clientEmail: item.clientEmail || '',
            address: item.address || '',
            equipmentNeeded: item.equipmentNeeded || '',
            equipmentType: item.equipmentType,
            installationDate: item.installationDate ? new Date(item.installationDate).toISOString().split('T')[0] : '',
            locationOnSite: item.locationOnSite,
            status: item.status
        });
        window.scrollTo(0, 0);
    };

    const resetForm = () => {
        setEditId(null);
        setFormData({
            clientName: '', clientPhone: '', clientEmail: '', address: '', equipmentNeeded: '',
            masterItemId: '', installationDate: '',
            locationOnSite: '', status: 'Functional'
        });
    };

    // Logical Split: Today/Future vs Past
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingData = equipment.filter(item => {
        const instDate = new Date(item.installationDate);
        return instDate >= today && (
            (item.clientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.clientPhone || "").includes(searchTerm)
        );
    });

    const historyData = equipment.filter(item => {
        const instDate = new Date(item.installationDate);
        return instDate < today && (
            (item.clientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.clientPhone || "").includes(searchTerm)
        );
    });

    const EquipmentTable = ({ data, title, icon: Icon, color }) => (
        <div className="mb-10">
            <div className="flex items-center gap-2 mb-4 ml-4">
                <Icon className={color} size={20} />
                <h3 className={`text-lg font-black uppercase tracking-widest ${color.replace('text-', 'text-slate-')}`}>{title}</h3>
                <span className="bg-slate-200 text-slate-600 px-3 py-0.5 rounded-full text-xs font-bold">{data.length}</span>
            </div>
            <div className="bg-white rounded-[2rem] shadow-xl border overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[900px]">
                        <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-[0.2em]">
                            <tr>
                                <th className="p-5">Asset Intelligence</th>
                                <th className="p-5">Client & Site Info</th>
                                <th className="p-5">Maintenance Info</th>
                                <th className="p-5 text-center">Control</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {data.map(item => (
                                <tr key={item._id} className="hover:bg-slate-50 transition-colors">
                                    <td className="p-5">
                                        <div className="font-black text-slate-800 text-lg uppercase flex items-center gap-2">
                                            <Flame size={18} className="text-red-500" /> {item.masterItem ? item.masterItem.name : item.equipmentType}
                                        </div>
                                        <div className="text-[12px] text-slate-500 font-bold italic">{item.capacity} | {item.masterItem ? item.masterItem.category : 'N/A'}</div>
                                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-1 font-medium italic"><MapPin size={12} className="text-red-500" />{item.locationOnSite}</div>
                                    </td>
                                    <td className="p-5">
                                        <div className="font-bold text-slate-700 uppercase flex items-center gap-1"><User size={14} className="text-slate-400" /> {item.clientName}</div>
                                        <div className="text-[11px] text-blue-600 font-mono mt-1 flex items-center gap-1">
                                            <Mail size={12} /> <a href={`mailto:${item.clientEmail}`} className="hover:underline">{item.clientEmail || 'no-email@set.com'}</a>
                                        </div>
                                        <div className="text-[11px] text-red-600 font-mono mt-1 flex items-center gap-1">
                                            <Phone size={12} /> <a href={`tel:${item.clientPhone}`} className="hover:underline font-bold">{item.clientPhone}</a>
                                        </div>
                                        <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1"><Home size={12} className="text-blue-500" /> {item.address}</div>
                                    </td>
                                    <td className="p-5">
                                        <div className="flex flex-col gap-2">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black w-fit uppercase ${item.status === 'Functional' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{item.status}</span>
                                            <div className="text-[10px] text-slate-500 flex items-center gap-1 font-bold">
                                                <Calendar size={12} /> Date: {new Date(item.installationDate).toLocaleDateString('en-GB')}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-5 text-center">
                                        <div className="flex gap-2 justify-center">
                                            {item.status !== 'Successfully Inserted' && (
                                                <button
                                                    onClick={() => handleConfirmInstallation(item._id)}
                                                    className="p-2 text-green-600 hover:bg-green-100 rounded-xl"
                                                    title="Confirm Installation"
                                                >
                                                    <FileText size={16} />
                                                </button>
                                            )}
                                            <button onClick={() => startEdit(item)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-xl"><Edit3 size={16} /></button>
                                            <button onClick={() => handleDelete(item._id)} className="p-2 text-red-600 hover:bg-red-100 rounded-xl"><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {data.length === 0 && <tr><td colSpan="4" className="p-10 text-center text-slate-400 italic">No records found in this category</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    return (
        /* 1. Page Wrapper: Lock screen height */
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

            {/* 2. Main Wrapper */}
            <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

                {/* ✅ FIXED HEADER WRAPPER */}
                <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg">
                                <Menu size={20} />
                            </button>
                            <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter">
                                Fire <span className="text-red-600">EQUIPMENT</span>
                            </h1>
                        </div>
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-3 top-3 text-slate-400" size={20} />
                            <input
                                className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-red-500 transition-all"
                                placeholder="Search inventory..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <header className="relative mt-8 mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10 flex justify-between items-end">
                            <div>
                                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase">SELLING </p>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                    Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">Equipment & Inspections</span>
                                </h2>
                            </div>
                        </div>
                    </header>
                </div>

                {/* ✅ SCROLLABLE BODY AREA */}
                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">

                    {/* Registration Form */}
                    <form onSubmit={handleSubmit} className={`bg-white p-6 rounded-[2rem] shadow-xl border mb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-all ${editId ? 'border-blue-500 bg-blue-50/10' : 'border-white'}`}>
                        <input className="border p-3 rounded-xl bg-slate-50 outline-none sm:col-span-2" placeholder="Client Name" value={formData.clientName} onChange={(e) => setFormData({ ...formData, clientName: e.target.value })} required />
                        <input className="border p-3 rounded-xl bg-slate-50 outline-none sm:col-span-2" placeholder="Phone Number" value={formData.clientPhone} onChange={(e) => setFormData({ ...formData, clientPhone: e.target.value })} required />
                        <input className="border p-3 rounded-xl bg-slate-50 outline-none sm:col-span-2" placeholder="Site Address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />

                        <select className="border p-3 rounded-xl bg-slate-50 font-bold text-slate-600 sm:col-span-2" value={formData.masterItemId} onChange={(e) => setFormData({ ...formData, masterItemId: e.target.value })}>
                            <option value="">-- select item --</option>
                            {masterItems.map(it => (
                                <option key={it._id} value={it._id}>{it.name} {it.capacity ? `(${it.capacity})` : ''} - {it.category}</option>
                            ))}
                        </select>



                        <input type="number" className="border p-3 rounded-xl bg-slate-50" placeholder="Qty" value={formData.equipmentNeeded} onChange={(e) => setFormData({ ...formData, equipmentNeeded: e.target.value })} />
                        <input className="border p-3 rounded-xl bg-slate-50" placeholder="Location on Site" value={formData.locationOnSite} onChange={(e) => setFormData({ ...formData, locationOnSite: e.target.value })} />

                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold ml-2 text-slate-400 uppercase">Target Date</label>
                            <input type="date" className="border p-3 rounded-xl bg-slate-50" value={formData.installationDate} onChange={(e) => handleInstallationDateChange(e.target.value)} required />
                        </div>

                        <div className="flex flex-col gap-1 md:col-span-1">
                            <label className="text-[10px] font-bold ml-2 text-blue-500 uppercase">Customer Email</label>
                            <input type="email" className="border p-3 rounded-xl bg-slate-50" placeholder="client@email.com" value={formData.clientEmail} onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })} required />
                        </div>

                        <select className="border p-3 rounded-xl bg-slate-50 font-bold text-slate-600 md:col-span-2" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                            <option value="Functional">Functional</option>
                            <option value="Needs Refilling">Needs Refilling</option>
                            <option value="Damaged">Damaged</option>
                        </select>

                        <div className="sm:col-span-2 lg:col-span-4 flex flex-col sm:flex-row gap-3 mt-2">
                            <button type="submit" className={`flex-1 text-white py-4 rounded-2xl font-black flex justify-center items-center gap-2 shadow-lg active:scale-95 ${editId ? 'bg-blue-600' : 'bg-red-600'}`}>
                                {editId ? <Edit3 size={20} /> : <Plus size={20} />}
                                {editId ? 'UPDATE ASSET DATA' : 'REGISTER NEW FIRE ASSET'}
                            </button>
                            {editId && <button type="button" onClick={resetForm} className="bg-slate-200 text-slate-600 px-8 rounded-2xl font-bold">Cancel</button>}
                        </div>
                    </form>

                    {/* Section 1: Upcoming */}
                    <EquipmentTable
                        data={upcomingData}
                        title="Upcoming Installations"
                        icon={Clock}
                        color="text-blue-600"
                    />

                    {/* Section 2: History */}
                    <EquipmentTable
                        data={historyData}
                        title="Installation History"
                        icon={History}
                        color="text-green-600"
                    />
                </div>
            </main>
        </div>
    );
};

export default FireEquipment;