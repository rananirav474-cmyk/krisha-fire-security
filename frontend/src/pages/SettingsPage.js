import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import {
    Settings, ShieldCheck, Users, IndianRupee, Clock,
    Save, Edit3, X, Plus,
    CheckCircle, User, AlertTriangle
} from 'lucide-react';

const SettingsPage = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [settings, setSettings] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('salary');
    const [allMembers, setAllMembers] = useState([]);
    const [individualForm, setIndividualForm] = useState({
        memberId: '',
        memberModel: 'Guard',
        adjustedSalary: '',
        reason: ''
    });
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [showIndividualForm, setShowIndividualForm] = useState(false);

    // Check if user is admin/boss (for now, we'll assume access)
    const isAdmin = true; // In production, check from user context/auth

    useEffect(() => {
        if (isAdmin) {
            fetchSettings();
            fetchAllMembers();
        }
    }, []); // Remove isAdmin dependency since it's constant

    const fetchSettings = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/settings');
            setSettings(res.data);
        } catch (err) {
            console.error('Error fetching settings:', err);
            setSettings({}); // Set empty object to prevent null errors
        } finally {
            setLoading(false);
        }
    };

    const fetchAllMembers = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/settings/all-salaries');
            setAllMembers(res.data);
        } catch (err) {
            console.error('Error fetching members:', err);
            setAllMembers([]); // Set empty array to prevent null errors
        }
    };

    const updateSalarySettings = async (updates) => {
        setSaving(true);
        try {
            await axios.put('http://localhost:5000/api/settings/salary', updates, {
                headers: { 'x-admin-access': 'true' }
            });
            await fetchSettings();
            alert('Salary settings updated successfully!');
        } catch (err) {
            console.error('Error:', err.response?.data || err.message);
            alert(err.response?.data?.error || 'Error updating settings');
        } finally {
            setSaving(false);
        }
    };



    const addIndividualSalary = async () => {
        if (!individualForm.memberId || !individualForm.adjustedSalary) {
            alert('Please fill all required fields');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                ...individualForm,
                adjustedSalary: Number(individualForm.adjustedSalary)
            };
            await axios.post('http://localhost:5000/api/settings/individual-salary', payload, {
                headers: { 'x-admin-access': 'true' }
            });
            await fetchSettings();
            await fetchAllMembers();
            setIndividualForm({ memberId: '', memberModel: 'Guard', adjustedSalary: '', reason: '' });
            setShowIndividualForm(false);
            alert('Individual salary adjustment added successfully!');
        } catch (err) {
            console.error('Error:', err.response?.data || err.message);
            alert(err.response?.data?.error || 'Error adding salary adjustment');
        } finally {
            setSaving(false);
        }
    };

    const removeIndividualSalary = (memberId, memberModel) => {
        setDeleteTarget({ memberId, memberModel });
        setShowDeleteConfirm(true);
    };

    const confirmDeleteSalary = async () => {
        if (!deleteTarget) return;

        setSaving(true);
        setShowDeleteConfirm(false);
        try {
            await axios.delete('http://localhost:5000/api/settings/individual-salary', {
                data: deleteTarget,
                headers: { 'x-admin-access': 'true' }
            });
            await fetchSettings();
            await fetchAllMembers();
            alert('Salary adjustment removed successfully!');
        } catch (err) {
            console.error('Error:', err.response?.data || err.message);
            alert(err.response?.data?.error || 'Error removing salary adjustment');
        } finally {
            setSaving(false);
            setDeleteTarget(null);
        }
    };

    if (!isAdmin) {
        return (
            <div className="flex h-screen bg-red-50 items-center justify-center">
                <div className="text-center">
                    <ShieldCheck className="mx-auto h-16 w-16 text-red-500 mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
                    <p className="text-gray-600">Only administrators can access this page.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-[#f8fafc] font-sans overflow-hidden">
            <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
                <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-4 right-4 p-2 text-slate-500">
                    <X size={24} />
                </button>
                <Sidebar />
            </aside>

            <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
                <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                                <Settings size={20} />
                            </button>
                            <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                                admin <span className="text-red-600">settings</span>
                            </h1>
                        </div>
                    </div>

                    <div className="bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="flex bg-slate-50 p-1 rounded-2xl shadow-sm border border-slate-100 w-full md:w-auto mb-6">
                            {[
                                { id: 'salary', label: 'Salary Settings', icon: IndianRupee },
                                { id: 'individual', label: 'Individual Adjustments', icon: User }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center gap-2 ${
                                        activeTab === tab.id ? 'bg-red-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                >
                                    <tab.icon size={14} />
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10">
                    {activeTab === 'salary' && (
                        <div className="space-y-6">
                            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                                <h2 className="text-2xl font-black text-slate-800 uppercase italic mb-6">Base Salary Settings</h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Guard Base Salary</label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 font-bold text-lg">₹</span>
                                            <input
                                                type="number"
                                                value={settings?.guardBaseSalary || ''}
                                                onChange={(e) => setSettings({...settings, guardBaseSalary: Number(e.target.value)})}
                                                className="w-full bg-slate-50 pl-12 pr-4 py-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all text-lg font-bold"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Team Base Salary</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 font-bold text-lg">₹</span>
                                            <input
                                                type="number"
                                                value={settings?.teamBaseSalary || ''}
                                                onChange={(e) => setSettings({...settings, teamBaseSalary: Number(e.target.value)})}
                                                className="w-full bg-slate-50 pl-12 pr-4 py-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all text-lg font-bold"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Overtime Rate (per hour)</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 font-bold text-lg">₹</span>
                                            <input
                                                type="number"
                                                value={settings?.overtimeRate || ''}
                                                onChange={(e) => setSettings({...settings, overtimeRate: Number(e.target.value)})}
                                                className="w-full bg-slate-50 pl-12 pr-4 py-4 rounded-2xl outline-none border-2 border-transparent focus:border-slate-900 transition-all text-lg font-bold"
                                            />
                                        </div>
                                        <p className="text-[9px] text-slate-500 mt-1 italic">
                                            Formula: OT Hours × Rate = OT Amount
                                        </p>
                                    </div>
                                </div>

                                {/* Salary Calculation Explanation */}
                                <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-200">
                                    <h3 className="text-lg font-black text-slate-800 uppercase italic mb-4 flex items-center gap-2">
                                        <IndianRupee size={18} />
                                        How Salary Calculations Work
                                    </h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-white p-4 rounded-xl border border-blue-100">
                                            <h4 className="font-bold text-blue-700 mb-2 flex items-center gap-2">
                                                <Clock size={16} />
                                                Attendance Deduction
                                            </h4>
                                            <p className="text-sm text-slate-600 mb-2">
                                                <strong>Per Day Rate = Base Salary ÷ Working Days Per Month</strong>
                                            </p>
                                            <p className="text-sm text-slate-600 mb-2">
                                                <strong>If Absent:</strong> Deduct Per Day Rate × Number of Absent Days
                                            </p>
                                            <p className="text-sm text-blue-600 font-medium">
                                                Example: ₹15,000 ÷ 30 = ₹500/day<br/>
                                                3 absent days = ₹1,500 deduction
                                            </p>
                                        </div>

                                        <div className="bg-white p-4 rounded-xl border border-green-100">
                                            <h4 className="font-bold text-green-700 mb-2 flex items-center gap-2">
                                                <Clock size={16} />
                                                Overtime Calculation
                                            </h4>
                                            <p className="text-sm text-slate-600 mb-2">
                                                <strong>OT Amount = OT Hours × Overtime Rate</strong>
                                            </p>
                                            <p className="text-sm text-green-600 font-medium">
                                                Example: 8 hours × Overtime Rate = Overtime Pay
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200">
                                        <h4 className="font-bold text-red-700 mb-2">💰 Final Salary Formula</h4>
                                        <p className="text-sm text-red-600 font-medium">
                                            <strong>Total Salary = Base Salary - Attendance Deductions + Overtime Amount</strong>
                                        </p>
                                        <p className="text-sm text-red-600 mt-2">
                                            <strong>Example:</strong> ₹15,000 - ₹1,500 + ₹1,600 = ₹15,100
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => updateSalarySettings({
                                        guardBaseSalary: settings.guardBaseSalary,
                                        teamBaseSalary: settings.teamBaseSalary,
                                        overtimeRate: settings.overtimeRate
                                    })}
                                    disabled={saving}
                                    className="w-full bg-red-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-red-700 transition-all mt-6 flex items-center justify-center gap-2"
                                >
                                    {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save size={16} />}
                                    Save Salary Settings
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'individual' && (
                        <div className="space-y-6">
                            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-black text-slate-800 uppercase italic">Individual Salary Adjustments</h2>
                                    <button
                                        onClick={() => setShowIndividualForm(!showIndividualForm)}
                                        className="bg-red-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center gap-2 hover:bg-red-700 transition-all"
                                    >
                                        <Plus size={16} />
                                        Add Adjustment
                                    </button>
                                </div>

                                {showIndividualForm && (
                                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 mb-6">
                                        <h3 className="text-lg font-black text-slate-800 uppercase italic mb-4">Add New Adjustment</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Member</label>
                                                <select
                                                    value={individualForm.memberId}
                                                    onChange={(e) => {
                                                        const selected = allMembers.find(m => m._id === e.target.value);
                                                        setIndividualForm({
                                                            ...individualForm,
                                                            memberId: e.target.value,
                                                            memberModel: selected?.memberModel || 'Guard'
                                                        });
                                                    }}
                                                    className="w-full bg-white p-4 rounded-2xl outline-none border-2 border-slate-100 focus:border-slate-900 transition-all"
                                                >
                                                    <option value="">Select a member...</option>
                                                    {allMembers.map(member => (
                                                        <option key={member._id} value={member._id}>
                                                            {member.name} ({member.role}) - {member.memberModel}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Adjusted Salary</label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 font-bold text-lg">₹</span>
                                                    <input
                                                        type="number"
                                                        value={individualForm.adjustedSalary}
                                                        onChange={(e) => setIndividualForm({...individualForm, adjustedSalary: e.target.value})}
                                                        className="w-full bg-white pl-12 pr-4 py-4 rounded-2xl outline-none border-2 border-slate-100 focus:border-slate-900 transition-all"
                                                        placeholder="Enter adjusted salary"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-4">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reason (Optional)</label>
                                            <input
                                                type="text"
                                                value={individualForm.reason}
                                                onChange={(e) => setIndividualForm({...individualForm, reason: e.target.value})}
                                                className="w-full bg-white p-4 rounded-2xl outline-none border-2 border-slate-100 focus:border-slate-900 transition-all"
                                                placeholder="Reason for adjustment"
                                            />
                                        </div>
                                        <div className="flex gap-4 mt-6">
                                            <button
                                                onClick={addIndividualSalary}
                                                disabled={saving}
                                                className="flex-1 bg-green-600 text-white py-3 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 hover:bg-green-700 transition-all"
                                            >
                                                {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <CheckCircle size={16} />}
                                                Save Adjustment
                                            </button>
                                            <button
                                                onClick={() => setShowIndividualForm(false)}
                                                className="px-6 py-3 bg-slate-200 text-slate-600 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-300 transition-all"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <h3 className="text-lg font-black text-slate-800 uppercase italic">Current Adjustments</h3>
                                    {settings?.individualSalaries?.filter(adj => adj.isActive).length === 0 ? (
                                        <p className="text-slate-500 italic">No individual salary adjustments currently active.</p>
                                    ) : (
                                        settings?.individualSalaries?.filter(adj => adj.isActive).map(adjustment => {
                                            const member = allMembers.find(m => m._id === adjustment.memberId);
                                            return (
                                                <div key={adjustment._id} className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h4 className="font-black text-slate-800">{member?.name || 'Unknown Member'}</h4>
                                                            <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                                                                {member?.role} • {adjustment.memberModel}
                                                            </p>
                                                            <p className="text-sm text-slate-600 mt-2">{adjustment.reason || 'No reason provided'}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-2xl font-black text-green-600">₹{adjustment.adjustedSalary.toLocaleString()}</p>
                                                            <button
                                                                onClick={() => removeIndividualSalary(adjustment.memberId, adjustment.memberModel)}
                                                                className="text-red-500 hover:text-red-700 mt-2"
                                                            >
                                                                <X size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                                <h2 className="text-2xl font-black text-slate-800 uppercase italic mb-6">All Member Salaries</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase border-b">
                                            <tr>
                                                <th className="p-6">Member</th>
                                                <th className="p-6">Role</th>
                                                <th className="p-6">Base Salary</th>
                                                <th className="p-6">Adjusted Salary</th>
                                                <th className="p-6">Final Salary</th>
                                                <th className="p-6">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {allMembers.map(member => (
                                                <tr key={member._id} className="hover:bg-slate-50/50">
                                                    <td className="p-6 font-black text-slate-800 text-xs uppercase">{member.name}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">{member.role}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">₹{member.baseSalary.toLocaleString()}</td>
                                                    <td className="p-6 text-xs font-bold text-slate-500">
                                                        {member.adjustedSalary ? `₹${member.adjustedSalary.toLocaleString()}` : '-'}
                                                    </td>
                                                    <td className="p-6 font-black text-green-600 italic">₹{member.finalSalary.toLocaleString()}</td>
                                                    <td className="p-6">
                                                        {member.hasAdjustment ? (
                                                            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase">Adjusted</span>
                                                        ) : (
                                                            <span className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase">Standard</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}





                    {/* Delete Confirmation Modal */}
                    {showDeleteConfirm && (
                        <div className="fixed inset-0 bg-slate-900/60 z-[60] backdrop-blur-sm flex items-center justify-center p-4">
                            <div className="bg-white rounded-[2.5rem] md:rounded-[3rem] p-8 md:p-12 w-full max-w-md shadow-2xl border border-slate-100">
                                <div className="text-center mb-8">
                                    <AlertTriangle className="mx-auto h-16 w-16 text-red-500 mb-4" />
                                    <h2 className="text-3xl font-black uppercase italic text-slate-800">Confirm Deletion</h2>
                                    <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mt-1">
                                        This action cannot be undone
                                    </p>
                                </div>
                                <div className="text-center mb-8">
                                    <p className="text-slate-600 text-sm">
                                        Are you sure you want to remove this salary adjustment? This will revert the member back to their standard salary.
                                    </p>
                                </div>
                                <div className="flex gap-4">
                                    <button
                                        onClick={() => {
                                            setShowDeleteConfirm(false);
                                            setDeleteTarget(null);
                                        }}
                                        className="flex-1 bg-slate-200 text-slate-600 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-300 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={confirmDeleteSalary}
                                        disabled={saving}
                                        className="flex-1 bg-red-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                                    >
                                        {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : null}
                                        Delete Adjustment
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;