import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard'; 
import Chat from './pages/Chat';
import ClientModule from './pages/ClientModule';
import FireEquipment from './pages/FireEquipment';
import GuardManagement from './pages/GuardManagement';
import AttendanceManagement from './pages/AttendanceManagement';
import Finance from './pages/Finance';
import TeamManagement from './pages/TeamManagement';
import Billing from './pages/Billing';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import ClientBilling from './pages/ClientBilling';
import LeadManagement from './pages/LeadManagement';
import SettingsPage from './pages/SettingsPage';
import NotificationManager from './components/NotificationManager';

function App() {
  return (
    <Router>
      <NotificationManager />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/clients" element={<ClientModule />} />
        <Route path="/equipment" element={<FireEquipment />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/guards" element={<GuardManagement />} />
        <Route path="/attendance" element={<AttendanceManagement />} />
        <Route path="/finance" element={<Finance />} />
        <Route path="/team" element={<TeamManagement />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/client-billing" element={<ClientBilling />} />
        <Route path="/leads" element={<LeadManagement />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </Router>
  );
}
export default App;
