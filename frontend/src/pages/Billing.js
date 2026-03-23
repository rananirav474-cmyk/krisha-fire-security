import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { X, ArrowUpRight, CheckCircle, Package, AlertCircle, Loader2, Mail, Menu, History, Receipt } from 'lucide-react';

const Billing = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Inputs
  const [price, setPrice] = useState('');
  const [installCharge, setInstallCharge] = useState('');

  // History
  const [view, setView] = useState("pending");
  const [history, setHistory] = useState([]);

  /* ======================
     FETCH PENDING
  =======================*/
  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/billing/pending');
      setItems(res.data);
      setError(null);
    } catch (err) {
      setError("Could not connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  /* ======================
     FETCH HISTORY
  =======================*/
  const fetchHistory = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/billing/history');
      setHistory(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  useEffect(() => {
    if (view === "history") {
      fetchHistory();
    }
  }, [view]);

  // 1. Add a function to handle the Email Send request
  const handleSendEmail = async (invoiceId) => {
    try {
      const res = await axios.post(`http://localhost:5000/api/billing/send-email/${invoiceId}`);
      alert(res.data.message);
    } catch (err) {
      alert("Email failed to send. Check console.");
      console.error(err);
    }
  };

  /* ======================
     PROCESS BILL
  =======================*/
  const handleProcessBill = async () => {
    if (!price || Number(price) <= 0) {
      return alert("Enter valid price");
    }

    try {
      // 1. Process the invoice
      const res = await axios.post('http://localhost:5000/api/billing/process', {
        equipmentId: selectedItem._id,
        pricePerUnit: Number(price),
        installationCharge: Number(installCharge) || 0,
        // Total calculation logic remains the same
        totalAmount: (Number(price) * (selectedItem.equipmentNeeded || 1)) + (Number(installCharge) || 0)
      });

      const newInvoiceId = res.data._id;

      // 2. UI Cleanup
      setShowModal(false);
      setPrice('');
      setInstallCharge('');
      fetchPending();

      // 3. Optional: Automatically trigger email after processing
      // If you want it to send immediately, uncomment the line below:
      // await axios.post(`http://localhost:5000/api/billing/send-email/${newInvoiceId}`);

      alert("Invoice Generated Successfully!");

    } catch (err) {
      console.error(err);
      alert("Failed to generate invoice");
    }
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

        {/* ✅ FIXED HEADER WRAPPER */}
        <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                <Menu size={20} />
              </button>
              <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                equipment <span className="text-red-600">billing</span>
              </h1>
            </div>

            {/* View Toggle */}
            <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-100 w-full md:w-auto">
              <button
                onClick={() => setView("pending")}
                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${view === 'pending' ? 'bg-red-600 text-white shadow-lg shadow-red-200' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Pending Invoices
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
                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase italic">Ledger Intelligence</p>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                  {view === 'pending' ? 'Generate' : 'Audit'} <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">{view === 'pending' ? 'Client Invoices' : 'Financial Records'}</span>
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

          {/* ERROR */}
          {error && (
            <div className="bg-red-50 border border-red-100 p-4 rounded-2xl mb-6 flex items-center gap-2 text-red-600 font-bold italic">
              <AlertCircle /> {error}
            </div>
          )}

          {/* ======================
           PENDING VIEW
        =======================*/}
          <div className="transition-all duration-300"></div>
          {view === "pending" && (
            <>
              {!loading && items.length === 0 && (
                <div className="bg-white p-20 text-center rounded-3xl">
                  <Package size={40} className="mx-auto text-slate-300" />
                  <p className="mt-4 font-bold text-slate-400">
                    No Pending Items Found
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map(item => (
                  <div key={item._id} className="bg-white p-8 rounded-3xl border">

                    <h3 className="text-xl font-black uppercase">
                      {item.clientName}
                    </h3>

                    <p className="text-slate-400 text-sm mt-1">
                      {item.equipmentName || item.equipmentType} • {item.capacity}
                    </p>

                    {/* ✅ QUANTITY DISPLAY */}
                    <p className="text-slate-500 font-semibold mt-1">
                      Quantity: {item.equipmentNeeded || 1}
                    </p>

                    <button
                      onClick={() => {
                        setSelectedItem(item);
                        setShowModal(true);
                      }}
                      className="w-full mt-6 bg-black text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2"
                    >
                      Create Invoice <ArrowUpRight size={16} />
                    </button>

                  </div>
                ))}
              </div>
            </>
          )}

          {/* ======================
           HISTORY VIEW
        =======================*/}
          {view === "history" && (
            <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  {/* HEADER: Added consistent p-5 to all cells */}
                  <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-[0.2em]">
                    <tr>
                      <th className="p-5">Client Name</th>
                      <th className="p-5">Equipment</th>
                      <th className="p-5 text-center">Qty</th>
                      <th className="p-5">Total Amount</th>
                      <th className="p-5">Billing Date</th>
                      <th className="p-5 text-center">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {history.map((h) => (
                      <tr key={h._id} className="hover:bg-slate-50 transition-colors group">
                        {/* CLIENT: Matching bold style from other modules */}
                        <td className="p-5">
                          <div className="font-black text-slate-800 text-lg uppercase tracking-tighter">
                            {h.clientName}
                          </div>
                        </td>

                        {/* EQUIPMENT: Added a badge-style background */}
                        <td className="p-5">
                          <span className="px-3 py-1 rounded-full text-[10px] font-black bg-red-100 text-red-700 uppercase tracking-widest">
                            {h.equipmentName || h.equipmentType}
                          </span>
                        </td>

                        <td className="p-5 text-center font-bold text-slate-600">
                          {h.quantity}
                        </td>

                        {/* TOTAL: Clean green typography */}
                        <td className="p-5 font-black text-green-600 text-lg">
                          ₹{h.totalAmount}
                        </td>

                        <td className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest">
                          {new Date(h.createdAt).toLocaleDateString('en-GB')}
                        </td>

                        {/* ACTIONS: Fixed the button alignment and sizing */}
                        <td className="p-5">
                          <div className="flex justify-center items-center gap-3">
                            <button
                              onClick={() =>
                                window.open(
                                  `http://localhost:5000/api/billing/invoice/${h._id}`,
                                  "_blank"
                                )
                              }
                              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md shadow-blue-100"
                            >
                              View PDF
                            </button>

                            <button
                              onClick={() => handleSendEmail(h._id)}
                              className="flex-1 bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-red-600 transition-all shadow-md"
                            >
                              <Mail size={14} /> Send Email
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ======================
           MODAL
        =======================*/}
          {showModal && selectedItem && (
            <div className="fixed inset-0 z-[1000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">

              <div className="bg-white p-8 md:p-10 rounded-[2.5rem] w-full max-w-lg relative shadow-2xl animate-in zoom-in-95 duration-200">

                <button
                  onClick={() => setShowModal(false)}
                  className="absolute top-5 right-5 text-gray-400"
                >
                  <X />
                </button>

                <h2 className="text-2xl font-black mb-6">
                  Process Bill
                </h2>

                <p className="mb-1 font-bold">{selectedItem.clientName}</p>

                {/* ✅ QUANTITY IN MODAL */}
                <p className="mb-4 text-slate-500 font-semibold">
                  Quantity: {selectedItem.equipmentNeeded || 1}
                </p>

                <input
                  type="number"
                  placeholder="Price Per Unit"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  className="w-full border p-3 rounded mb-4"
                />

                <input
                  type="number"
                  placeholder="Installation Charge"
                  value={installCharge}
                  onChange={e => setInstallCharge(e.target.value)}
                  className="w-full border p-3 rounded mb-6"
                />

                {/* ✅ CORRECT TOTAL */}
                <p className="text-xl font-black mb-6">
                  Total: ₹{
                    (Number(price || 0) *
                      (selectedItem.equipmentNeeded || 1)) +
                    Number(installCharge || 0)
                  }
                </p>

                <button
                  onClick={handleProcessBill}
                  className="w-full bg-red-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  Confirm <CheckCircle size={18} />
                </button>

              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Billing;