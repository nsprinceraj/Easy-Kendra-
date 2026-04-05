import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Customer } from '../types';
import { 
  Plus, 
  Search, 
  Eye, 
  UserPlus, 
  X, 
  Mail, 
  Phone, 
  MapPin, 
  CreditCard,
  Loader2,
  Filter,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function CustomerPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    pincode: '',
    city: '',
    state: '',
    address: '',
    aadhaar: ''
  });

  const fetchCustomers = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    const path = 'customers';
    try {
      const q = query(collection(db, path), where('createdBy', '==', auth.currentUser.uid));
      const snap = await getDocs(q);
      setCustomers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer)));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSubmitting(true);
    const path = 'customers';
    try {
      await addDoc(collection(db, path), {
        ...formData,
        createdBy: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
      setShowModal(false);
      setFormData({ name: '', mobile: '', email: '', pincode: '', city: '', state: '', address: '', aadhaar: '' });
      fetchCustomers();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.mobile.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Search customers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all shadow-sm"
          />
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl shadow-md shadow-blue-200 transition-all flex items-center justify-center gap-2 whitespace-nowrap text-xs"
        >
          <Plus size={16} />
          <span>Add Customer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {loading ? (
          [1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
          ))
        ) : filteredCustomers.length === 0 ? (
          <div className="bg-white p-12 rounded-[1.5rem] border border-slate-100 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                <Users size={24} />
              </div>
              <p className="text-xs text-slate-500 font-medium">No customers found</p>
            </div>
          </div>
        ) : (
          filteredCustomers.map((customer) => (
            <motion.div
              key={customer.id}
              layoutId={customer.id}
              className="bg-white p-4 rounded-[1.5rem] shadow-sm border border-slate-100 hover:border-blue-200 transition-all group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
                    {customer.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-xs text-slate-800 truncate">{customer.name}</h4>
                      <span className="text-[9px] text-slate-400 font-medium truncate max-w-[120px]">{customer.email}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                      <div className="flex items-center gap-1 text-[9px] text-slate-500">
                        <Phone size={10} className="text-slate-400" />
                        {customer.mobile}
                      </div>
                      <div className="flex items-center gap-1 text-[9px] text-slate-500">
                        <MapPin size={10} className="text-slate-400" />
                        {customer.city}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-1.5 shrink-0">
                  <button 
                    onClick={() => setViewCustomer(customer)}
                    className="p-2 bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-all"
                    title="View Details"
                  >
                    <Eye size={14} />
                  </button>
                  <button 
                    onClick={() => navigate('/create-booking', { state: { customer } })}
                    className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl transition-all"
                    title="Create Booking"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* View Customer Modal */}
      <AnimatePresence>
        {viewCustomer && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewCustomer(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="relative w-full max-w-sm bg-white rounded-[1.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-200">
                    <Users size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Customer Details</h3>
                    <p className="text-[9px] text-slate-500">Full information</p>
                  </div>
                </div>
                <button onClick={() => setViewCustomer(null)} className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Name</p>
                    <p className="text-xs font-bold text-slate-800">{viewCustomer.name}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Mobile</p>
                    <p className="text-xs font-bold text-slate-800">{viewCustomer.mobile}</p>
                  </div>
                  <div className="space-y-1 col-span-2">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Email</p>
                    <p className="text-xs font-bold text-slate-800">{viewCustomer.email}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Aadhaar</p>
                    <p className="text-xs font-bold text-slate-800">{viewCustomer.aadhaar}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">City</p>
                    <p className="text-xs font-bold text-slate-800">{viewCustomer.city}</p>
                  </div>
                  <div className="space-y-1 col-span-2">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Address</p>
                    <p className="text-xs font-medium text-slate-600 leading-relaxed">{viewCustomer.address}</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    navigate('/create-booking', { state: { customer: viewCustomer } });
                    setViewCustomer(null);
                  }}
                  className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl shadow-md shadow-blue-200 flex items-center justify-center gap-2 text-xs mt-2"
                >
                  <Plus size={16} />
                  <span>Create Booking</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Customer Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="relative w-full max-w-lg bg-white rounded-[1.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-200">
                      <UserPlus size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-800">Add Customer</h3>
                      <p className="text-[10px] text-slate-500">Enter details below</p>
                    </div>
                  </div>
                  <button onClick={() => setShowModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleAddCustomer} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Full Name</label>
                      <input 
                        required 
                        value={formData.name} 
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="Name" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Mobile</label>
                      <input 
                        required 
                        value={formData.mobile} 
                        onChange={(e) => setFormData({...formData, mobile: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="Mobile" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Email</label>
                      <input 
                        required 
                        type="email"
                        value={formData.email} 
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="Email" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Aadhaar</label>
                      <input 
                        required 
                        value={formData.aadhaar} 
                        onChange={(e) => setFormData({...formData, aadhaar: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="Aadhaar" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Pincode</label>
                      <input 
                        required 
                        value={formData.pincode} 
                        onChange={(e) => setFormData({...formData, pincode: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="Pincode" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">City</label>
                      <input 
                        required 
                        value={formData.city} 
                        onChange={(e) => setFormData({...formData, city: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="City" 
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Address</label>
                      <textarea 
                        required 
                        value={formData.address} 
                        onChange={(e) => setFormData({...formData, address: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all h-16 resize-none" 
                        placeholder="Full Address" 
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setShowModal(false)} 
                      className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-600 font-bold rounded-xl text-xs"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      disabled={submitting}
                      className="flex-[2] px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-md shadow-blue-200 text-xs flex items-center justify-center gap-2"
                    >
                      {submitting ? <Loader2 className="animate-spin" size={16} /> : 'Submit'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
