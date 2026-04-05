import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, getDoc, updateDoc, orderBy, limit, where, deleteDoc, addDoc, arrayUnion, onSnapshot } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, Booking, Customer, ReferralCommission, Service, ServiceRequest } from '../types';
import { 
  Users, 
  User as UserIcon,
  Briefcase, 
  TrendingUp, 
  ShieldCheck, 
  Search, 
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  ArrowLeft,
  ChevronRight,
  MoreVertical,
  Download,
  UserPlus,
  DollarSign,
  Trash2,
  MessageSquare,
  Plus,
  FileText,
  Send,
  AlertCircle,
  Settings,
  Layers,
  Calendar,
  CreditCard,
  MapPin,
  Phone,
  Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { cn, formatDate } from '../lib/utils';
import { SERVICES as INITIAL_SERVICES } from '../constants/services';

type Tab = 'users' | 'bookings' | 'customers' | 'commissions' | 'services' | 'requests';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [commissions, setCommissions] = useState<ReferralCommission[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);

  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceForm, setServiceForm] = useState({
    category: '',
    name: '',
    price: 0,
    requiredDocuments: ''
  });

  const [replyText, setReplyText] = useState<{ [id: string]: string }>({});

  const [stats, setStats] = useState({
    totalUsers: 0,
    verifiedUsers: 0,
    totalBookings: 0,
    totalRevenue: 0,
    pendingCommissions: 0,
    openRequests: 0
  });

  useEffect(() => {
    const checkAdmin = async () => {
      if (!auth.currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      const profile = userDoc.data() as UserProfile;
      
      // Auto-upgrade the primary admin
      if (auth.currentUser.email === 'princeraj3389@gmail.com' && profile?.role !== 'admin') {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), { role: 'admin' });
        fetchAllData();
      } else if (profile?.role === 'admin' || auth.currentUser.email === 'princeraj3389@gmail.com') {
        fetchAllData();
      } else {
        navigate('/dashboard');
      }
    };
    checkAdmin();
  }, [navigate]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const fetchCollection = async (name: string) => {
        try {
          const snap = await getDocs(collection(db, name));
          return { data: snap.docs.map(doc => ({ id: doc.id, ...doc.data() })), success: true };
        } catch (e) {
          console.error(`Error fetching ${name}:`, e);
          return { data: [], success: false };
        }
      };

      const [usersRes, bookingsRes, customersRes, commissionsRes, servicesRes, requestsRes] = await Promise.all([
        fetchCollection('users'),
        fetchCollection('bookings'),
        fetchCollection('customers'),
        fetchCollection('commissions'),
        fetchCollection('services'),
        fetchCollection('requests')
      ]);

      // Sort in memory
      const sortByDate = (a: any, b: any) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      };

      const allUsers = (usersRes.data as any[]).sort(sortByDate) as UserProfile[];
      const allBookings = (bookingsRes.data as any[]).sort(sortByDate) as Booking[];
      const allCustomers = (customersRes.data as any[]).sort(sortByDate) as Customer[];
      const allCommissions = (commissionsRes.data as any[]).sort(sortByDate) as ReferralCommission[];
      const allRequests = (requestsRes.data as any[]).sort(sortByDate) as ServiceRequest[];
      let allServices = (servicesRes.data as any[]).sort((a, b) => a.category.localeCompare(b.category)) as Service[];

      // Seed services if empty AND fetch was successful
      if (servicesRes.success && allServices.length === 0) {
        for (const s of INITIAL_SERVICES) {
          await addDoc(collection(db, 'services'), s);
        }
        const snap = await getDocs(collection(db, 'services'));
        allServices = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)).sort((a, b) => a.category.localeCompare(b.category));
      }

      setUsers(allUsers);
      setBookings(allBookings);
      setCustomers(allCustomers);
      setCommissions(allCommissions);
      setServices(allServices);
      setRequests(allRequests);

      setStats({
        totalUsers: allUsers.length,
        verifiedUsers: allUsers.filter(u => u.isVerified).length,
        totalBookings: allBookings.length,
        totalRevenue: allBookings.reduce((sum, b) => sum + (b.price || 0), 0),
        pendingCommissions: allCommissions.filter(c => c.status === 'pending').reduce((sum, c) => sum + c.amount, 0),
        openRequests: allRequests.filter(r => r.status === 'open').length
      });

    } catch (error) {
      console.error("Admin fetch error:", error);
      handleFirestoreError(error, OperationType.GET, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (collectionName: string, id: string) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await deleteDoc(doc(db, collectionName, id));
      // Update local state
      if (collectionName === 'users') setUsers(prev => prev.filter(u => u.uid !== id));
      if (collectionName === 'bookings') setBookings(prev => prev.filter(b => b.id !== id));
      if (collectionName === 'customers') setCustomers(prev => prev.filter(c => c.id !== id));
      if (collectionName === 'services') setServices(prev => prev.filter(s => s.id !== id));
      if (collectionName === 'requests') setRequests(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
    }
  };

  const handleVerifyUser = async (uid: string, status: boolean) => {
    try {
      await updateDoc(doc(db, 'users', uid), { isVerified: status });
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, isVerified: status } : u));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleUpdateBookingStatus = async (id: string, newStatus: Booking['status']) => {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return;

    // 1 & 2 & 4: If status is cancelled (user/admin) or completed (pending), it's frozen
    const frozenStatuses: Booking['status'][] = ['cancelled_customer', 'cancelled_company', 'pending'];
    if (frozenStatuses.includes(booking.status)) {
      return;
    }

    // 3: No backward status selection
    const statusOrder: Booking['status'][] = ['created', 'processing', 'pending'];
    const currentIndex = statusOrder.indexOf(booking.status);
    const newIndex = statusOrder.indexOf(newStatus);

    if (currentIndex !== -1 && newIndex !== -1 && newIndex < currentIndex) {
      return;
    }

    try {
      await updateDoc(doc(db, 'bookings', id), { status: newStatus, updatedAt: new Date().toISOString() });
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
    }
  };

  const handleUpdateService = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...serviceForm,
      requiredDocuments: serviceForm.requiredDocuments.split(',').map(d => d.trim()).filter(d => d)
    };

    try {
      if (editingService) {
        await updateDoc(doc(db, 'services', editingService.id), data);
        setServices(prev => prev.map(s => s.id === editingService.id ? { ...s, ...data } : s));
      } else {
        const docRef = await addDoc(collection(db, 'services'), data);
        setServices(prev => [...prev, { id: docRef.id, ...data } as Service]);
      }
      setShowServiceModal(false);
      setEditingService(null);
      setServiceForm({ category: '', name: '', price: 0, requiredDocuments: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'services');
    }
  };

  const handleReplyRequest = async (requestId: string) => {
    const text = replyText[requestId];
    if (!text?.trim()) return;

    try {
      await updateDoc(doc(db, 'requests', requestId), {
        comments: arrayUnion({
          text,
          author: 'Admin',
          timestamp: new Date().toISOString()
        }),
        status: 'in-progress'
      });
      setRequests(prev => prev.map(r => r.id === requestId ? { 
        ...r, 
        status: 'in-progress',
        comments: [...r.comments, { text, author: 'Admin', timestamp: new Date().toISOString() }]
      } : r));
      setReplyText({ ...replyText, [requestId]: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${requestId}`);
    }
  };

  const handleCloseRequest = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'requests', requestId), { status: 'closed' });
      setRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'closed' } : r));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${requestId}`);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.mobile.includes(searchTerm)
  );

  const filteredBookings = bookings.filter(b => 
    b.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.serviceName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredRequests = requests.filter(r => 
    r.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredServices = services.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className={cn("p-2 rounded-xl", color)}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{title}</p>
      <h3 className="text-lg font-black text-slate-800 mt-0.5">{value}</h3>
    </div>
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Admin Control Panel</h1>
          <p className="text-slate-500 text-xs">Manage users, bookings, and system operations.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search everything..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500/20 transition-all w-full md:w-64"
            />
          </div>
          <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-blue-600 transition-colors">
            <Filter size={18} />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Users" value={stats.totalUsers} icon={Users} color="bg-blue-600" />
        <StatCard title="Verified" value={stats.verifiedUsers} icon={ShieldCheck} color="bg-emerald-600" />
        <StatCard title="Bookings" value={stats.totalBookings} icon={Briefcase} color="bg-indigo-600" />
        <StatCard title="Revenue" value={`₹${stats.totalRevenue}`} icon={TrendingUp} color="bg-blue-700" />
        <StatCard title="Open Requests" value={stats.openRequests} icon={MessageSquare} color="bg-amber-600" />
        <StatCard title="Pending Comm." value={`₹${stats.pendingCommissions}`} icon={DollarSign} color="bg-rose-600" />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit overflow-x-auto max-w-full no-scrollbar">
        {(['users', 'bookings', 'customers', 'commissions', 'services', 'requests'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all whitespace-nowrap",
              activeTab === tab ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[400px]">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-xs text-slate-500 font-medium">Synchronizing system data...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {activeTab === 'users' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">User</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredUsers.map((user) => (
                    <tr key={user.uid} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden border-2 border-white shadow-sm">
                            {user.photoURL ? (
                              <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-600 font-bold text-sm">
                                {user.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">{user.name}</p>
                            <p className="text-[9px] text-slate-500">ID: {(user.uid || (user as any).id || '').substring(0, 8)}...</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[10px] font-medium text-slate-600">{user.email}</p>
                        <p className="text-[10px] font-medium text-slate-600">{user.mobile}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest",
                          user.isVerified ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
                        )}>
                          {user.isVerified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleVerifyUser(user.uid || (user as any).id, !user.isVerified)}
                            className={cn(
                              "p-2 rounded-lg transition-colors",
                              user.isVerified ? "text-rose-600 hover:bg-rose-50" : "text-emerald-600 hover:bg-emerald-50"
                            )}
                            title={user.isVerified ? "Unverify User" : "Verify User"}
                          >
                            {user.isVerified ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
                          </button>
                          <button 
                            onClick={() => handleDelete('users', user.uid || (user as any).id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'bookings' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Service</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-xs font-bold text-slate-800">{booking.customerName}</p>
                        <p className="text-[9px] text-slate-500">{new Date(booking.createdAt).toLocaleDateString()}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-xs font-bold text-slate-800">{booking.serviceName}</p>
                        <p className="text-[10px] text-blue-600 font-bold">₹{booking.price}</p>
                      </td>
                      <td className="px-6 py-4">
                        <select 
                          value={booking.status}
                          disabled={['pending', 'cancelled_customer', 'cancelled_company'].includes(booking.status)}
                          onChange={(e) => handleUpdateBookingStatus(booking.id, e.target.value as Booking['status'])}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[8px] font-bold uppercase tracking-widest outline-none border-none cursor-pointer disabled:cursor-not-allowed",
                            booking.status === 'pending' ? "bg-emerald-100 text-emerald-600" :
                            booking.status === 'processing' ? "bg-blue-100 text-blue-600" :
                            booking.status === 'cancelled_company' ? "bg-rose-100 text-rose-600" : "bg-amber-100 text-amber-600"
                          )}
                        >
                          <option value="created" disabled={['processing', 'pending'].includes(booking.status)}>Created</option>
                          <option value="processing" disabled={['pending'].includes(booking.status)}>Processing</option>
                          <option value="pending">Completed</option>
                          <option value="cancelled_customer">Cancelled (User)</option>
                          <option value="cancelled_company">Cancelled (Admin)</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => {
                              setSelectedBooking(booking);
                              setShowDetailsModal(true);
                            }}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye size={16} />
                          </button>
                          {booking.documents?.length > 0 && (
                            <button 
                              onClick={() => {
                                setSelectedBooking(booking);
                                setShowDocsModal(true);
                              }}
                              className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="View Documents"
                            >
                              <FileText size={16} />
                            </button>
                          )}
                          <button 
                            onClick={() => handleDelete('bookings', booking.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'customers' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Created By</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-xs font-bold text-slate-800">{customer.name}</p>
                        <p className="text-[9px] text-slate-500">{customer.city}, {customer.state}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[10px] font-medium text-slate-600">{customer.email}</p>
                        <p className="text-[10px] font-medium text-slate-600">{customer.mobile}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[10px] font-medium text-slate-600">{customer.createdBy.substring(0, 8)}...</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleDelete('customers', customer.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'services' && (
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-sm font-bold text-slate-800">Service List</h3>
                  <button 
                    onClick={() => {
                      setEditingService(null);
                      setServiceForm({ category: '', name: '', price: 0, requiredDocuments: '' });
                      setShowServiceModal(true);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white text-[10px] font-bold rounded-xl flex items-center gap-2 shadow-md shadow-blue-200"
                  >
                    <Plus size={14} />
                    Add Service
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredServices.map((service) => (
                    <div key={service.id} className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-[8px] font-bold rounded-full uppercase tracking-widest">
                            {service.category}
                          </span>
                          <span className="text-xs font-black text-slate-800">₹{service.price}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 mb-2">{service.name}</h4>
                        <div className="flex flex-wrap gap-1 mb-4">
                          {service.requiredDocuments.map((doc, idx) => (
                            <span key={idx} className="px-1.5 py-0.5 bg-white border border-slate-200 text-[7px] text-slate-500 rounded-md">
                              {doc}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            setEditingService(service);
                            setServiceForm({
                              category: service.category,
                              name: service.name,
                              price: service.price,
                              requiredDocuments: service.requiredDocuments.join(', ')
                            });
                            setShowServiceModal(true);
                          }}
                          className="flex-1 py-1.5 bg-white border border-slate-200 text-slate-600 text-[9px] font-bold rounded-lg hover:bg-slate-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDelete('services', service.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="divide-y divide-slate-50">
                {filteredRequests.map((request) => (
                  <div key={request.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                    <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[8px] font-bold rounded-full uppercase tracking-widest">
                            {request.type}
                          </span>
                          <select 
                            value={request.status}
                            onChange={(e) => {
                              if (e.target.value === 'closed') handleCloseRequest(request.id);
                              else updateDoc(doc(db, 'requests', request.id), { status: e.target.value });
                            }}
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest outline-none border-none",
                              request.status === 'open' ? "bg-blue-100 text-blue-600" :
                              request.status === 'in-progress' ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
                            )}
                          >
                            <option value="open">Open</option>
                            <option value="in-progress">In Progress</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                        <h4 className="text-sm font-bold text-slate-800">{request.subject}</h4>
                        <p className="text-[10px] text-slate-500">{request.message}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {formatDate(request.createdAt)}
                        </p>
                        <button 
                          onClick={() => handleDelete('requests', request.id)}
                          className="mt-2 p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-2 text-[9px] font-bold text-slate-600 uppercase tracking-widest">
                        <MessageSquare size={12} />
                        Conversation ({request.comments.length})
                      </div>
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                        {request.comments.map((comment, idx) => (
                          <div key={idx} className={cn(
                            "p-3 rounded-xl border text-[10px]",
                            comment.author === 'Admin' ? "bg-blue-50 border-blue-100 ml-4" : "bg-white border-slate-100 mr-4"
                          )}>
                            <div className="flex justify-between items-center mb-1">
                              <span className={cn("font-bold", comment.author === 'Admin' ? "text-blue-600" : "text-slate-800")}>
                                {comment.author}
                              </span>
                              <span className="text-[8px] text-slate-400">{formatDate(comment.timestamp)}</span>
                            </div>
                            <p className="text-slate-600">{comment.text}</p>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Type your reply..."
                          value={replyText[request.id] || ''}
                          onChange={(e) => setReplyText({ ...replyText, [request.id]: e.target.value })}
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-[10px] outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <button 
                          onClick={() => handleReplyRequest(request.id)}
                          className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-md shadow-blue-100"
                        >
                          <Send size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showServiceModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">
                  {editingService ? 'Edit Service' : 'Add New Service'}
                </h3>
                <button 
                  onClick={() => setShowServiceModal(false)}
                  className="p-2 hover:bg-white rounded-xl transition-colors text-slate-400"
                >
                  <XCircle size={20} />
                </button>
              </div>
              <form onSubmit={handleUpdateService} className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Category</label>
                  <input 
                    required
                    type="text" 
                    value={serviceForm.category}
                    onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    placeholder="e.g. GST"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Service Name</label>
                  <input 
                    required
                    type="text" 
                    value={serviceForm.name}
                    onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    placeholder="e.g. GST Registration"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Price (₹)</label>
                  <input 
                    required
                    type="number" 
                    value={serviceForm.price}
                    onChange={(e) => setServiceForm({ ...serviceForm, price: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Required Documents (comma separated)</label>
                  <textarea 
                    required
                    value={serviceForm.requiredDocuments}
                    onChange={(e) => setServiceForm({ ...serviceForm, requiredDocuments: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all h-24 resize-none"
                    placeholder="PAN Card, Aadhaar Card, Photo..."
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowServiceModal(false)}
                    className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] px-4 py-3 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all"
                  >
                    {editingService ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Documents Modal */}
        {showDocsModal && selectedBooking && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">
                  Uploaded Documents
                </h3>
                <button 
                  onClick={() => setShowDocsModal(false)}
                  className="p-2 hover:bg-white rounded-xl transition-colors text-slate-400"
                >
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-6 space-y-3">
                {selectedBooking.documents?.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                        <FileText size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{doc.name}</p>
                        <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Document {idx + 1}</p>
                      </div>
                    </div>
                    <a 
                      href={doc.url} 
                      target="_blank" 
                      rel="noreferrer"
                      className="p-3 bg-white text-blue-600 hover:bg-blue-50 rounded-xl transition-all shadow-sm border border-slate-100"
                      title="Download"
                    >
                      <Download size={18} />
                    </a>
                  </div>
                ))}
              </div>
              <div className="p-6 bg-slate-50/50 border-t border-slate-100">
                <button 
                  onClick={() => setShowDocsModal(false)}
                  className="w-full px-4 py-3 bg-white border border-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-50 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Details Modal */}
        {showDetailsModal && selectedBooking && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">
                  Booking & Customer Details
                </h3>
                <button 
                  onClick={() => setShowDetailsModal(false)}
                  className="p-2 hover:bg-white rounded-xl transition-colors text-slate-400"
                >
                  <XCircle size={20} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-6">
                {/* Booking Info */}
                <section>
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Briefcase size={12} />
                    Booking Information
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Service</p>
                      <p className="text-xs font-bold text-slate-800">{selectedBooking.serviceName}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Price</p>
                      <p className="text-xs font-bold text-blue-600">₹{selectedBooking.price}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest",
                        selectedBooking.status === 'pending' ? "bg-emerald-100 text-emerald-600" :
                        selectedBooking.status === 'processing' ? "bg-blue-100 text-blue-600" :
                        selectedBooking.status === 'cancelled_company' ? "bg-rose-100 text-rose-600" : "bg-amber-100 text-amber-600"
                      )}>
                        {selectedBooking.status}
                      </span>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Date</p>
                      <p className="text-xs font-bold text-slate-800">{new Date(selectedBooking.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </section>

                {/* Customer Info */}
                <section>
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <UserIcon size={12} />
                    Customer Information
                  </h4>
                  <div className="space-y-3">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm">
                        <UserIcon size={20} />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Full Name</p>
                        <p className="text-xs font-bold text-slate-800">{selectedBooking.customerName}</p>
                      </div>
                    </div>
                    
                    {/* Find customer details if available */}
                    {(() => {
                      const customer = customers.find(c => c.name === selectedBooking.customerName);
                      if (!customer) return <p className="text-[10px] text-slate-400 italic px-4">Detailed customer profile not found.</p>;
                      
                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                            <Mail size={14} className="text-slate-400" />
                            <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Email</p>
                              <p className="text-[10px] font-bold text-slate-800">{customer.email}</p>
                            </div>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                            <Phone size={14} className="text-slate-400" />
                            <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Mobile</p>
                              <p className="text-[10px] font-bold text-slate-800">{customer.mobile}</p>
                            </div>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3 col-span-full">
                            <MapPin size={14} className="text-slate-400" />
                            <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Address</p>
                              <p className="text-[10px] font-bold text-slate-800">{customer.address}, {customer.city}, {customer.state} - {customer.pincode}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </section>
              </div>

              <div className="p-6 bg-slate-50/50 border-t border-slate-100 shrink-0">
                <button 
                  onClick={() => setShowDetailsModal(false)}
                  className="w-full px-4 py-3 bg-white border border-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-50 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

