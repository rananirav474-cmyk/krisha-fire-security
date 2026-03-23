import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { UserPlus, Settings, Trash2, Edit, Save, X, Search, Phone, Mail, MapPin, UserMinus, Menu, Users, History } from 'lucide-react';

const GuardManagement = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [guards, setGuards] = useState([]);
  const [clients, setClients] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [newGuard, setNewGuard] = useState({
    name: '', phone: '', email: '', age: '', experience: '', employmentType: 'On Roll'
  });

  const [editingGuard, setEditingGuard] = useState(null);
  const [assignment, setAssignment] = useState({ guardId: '', clientId: '' });

  // compute guards free on selected client's event date
  const availableGuards = () => {
    const client = clients.find(c => c._id === assignment.clientId);
    if (!client) {
      return guards.filter(g => g.status !== 'Deployed');
    }
    const targetDateStr = client.eventDate ? new Date(client.eventDate).toDateString() : null;
    return guards.filter(g => {
      if (g.status === 'Deployed') return false;
      if (!targetDateStr) return true;
      if (!g.assignmentHistory) return true;
      // if any history entry has same event date, guard is busy
      return !g.assignmentHistory.some(h => {
        const ed = h.client?.eventDate;
        return ed && new Date(ed).toDateString() === targetDateStr;
      });
    });
  };


  // history states
  const [historyRecords, setHistoryRecords] = useState([]);
  const [monthFilter, setMonthFilter] = useState('');

  useEffect(() => {
    fetchGuards();
    fetchClients();
  }, [searchTerm]);

  // reload history when month changes
  useEffect(() => {
    fetchHistory();
  }, [monthFilter]);

  const fetchHistory = async () => {
    try {
      let url = 'http://localhost:5000/api/guards/history';
      if (monthFilter) url += `?month=${monthFilter}`;
      const res = await axios.get(url);
      setHistoryRecords(res.data);
    } catch (err) {
      console.error('Error fetching history', err);
    }
  };

  const fetchGuards = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/guards?search=${searchTerm}`);
      setGuards(res.data);
    } catch (err) { console.error("Error fetching guards", err); }
  };

  const fetchClients = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/clients');
      // sort upcoming events first by eventDate asc
      const sorted = res.data.sort((a,b) => {
        const da = a.eventDate ? new Date(a.eventDate) : null;
        const db = b.eventDate ? new Date(b.eventDate) : null;
        if (da && db) return da - db;
        if (da) return -1;
        if (db) return 1;
        return 0;
      });
      setClients(sorted);
    } catch (err) { console.error("Error fetching clients", err); }
  };

  const handleAddGuard = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/guards/add', newGuard);
    setNewGuard({ name: '', phone: '', email: '', age: '', experience: '', employmentType: 'On Roll' });
    setShowAddForm(false);
    fetchGuards();
  };

  const handleRelieve = async (guardId) => {
    if (window.confirm('Relieve this guard? They will return to Available in Inventory.')) {
      try {
        await axios.put(`http://localhost:5000/api/guards/${guardId}`, {
          status: 'Available',
          assignedSite: null
        });
        fetchGuards();
        fetchHistory();
      } catch (err) { alert("Relieve failed"); }
    }
  };

  const handleUpdateGuard = async (e) => {
    e.preventDefault();
    await axios.put(`http://localhost:5000/api/guards/${editingGuard._id}`, editingGuard);
    setShowEditForm(false);
    setEditingGuard(null);
    fetchGuards();
    fetchHistory();
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/guards/assign', assignment);
      setShowAssignForm(false);
      fetchGuards();
      fetchHistory();
    } catch (err) {
      const msg = err.response?.data?.message || 'Deployment failed';
      alert(msg);
    }
  };

  const deleteGuard = async (id) => {
    if (window.confirm('Delete this guard from the system?')) {
      await axios.delete(`http://localhost:5000/api/guards/${id}`);
      fetchGuards();
      fetchHistory();
    }
  };

  return (
    /* 1. Page Wrapper: Lock screen height and prevent whole-page scrolling */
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

        {/* ✅ FIXED HEADER WRAPPER - This part never scrolls */}
        <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                <Menu size={20} />
              </button>
              <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                guuards <span className="text-red-600">managment</span>
              </h1>
            </div>

            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              <button
                onClick={() => setShowAddForm(true)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-red-600 transition-all active:scale-95"
              >
                <UserPlus size={18} /> Enroll Guard
              </button>
              <button
                onClick={() => setShowAssignForm(true)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white text-slate-900 border-2 border-slate-100 px-6 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-sm hover:border-red-500 transition-all active:scale-95"
              >
                <Settings size={18} /> Deploy Force
              </button>
            </div>
          </div>

          {/* Search and Status Card */}
          <div className="relative mb-6">
            <header className="relative bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
              <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                  <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase italic text-center md:text-left">ADD GUARDS</p>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight text-center md:text-left">
                    Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">Security Deployment</span>
                  </h2>
                </div>

                {/* Search Bar inside Header */}
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-4 top-4 text-slate-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search by Name/ID..."
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-red-500/20 outline-none transition-all shadow-inner"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <Users className="hidden lg:block text-slate-50 absolute -right-6 -top-6 opacity-50" size={160} />
            </header>
          </div>
        </div>

        {/* ✅ SCROLLABLE BODY AREA - Only the table moves */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">

          {/* FORMS */}
          {showAddForm && (
            <div className="mb-10 bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-2xl">
              <h3 className="font-black text-2xl uppercase italic mb-6">Register <span className="text-red-600">New Guard</span></h3>
              <form onSubmit={handleAddGuard} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-red-500" placeholder="Guard Name" required value={newGuard.name} onChange={e => setNewGuard({ ...newGuard, name: e.target.value })} />
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-red-500" placeholder="Phone" required value={newGuard.phone} onChange={e => setNewGuard({ ...newGuard, phone: e.target.value })} />
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-red-500" placeholder="Email" value={newGuard.email} onChange={e => setNewGuard({ ...newGuard, email: e.target.value })} />
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-red-500" placeholder="Age" type="number" value={newGuard.age} onChange={e => setNewGuard({ ...newGuard, age: e.target.value })} />
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-red-500" placeholder="Experience" type="number" value={newGuard.experience} onChange={e => setNewGuard({ ...newGuard, experience: e.target.value })} />
                <select className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-red-500" value={newGuard.employmentType} onChange={e => setNewGuard({ ...newGuard, employmentType: e.target.value })}>
                  <option>On Roll</option>
                  <option>Off Roll</option>
                </select>
                <button className="bg-red-600 text-white font-black rounded-2xl uppercase col-span-1 md:col-span-2 lg:col-span-3 py-5">Submit Record</button>
              </form>
            </div>
          )}

          {showAssignForm && (
            <div className="mb-10 bg-slate-900 p-10 rounded-[2.5rem] text-white shadow-2xl">
              <h3 className="font-black text-2xl uppercase italic mb-6">Assign <span className="text-red-600">Deployment</span></h3>
              <form onSubmit={handleAssign} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <select className="p-5 bg-slate-800 rounded-2xl border-none font-bold text-white" required value={assignment.guardId} onChange={e => setAssignment({ ...assignment, guardId: e.target.value })}>
                  <option value="">Select Guard</option>
                  {availableGuards().map(g => <option key={g._id} value={g._id}>{g.name}</option>)}
                </select>
                <select className="p-5 bg-slate-800 rounded-2xl border-none font-bold text-white" required value={assignment.clientId} onChange={e => setAssignment({ ...assignment, clientId: e.target.value, guardId: '' })}>
                  <option value="">Select Client Site</option>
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
                </select>
                <button className="bg-green-600 text-white font-black rounded-2xl uppercase col-span-1 md:col-span-2 py-5">Confirm Deployment</button>
              </form>
            </div>
          )}

          {showEditForm && editingGuard && (
            <div className="mb-10 bg-white p-10 rounded-[2.5rem] border-2 border-blue-500 shadow-2xl">
              <h3 className="font-black text-2xl uppercase italic mb-6 text-blue-600 flex justify-between">
                Update Personnel <X className="cursor-pointer text-slate-300" onClick={() => setShowEditForm(false)} />
              </h3>
              <form onSubmit={handleUpdateGuard} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-blue-500" value={editingGuard.name} onChange={e => setEditingGuard({ ...editingGuard, name: e.target.value })} />
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-blue-500" value={editingGuard.phone} onChange={e => setEditingGuard({ ...editingGuard, phone: e.target.value })} />
                <input className="p-5 bg-slate-50 rounded-2xl border-none font-bold outline-blue-500" value={editingGuard.email} onChange={e => setEditingGuard({ ...editingGuard, email: e.target.value })} />
                <button className="bg-blue-600 text-white font-black rounded-2xl uppercase col-span-1 md:col-span-2 py-5">Update Profile</button>
              </form>
            </div>
          )}

          {/* 1. PERSONNEL INVENTORY TABLE */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between">
              <h3 className="font-black uppercase italic text-slate-800 tracking-widest text-sm">Personnel Inventory</h3>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                <input type="text" placeholder="Search..." className="w-full bg-slate-50 border-none pl-10 pr-4 py-2 rounded-xl text-xs font-bold outline-none" onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th className="px-10 py-5">Guard Name</th>
                    <th>Contact Access</th>
                    <th>Status</th>
                    <th className="text-right px-10">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {guards.map(guard => (
                    <tr key={guard._id} className="hover:bg-slate-50/50 transition-all">
                      <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">{guard.name}</td>
                      <td className="text-slate-500 text-xs font-bold">
                        <div className="flex items-center gap-4">
                          <a href={`tel:${guard.phone}`} className="flex items-center gap-1 hover:text-red-600 transition-colors">
                            <Phone size={12} /> {guard.phone}
                          </a>
                          <a href={`mailto:${guard.email}`} className="flex items-center gap-1 text-blue-500 hover:text-blue-700 transition-colors">
                            <Mail size={12} /> Email
                          </a>
                        </div>
                      </td>
                      <td>
                        <span className={`px-4 py-1 text-[9px] font-black uppercase rounded-lg border ${guard.status === 'Deployed' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-green-50 text-green-600 border-green-100'
                          }`}>
                          {guard.status || 'Available'}
                        </span>
                      </td>
                      <td className="px-10 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => { setEditingGuard(guard); setShowEditForm(true); setShowAddForm(false); setShowAssignForm(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                            <Edit size={16} />
                          </button>
                          <button onClick={() => deleteGuard(guard._id)} className="p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          </div>

          {/* 2. ACTIVE GUARD FORCE DEPLOYMENT TABLE */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
            <div className="p-8 border-b border-slate-50 bg-red-600">
              <h3 className="font-black uppercase italic text-white tracking-widest text-sm">Active Guard Force Deployment</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th className="px-10 py-5">Personnel</th>
                    <th>Assignment / Site Name</th>
                    <th>Exp. Level</th>
                    <th className="text-right px-10">Operation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {guards.filter(g => g.status === 'Deployed').map(guard => {
                    const site = guard.assignedSite;

                    return (
                      <tr key={guard._id} className="hover:bg-red-50/20 transition-all group">
                        <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">{guard.name}</td>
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
                        <td className="text-slate-500 text-xs font-bold uppercase font-black">
                          {guard.experience} Years Exp.
                        </td>
                        <td className="px-10 text-right">
                          <button
                            onClick={() => handleRelieve(guard._id)}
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
              <label className="font-bold text-sm">Client Event Month:</label>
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

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden mb-12">
            <div className="p-8 border-b border-slate-50">
              <h3 className="font-black uppercase italic text-slate-800 tracking-widest text-sm">
                Deployment History{monthFilter ? ` – ${new Date(monthFilter).toLocaleDateString('en-GB',{year:'numeric',month:'long'})}` : ''}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th className="px-10 py-5">Guard(s)</th>
                    <th className="text-center">Total</th>
                    <th>Date</th>
                    <th>Client Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(() => {
                    // group records by client+eventDate
                    const groups = {};
                    historyRecords.forEach(rec => {
                      const key = `${rec.clientName}||${rec.eventDate || ''}`;
                      if (!groups[key]) {
                        groups[key] = {
                          clientName: rec.clientName,
                          eventDate: rec.eventDate,
                          guards: new Set()
                        };
                      }
                      groups[key].guards.add(rec.guardName);
                    });
                    const sorted = Object.values(groups).sort((a,b)=> new Date(b.eventDate || 0) - new Date(a.eventDate || 0));
                    return sorted.map((grp, idx) => {
                      const total = grp.guards.size || Array.from(grp.guards).length;
                      return (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-all">
                          <td className="px-10 py-6 text-slate-600 text-xs">
                            {Array.from(grp.guards).join(', ')}
                          </td>
                          <td className="px-10 py-6 text-center text-slate-600 text-xs">
                            {total}
                          </td>
                          <td className="px-10 py-6 text-slate-600 text-xs">
                            {grp.eventDate ? new Date(grp.eventDate).toLocaleDateString('en-GB') : '-'}
                          </td>
                          <td className="px-10 py-6 font-black text-slate-900 uppercase text-sm">
                            {grp.clientName}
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
        </div>
      </main>
    </div>
  );
};

export default GuardManagement;