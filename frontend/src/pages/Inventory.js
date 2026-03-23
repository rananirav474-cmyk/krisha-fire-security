import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Plus, History, Truck, IndianRupee, Menu, X, Edit3, Trash2 } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const Inventory = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [stock, setStock] = useState([]);
    const [masterItems, setMasterItems] = useState([]);
    const [searchStock, setSearchStock] = useState('');
    const [sortStock, setSortStock] = useState('');
    const [formData, setFormData] = useState({
        masterItemId: '',
        stockQuantity: '',
        purchasePricePerUnit: '',
        vendorName: ''
    });
    const [newMaster, setNewMaster] = useState({
        name: '',
        category: '',
        capacity: '',
        sellingPrice: '',
        imageUrl: '',
        vendorName: ''
    });
    const [editingMasterId, setEditingMasterId] = useState(null);

    const [equipmentInvoices, setEquipmentInvoices] = useState([]);

    const fetchStock = async () => {
        try {
            let url = 'http://localhost:5000/api/inventory';
            const params = [];
            if (searchStock) params.push(`search=${encodeURIComponent(searchStock)}`);
            if (sortStock === 'stockQuantity') params.push('sort=stockQuantity');
            if (params.length) url += '?' + params.join('&');
            const res = await axios.get(url);
            setStock(res.data || []);
        } catch (err) {
            console.error("Error fetching stock:", err);
        }
    };

    const fetchMasterItems = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/master-items');
            setMasterItems(res.data || []);
        } catch (err) {
            console.error("Error fetching master items:", err);
        }
    };

    const handleAddStock = async (e) => {
        e.preventDefault();
        
        // Validate that an item is selected
        if (!formData.masterItemId) {
            alert("Please select an item from the master library");
            return;
        }

        try {
            const payload = {
                masterItemId: formData.masterItemId,
                stockQuantity: Number(formData.stockQuantity),
                purchasePricePerUnit: Number(formData.purchasePricePerUnit),
                vendorName: formData.vendorName
            };

            await axios.post('http://localhost:5000/api/inventory/add', payload);

            setFormData({
                masterItemId: masterItems.length ? masterItems[0]._id : '',
                stockQuantity: '',
                purchasePricePerUnit: '',
                vendorName: ''
            });

            fetchStock();
            alert("Stock updated successfully!");
        } catch (err) {
            console.error("Stock Update Error:", err);
            alert("Error updating stock: " + (err.response?.data?.message || err.message));
        }
    };

    const fetchEquipmentInvoices = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/equipment-invoices');
            setEquipmentInvoices(res.data || []);
        } catch (err) {
            console.error("Error fetching equipment invoices:", err);
        }
    };

    useEffect(() => {
        fetchStock();
        fetchMasterItems();
        fetchEquipmentInvoices();
    }, []);

    // re-fetch when filters change
    useEffect(() => {
        fetchStock();
    }, [searchStock, sortStock]);

    /* =========================
       SAFE HISTORY GENERATION
       ========================= */

    const allPurchaseHistory = [];

    stock.forEach(item => {
        if (item.purchaseHistory && Array.isArray(item.purchaseHistory)) {
            item.purchaseHistory.forEach((history, index) => {
                allPurchaseHistory.push({
                    ...history,
                    displayItemName: item.masterItem ? item.masterItem.name : item.itemName,
                    uniqueKey: `${item._id}-${index}`
                });
            });
        }
    });

    // Sort newest first
    allPurchaseHistory.sort(
        (a, b) => new Date(b.purchaseDate) - new Date(a.purchaseDate)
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

            {/* 2. Main Content Area */}
            <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

                {/* ✅ FIXED HEADER WRAPPER - Stays at the top */}
                <div className="sticky top-0 z-40 bg-[#f8fafc] p-4 md:p-8 lg:p-10 pb-0 shrink-0">
                    <div className="flex items-center gap-4 mb-8">
                        <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg shadow-lg">
                            <Menu size={20} />
                        </button>
                        <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                            Inventory <span className="text-red-600">MANAGMENT</span>
                        </h1>
                    </div>

                    {/* Designer Welcome/Status Header */}
                    <header className="relative mb-6 bg-white p-6 md:p-10 rounded-[2rem] shadow-xl border border-white overflow-hidden">
                        <div className="relative z-10 flex justify-between items-end">
                            <div>
                                <p className="text-red-600 font-bold tracking-[0.3em] text-[10px] md:text-xs mb-3 uppercase">Warehouse Live</p>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                    Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">Stock & Purchase</span>
                                </h2>
                            </div>
                            <div className="hidden sm:block text-right">
                                <Package className="text-slate-100 absolute -right-4 -top-4" size={120} />
                            </div>
                        </div>
                    </header>
                </div>

                {/* ✅ SCROLLABLE BODY AREA - Only form and table scroll */}
                <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 pb-10 scrollbar-hide">

                    {/* ================= ADD NEW MASTER ITEM ================= */}
                    <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 mb-10">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-800">
                            <Plus size={22} className="text-red-600" /> Add New Item to Master Library
                        </h2>

                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            try {
                                if (editingMasterId) {
                                    await axios.put(`http://localhost:5000/api/master-items/${editingMasterId}`, newMaster);
                                    alert('Master item updated');
                                } else {
                                    await axios.post('http://localhost:5000/api/master-items', newMaster);
                                    alert("Master item added!");
                                }
                                setNewMaster({ name: '', category: '', capacity: '', sellingPrice: '', imageUrl: '', vendorName: '' });
                                setEditingMasterId(null);
                                fetchMasterItems();
                                fetchStock(); // Also fetch stock to show the new item with 0 stock
                            } catch (err) {
                                alert("Error saving master item");
                            }
                        }} className="grid grid-cols-1 md:grid-cols-4 gap-4">

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">ITEM NAME</label>
                                <input
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    placeholder="e.g., ABC Extinguisher"
                                    value={newMaster.name}
                                    onChange={e => setNewMaster({ ...newMaster, name: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">CATEGORY</label>
                                <input
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    placeholder="e.g., Fire Safety Equipment"
                                    value={newMaster.category}
                                    onChange={e => setNewMaster({ ...newMaster, category: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">CAPACITY</label>
                                <input
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    placeholder="e.g., 4kg"
                                    value={newMaster.capacity}
                                    onChange={e => setNewMaster({ ...newMaster, capacity: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">SELLING PRICE</label>
                                <div className="relative">
                                    <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="w-full border-none bg-slate-100 p-4 pl-10 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                        placeholder="Our price"
                                        value={newMaster.sellingPrice}
                                        onChange={e => setNewMaster({ ...newMaster, sellingPrice: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">IMAGE</label>
                                <div className="space-y-2">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="w-full border-none bg-slate-100 p-2 rounded-xl font-bold focus:ring-2 ring-red-500 transition-all text-sm"
                                        onChange={async (e) => {
                                            const file = e.target.files[0];
                                            if (file) {
                                                const formData = new FormData();
                                                formData.append('image', file);
                                                try {
                                                    const res = await axios.post('http://localhost:5000/api/master-items/upload-image', formData, {
                                                        headers: { 'Content-Type': 'multipart/form-data' }
                                                    });
                                                    setNewMaster({ ...newMaster, imageUrl: res.data.imageUrl });
                                                } catch (err) {
                                                    alert('Image upload failed');
                                                }
                                            }
                                        }}
                                    />
                                    <input
                                        className="w-full border-none bg-slate-100 p-2 rounded-xl font-bold focus:ring-2 ring-red-500 transition-all text-sm"
                                        placeholder="Or enter image URL"
                                        value={newMaster.imageUrl}
                                        onChange={e => setNewMaster({ ...newMaster, imageUrl: e.target.value })}
                                    />
                                    {newMaster.imageUrl && (
                                        <img
                                            src={newMaster.imageUrl}
                                            alt="preview"
                                            className="h-24 mt-2 object-contain rounded-lg"
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">VENDOR NAME</label>
                                <input
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    placeholder="Supplier name"
                                    value={newMaster.vendorName}
                                    onChange={e => setNewMaster({ ...newMaster, vendorName: e.target.value })}
                                />
                            </div>

                            <div className="sm:col-span-2 lg:col-span-1 flex flex-col gap-2">
                                <button type="submit" className="w-full bg-red-600 hover:bg-slate-900 text-white p-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2 mt-5 lg:mt-5">
                                    {editingMasterId ? 'UPDATE ITEM' : <><Plus size={20} /> ADD TO LIBRARY</>}
                                </button>
                                {editingMasterId && (
                                    <button type="button" onClick={() => {
                                        setEditingMasterId(null);
                                        setNewMaster({ name: '', category: '', capacity: '', sellingPrice: '', imageUrl: '', vendorName: '' });
                                    }} className="w-full text-center text-slate-600 underline mt-1">
                                        Cancel edit
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    {/* ================= MASTER ITEMS CATALOG ================= */}
                    <div className="mb-10">
                        <h2 className="text-2xl font-black mb-4">Sales Catalog</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {masterItems.map(item => (
                                <div key={item._id} className="bg-white p-6 rounded-[2rem] shadow hover:shadow-lg transition-all relative">
                                    <div className="flex justify-center mb-4">
                                        {item.imageUrl ? (
                                            <img src={item.imageUrl} alt={item.name} className="h-28 w-28 object-contain rounded-lg" />
                                        ) : (
                                            <Package className="text-red-600" size={48} />
                                        )}
                                    </div>
                                    <h3 className="font-bold text-lg text-slate-800 uppercase text-center">{item.name}</h3>
                                    <p className="text-sm text-slate-500 text-center italic">{item.category}{item.capacity ? ` • ${item.capacity}` : ''}</p>
                                    <p className="text-2xl font-black text-slate-900 mt-2 text-center">
                                        ₹{item.sellingPrice}
                                    </p>
                                    <div className="flex justify-center gap-2 mt-4">
                                        <button onClick={() => {
                                            setEditingMasterId(item._id);
                                            setNewMaster({
                                                name: item.name,
                                                category: item.category,
                                                capacity: item.capacity || '',
                                                sellingPrice: item.sellingPrice || '',
                                                imageUrl: item.imageUrl || '',
                                                vendorName: item.vendorName || ''
                                            });
                                            window.scrollTo(0, 0);
                                        }} className="p-2 text-blue-600 hover:bg-blue-100 rounded-full">
                                            <Edit3 size={18} />
                                        </button>
                                        <button onClick={async () => {
                                            if (window.confirm('Delete this master item? All associated stock will be removed.')) {
                                                await axios.delete(`http://localhost:5000/api/master-items/${item._id}`);
                                                fetchMasterItems();
                                                fetchStock();
                                            }
                                        }} className="p-2 text-red-600 hover:bg-red-100 rounded-full">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ================= PURCHASE ENTRY ================= */}
                    <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 mb-10">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-800">
                            <Truck size={22} className="text-red-600" /> Update Stock (From Master Library)
                        </h2>

                        <form onSubmit={handleAddStock} className="grid grid-cols-1 md:grid-cols-5 gap-4">

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">ITEM (Master Library)</label>
                                <select
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    value={formData.masterItemId}
                                    onChange={e => setFormData({ ...formData, masterItemId: e.target.value })}
                                    required
                                >
                                    <option value="">-- select item --</option>
                                    {masterItems.map(it => (
                                        <option key={it._id} value={it._id}>{it.name} {it.capacity ? `(${it.capacity})` : ''} - {it.category}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">VENDOR / FACTORY</label>
                                <input
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    placeholder="Enter Vendor Name"
                                    value={formData.vendorName}
                                    onChange={e => setFormData({ ...formData, vendorName: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">QUANTITY</label>
                                <input
                                    type="number"
                                    className="w-full border-none bg-slate-100 p-4 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                    placeholder="Qty"
                                    value={formData.stockQuantity}
                                    onChange={e => setFormData({ ...formData, stockQuantity: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 ml-2">PRICE PER UNIT</label>
                                <div className="relative">
                                    <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="number"
                                        className="w-full border-none bg-slate-100 p-4 pl-10 rounded-2xl font-bold focus:ring-2 ring-red-500 transition-all"
                                        placeholder="Amount"
                                        value={formData.purchasePricePerUnit}
                                        onChange={e => setFormData({ ...formData, purchasePricePerUnit: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <button type="submit" className="sm:col-span-2 lg:col-span-1 bg-slate-900 hover:bg-red-600 text-white p-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2 mt-5 lg:mt-5">
                                <Plus size={20} /> UPDATE STOCK
                            </button>
                        </form>
                    </div>

                    {/* ================= LIVE STOCK ================= */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
                        <h2 className="text-2xl font-black flex items-center gap-2">
                            <Package className="text-red-600" /> LIVE STOCK LEVELS
                        </h2>
                        <div className="flex items-center gap-4 mt-4 sm:mt-0">
                            <input
                                type="text"
                                className="border border-slate-300 rounded-lg p-2 w-48"
                                placeholder="Search stock..."
                                value={searchStock}
                                onChange={e => setSearchStock(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') fetchStock(); }}
                            />
                            <button
                                className="px-3 py-2 bg-slate-200 rounded-lg text-sm"
                                onClick={() => {
                                    setSortStock(prev => prev === 'stockQuantity' ? '' : 'stockQuantity');
                                }}
                            >
                                {sortStock === 'stockQuantity' ? 'Unsort' : 'Sort by Qty'}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                        {stock.map(item => (
                            <div key={item._id} className="bg-white p-6 rounded-[2rem] border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
                                {/* image or default icon */}
                                <div className="flex justify-center mb-4">
                                    {item.masterItem && item.masterItem.imageUrl ? (
                                        <img
                                            src={item.masterItem.imageUrl}
                                            alt={item.masterItem.name}
                                            className="h-32 w-32 object-contain rounded-lg"
                                            onClick={e => e.stopPropagation()}
                                            style={{ cursor: 'default' }}
                                        />
                                    ) : (
                                        <Package className="text-red-600" size={48} />
                                    )}
                                </div>

                                <h3 className="font-bold text-slate-500 text-sm uppercase tracking-wider">{item.masterItem ? item.masterItem.name : item.itemName}</h3>
                                {item.masterItem && (
                                    <p className="text-xs text-slate-400 italic">
                                        {item.masterItem.category}{item.masterItem.capacity ? ` • ${item.masterItem.capacity}` : ''}
                                    </p>
                                )}

                                <p className="text-4xl font-black text-slate-900">{item.stockQuantity}</p>

                                {item.masterItem && (
                                    <div className="mt-2 text-sm text-slate-600 space-y-1">
                                        <div>Selling ₹{item.masterItem.sellingPrice}</div>
                                        {item.purchaseHistory && item.purchaseHistory.length > 0 && (
                                            <div>Last bought ₹{item.purchaseHistory[item.purchaseHistory.length-1].purchasePricePerUnit}</div>
                                        )}
                                        {typeof item.potentialProfit !== 'undefined' && (
                                            <div className="font-bold">Profit ₹{item.potentialProfit}</div>
                                        )}
                                        {item.masterItem.vendorName && (
                                            <div>Vendor: {item.masterItem.vendorName}</div>
                                        )}
                                    </div>
                                )}

                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase block mt-4 text-center ${item.stockQuantity < 5 ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"}`}>
                                    {item.stockQuantity < 5 ? "Low Stock" : "In Stock"}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* ================= PURCHASE HISTORY ================= */}
                    <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
                        <History className="text-red-600" /> RECENT PURCHASE HISTORY
                    </h2>

                    <div className="bg-white rounded-[2.5rem] shadow-xl border overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[800px]">
                                <thead>
                                    <tr className="bg-slate-900 text-white">
                                        <th className="p-5 font-bold uppercase text-xs">Date</th>
                                        <th className="p-5 font-bold uppercase text-xs">Item</th>
                                        <th className="p-5 font-bold uppercase text-xs">Vendor</th>
                                        <th className="p-5 font-bold uppercase text-xs">Quantity</th>
                                        <th className="p-5 font-bold uppercase text-xs">Price/Unit</th>
                                        <th className="p-5 font-bold uppercase text-xs">Total Bill</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allPurchaseHistory.length > 0 ? (
                                        allPurchaseHistory.map(record => (
                                            <tr key={record.uniqueKey} className="border-b hover:bg-slate-50 transition-colors">
                                                <td className="p-5 font-bold text-slate-600">
                                                    {new Date(record.purchaseDate).toLocaleDateString('en-GB')}
                                                </td>
                                                <td className="p-5 font-black text-slate-900">
                                                    {record.displayItemName}
                                                </td>
                                                <td className="p-5">
                                                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg font-bold text-sm uppercase">
                                                        {record.vendorName}
                                                    </span>
                                                </td>
                                                <td className="p-5 font-black text-slate-700">
                                                    {record.quantityBought}
                                                </td>
                                                <td className="p-5 font-bold text-slate-600">
                                                    ₹{record.purchasePricePerUnit}
                                                </td>
                                                <td className="p-5">
                                                    <span className="text-green-600 font-black">
                                                        ₹{record.totalPurchaseAmount}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="6" className="p-10 text-center text-slate-400 italic">
                                                No Purchase History Found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* ================= SOLD ITEMS (EQUIPMENT INVOICES) ================= */}
                    <br></br>
                    <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
                        <Truck className="text-emerald-600" /> Sold Equipment Records
                    </h2>

                    <div className="bg-white rounded-[2.5rem] shadow-xl border overflow-hidden mb-10">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[900px]">
                                <thead>
                                    <tr className="bg-emerald-600 text-white">
                                        <th className="p-5 font-bold uppercase text-xs">Date</th>
                                        <th className="p-5 font-bold uppercase text-xs">Client</th>
                                        <th className="p-5 font-bold uppercase text-xs">Equipment</th>
                                        <th className="p-5 font-bold uppercase text-xs">Qty</th>
                                        <th className="p-5 font-bold uppercase text-xs">Unit Price</th>
                                        <th className="p-5 font-bold uppercase text-xs">Installation</th>
                                        <th className="p-5 font-bold uppercase text-xs">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {equipmentInvoices.length > 0 ? (
                                        equipmentInvoices.map(inv => (
                                            <tr key={inv._id} className="border-b hover:bg-slate-50 transition-colors">
                                                <td className="p-5 font-bold text-slate-600">
                                                    {new Date(inv.billingDate).toLocaleDateString('en-GB')}
                                                </td>
                                                <td className="p-5 font-black text-slate-900">
                                                    {inv.clientName || 'N/A'}
                                                </td>
                                                <td className="p-5 font-bold text-slate-700">
                                                    {inv.equipmentType || inv.equipmentId?.name || 'Unknown'}
                                                </td>
                                                <td className="p-5 font-black text-slate-700">
                                                    {inv.quantity}
                                                </td>
                                                <td className="p-5 font-bold text-slate-600">
                                                    ₹{inv.pricePerUnit}
                                                </td>
                                                <td className="p-5 font-bold text-slate-600">
                                                    ₹{inv.installationCharge || 0}
                                                </td>
                                                <td className="p-5">
                                                    <span className="text-green-600 font-black">
                                                        ₹{inv.totalAmount}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="7" className="p-10 text-center text-slate-400 italic">
                                                No sold equipment records found.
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

export default Inventory;
