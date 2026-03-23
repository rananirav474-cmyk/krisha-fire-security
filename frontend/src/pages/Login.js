import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, LogIn, Lock, User, ChevronRight } from 'lucide-react';
import SplashScreen from '../components/SplashScreen';

const Login = () => {

  // ================= STATE =================
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Boss");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const navigate = useNavigate();

  // ================= CLEAR FIELDS ON ROLE CHANGE =================
  const handleRoleChange = (e) => {
    setRole(e.target.value);
    setUsername("");
    setPassword("");
  };

  // ================= LOGIN HANDLER =================
  const handleLogin = (e) => {
    e.preventDefault();

    const accessList = {
      Boss: { u: "boss_krisha", p: "boss789" },
      HR: { u: "hr_krisha", p: "hr456" },
      Employee: { u: "emp_krisha", p: "emp123" }
    };

    const target = accessList[role];

    if (username === target.u && password === target.p) {
      localStorage.setItem('userRole', role);
      setIsLoggingIn(true);

      setTimeout(() => {
        navigate('/dashboard');
      }, 2200);

    } else {
      alert(`Access Denied! Incorrect username or password for ${role} role.`);
    }
  };

  // ================= SPLASH SCREEN =================
  if (isLoggingIn) {
    return <SplashScreen />;
  }

  // ================= UI =================
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-black p-4 sm:p-6">

      {/* Main Container - Responsive rounded corners */}
      <div className="w-full max-w-5xl bg-white/10 backdrop-blur-xl rounded-3xl md:rounded-[3rem] shadow-2xl flex overflow-hidden border border-white/20">

        {/* LEFT SIDE FORM - Responsive padding */}
        <div className="w-full lg:w-1/2 p-6 sm:p-10 md:p-16 flex flex-col justify-center">

          {/* Header */}
          <div className="mb-8 md:mb-10">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-red-600 p-2 rounded-xl shadow-lg shadow-red-500/40">
                <Shield className="text-white" size={24} />
              </div>
              <h2 className="text-slate-400 font-bold tracking-[0.25em] text-[10px] uppercase">
                Krisha Fire Security
              </h2>
            </div>

            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              Login
            </h1>

            <p className="text-slate-400 mt-2 font-medium text-sm md:text-base">
              Access your security admin portal
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5 md:space-y-6" autoComplete="off">

            {/* Role */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1 mb-2 block">
                Access Level
              </label>

              <div className="relative">
                <select
                  value={role}
                  onChange={handleRoleChange}
                  className="w-full p-4 bg-black/40 text-white border border-white/20 rounded-2xl
                  focus:ring-4 focus:ring-red-500/30 focus:border-red-500 outline-none transition-all
                  appearance-none font-semibold text-sm md:text-base"
                >
                  <option value="Boss">Boss (Full Access)</option>
                  <option value="HR">HR Manager</option>
                  <option value="Employee">Employee</option>
                </select>

                <ChevronRight
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 rotate-90"
                  size={18}
                />
              </div>
            </div>

            {/* Username */}
            <div className="group">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1 mb-2 block">
                Identity
              </label>

              <div className="relative">
                <User
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400
                  group-focus-within:text-red-500 transition-colors"
                  size={20}
                />

                <input
                  type="text"
                  autoComplete="off"
                  placeholder="Enter Username"
                  className="w-full pl-12 p-4 bg-black/40 text-white border border-white/20 rounded-2xl
                  focus:ring-4 focus:ring-red-500/30 focus:border-red-500 outline-none transition-all
                  font-medium text-sm md:text-base"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            {/* Password */}
            <div className="group">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1 mb-2 block">
                Security Code
              </label>

              <div className="relative">
                <Lock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400
                  group-focus-within:text-red-500 transition-colors"
                  size={20}
                />

                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="w-full pl-12 p-4 bg-black/40 text-white border border-white/20 rounded-2xl
                  focus:ring-4 focus:ring-red-500/30 focus:border-red-500 outline-none transition-all
                  font-medium text-sm md:text-base"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {/* Button - Responsive padding and font */}
            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 md:py-5
              rounded-2xl md:rounded-[1.5rem] transition-all flex items-center justify-center gap-3
              hover:shadow-xl hover:shadow-red-500/40 active:scale-[0.97] text-sm md:text-base"
            >
              <span className="tracking-wide">Sign In</span>
              <LogIn size={20} />
            </button>

          </form>

          <p className="mt-8 md:mt-12 text-center text-slate-500 text-[10px] md:text-xs font-semibold">
            © 2026 Krisha Fire Security. All Rights Reserved.
          </p>

        </div>

        {/* RIGHT SIDE ILLUSTRATION - Hidden on small/medium screens */}
        <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-slate-900 to-slate-800
        items-center justify-center p-12 relative">

          {/* Glow blobs */}
          <div className="absolute top-20 right-20 w-40 h-40 bg-red-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 left-20 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>

          <div className="relative z-10 text-center">

            <img
              src="/logo.jpg"
              alt="Security"
              className="w-64 xl:w-72 mx-auto drop-shadow-[0_25px_25px_rgba(0,0,0,0.6)]"
            />

            <h3 className="text-xl xl:text-2xl font-black text-red-500 italic uppercase mt-8">
              Secure Terminal
            </h3>

            <p className="text-slate-400 font-bold text-xs xl:text-sm tracking-widest mt-1">
              AUTHORIZED PERSONNEL ONLY
            </p>

          </div>

        </div>

      </div>
    </div>
  );
};

export default Login;