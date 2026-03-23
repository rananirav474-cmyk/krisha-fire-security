import React from 'react';
import { Shield, Users, MapPin, ClipboardCheck, Flame, FileText, MessageSquare, LogOut, LayoutDashboard, Briefcase, BarChart3, Receipt, TrendingUp, Settings } from 'lucide-react'; // Added Briefcase icon
import { useNavigate, useLocation } from 'react-router-dom';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const role = localStorage.getItem('userRole') || 'Guest';

  const menuItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={20} />, access: ['Boss', 'HR', 'Employee'], path: '/dashboard' },
//client part
    { name: 'Leads', icon: <TrendingUp size={20} />, access: ['Boss', 'HR', 'Employee'], path: '/leads' },
    { name: 'Client & Sites', icon: <MapPin size={20} />, access: ['Boss', 'HR'], path: '/clients' },
    { name: 'Client Billing', icon: <Receipt size={20} />, access: ['Boss', 'HR'], path: '/client-billing', },
//equipemt part
    { name: 'Inventory', icon: <Flame size={20} />, access: ['Boss', 'HR'], path: '/inventory' },
    { name: 'Fire Equipment', icon: <Flame size={20} />, access: ['Boss', 'HR'], path: '/equipment' },
    { name: 'Equipment Billing', icon: <FileText size={20} />, access: ['Boss'], path: '/billing' },
//guards part
    { name: 'Guard Management', icon: <Users size={20} />, access: ['Boss', 'HR'], path: '/guards' },
    { name: 'Attendance', icon: <ClipboardCheck size={20} />, access: ['Boss', 'HR', 'Employee'], path: '/attendance' },
    { name: 'Salary & Invoices', icon: <FileText size={20} />, access: ['Boss'], path: '/finance' },

    { name: 'Team Management', icon: <Briefcase size={20} />, access: ['Boss', 'HR'], path: '/team' },

    { name: 'Reports', icon: <BarChart3 size={20} />, access: ['Boss', 'HR', 'Employee'], path: '/reports' },

    { name: 'Settings', icon: <Settings size={20} />, access: ['Boss'], path: '/settings' },

    { name: 'Live Chat', icon: <MessageSquare size={20} />, access: ['Boss', 'HR', 'Employee'], path: '/chat' },

  ];

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    navigate('/');
  };

  return (
    <>
      <style>
        {`
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}
      </style>

      <div className="w-64 h-screen bg-slate-900 text-white flex flex-col fixed left-0 top-0 shadow-2xl z-50 border-r border-slate-800">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3 shrink-0">
          <div className="bg-red-600 p-2 rounded-lg">
            <Shield size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tighter text-white uppercase leading-none">Krisha Fire</h1>
            <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest mt-1">Security Service</p>
          </div>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto hide-scrollbar">
          {menuItems.map((item) => {
            if (item.access.includes(role)) {
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.name}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center gap-4 px-6 py-4 transition-all duration-200 font-semibold border-l-4 ${isActive
                    ? 'bg-red-600/10 text-red-500 border-red-600'
                    : 'text-slate-400 border-transparent hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  {item.icon}
                  <span className="text-sm truncate">{item.name}</span>
                </button>
              );
            }
            return null;
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900 shrink-0">
          <div className="bg-slate-800/50 p-3 rounded-xl mb-4 border border-slate-700/50">
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Logged in as</p>
            <p className="text-sm font-bold text-red-500">{role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 text-slate-400 hover:text-white hover:bg-red-600 rounded-lg transition-all duration-200 font-bold text-sm"
          >
            <LogOut size={18} /> Logout System
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;