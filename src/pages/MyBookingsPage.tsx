import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Booking } from '../types';
import { 
  Eye, 
  Upload, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  XCircle, 
  FileText, 
  Loader2,
  Search,
  ChevronRight,
  X,
  ShieldCheck,
  ShieldAlert,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatDate } from '../lib/utils';
import { verifyDocument } from '../services/gemini';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [uploading, setUploading] = useState<string | null>(null); // doc name

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const path = 'bookings';
    const q = query(collection(db, path), where('userId', '==', auth.currentUser.uid));
    
    const unsubscribe = onSnapshot(q, (snap) => {
      const bookingsData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      // Sort by date desc
      bookingsData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setBookings(bookingsData);
      setLoading(false);

      // Simulate auto-status update (created -> processing after 3 hours)
      // In a real app, this would be a Cloud Function
      bookingsData.forEach(async (booking) => {
        if (booking.status === 'created') {
          const createdTime = new Date(booking.createdAt).getTime();
          const now = new Date().getTime();
          const threeHours = 3 * 60 * 60 * 1000;
          
          if (now - createdTime > threeHours) {
            try {
              await updateDoc(doc(db, path, booking.id), {
                status: 'processing',
                updatedAt: new Date().toISOString()
              });
            } catch (error) {
              handleFirestoreError(error, OperationType.UPDATE, path);
            }
          }
        }
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return unsubscribe;
  }, []);

  const handleFileUpload = async (bookingId: string, docName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(docName);
    
    // In a real app, upload to Firebase Storage
    // For demo, we'll use a base64 string
    const reader = new FileReader();
    const path = 'bookings';
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      
      // AI Verification
      const aiResult = await verifyDocument(base64String, docName);
      
      const booking = bookings.find(b => b.id === bookingId);
      if (!booking) return;

      const updatedDocs = booking.documents.map(d => 
        d.name === docName ? { ...d, url: base64String, verified: aiResult.isValid, aiCheck: aiResult.reason } : d
      );

      try {
        await updateDoc(doc(db, path, bookingId), {
          documents: updatedDocs,
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      
      setUploading(null);
    };
    reader.readAsDataURL(file);
  };
  
  const handleCancelBooking = async (bookingId: string) => {
    const path = 'bookings';
    try {
      await updateDoc(doc(db, path, bookingId), {
        status: 'cancelled_customer',
        updatedAt: new Date().toISOString()
      });
      setCancellingBooking(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'created': return { label: 'Created', color: 'bg-blue-50 text-blue-600', icon: Clock };
      case 'processing': return { label: 'Processing', color: 'bg-indigo-50 text-indigo-600', icon: Loader2 };
      case 'pending': return { label: 'Pending', color: 'bg-amber-50 text-amber-600', icon: AlertCircle };
      case 'cancelled_customer': return { label: 'Cancelled (User)', color: 'bg-rose-50 text-rose-600', icon: XCircle };
      case 'cancelled_company': return { label: 'Cancelled (Co)', color: 'bg-rose-50 text-rose-600', icon: XCircle };
      default: return { label: 'Unknown', color: 'bg-slate-50 text-slate-600', icon: AlertCircle };
    }
  };

  const filteredBookings = bookings.filter(b => 
    b.customerName.toLowerCase().includes(search.toLowerCase()) || 
    b.serviceName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="relative max-w-md group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={16} />
        <input
          type="text"
          placeholder="Search bookings..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-3">
        {loading ? (
          [1, 2, 3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white p-12 rounded-[1.5rem] border border-slate-100 text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300 mx-auto mb-4">
              <Briefcase size={24} />
            </div>
            <p className="text-xs text-slate-500 font-medium">No bookings found</p>
          </div>
        ) : (
          filteredBookings.map((booking) => {
            const status = getStatusConfig(booking.status);
            const StatusIcon = status.icon;
            return (
              <motion.div
                key={booking.id}
                layoutId={booking.id}
                className="bg-white p-4 rounded-[1.5rem] shadow-sm border border-slate-100 hover:border-blue-200 transition-all group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 font-bold text-base group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      {booking.customerName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm leading-tight">{booking.serviceName}</h4>
                      <p className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-semibold text-slate-700">{booking.customerName}</span>
                        <span className="w-0.5 h-0.5 bg-slate-300 rounded-full" />
                        <span>{formatDate(booking.createdAt)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <div className={cn("px-3 py-1 rounded-lg flex items-center gap-1.5 text-[10px] font-bold", status.color)}>
                      <StatusIcon size={12} className={booking.status === 'processing' ? 'animate-spin' : ''} />
                      {status.label}
                    </div>
                    <div className="text-right min-w-[60px]">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Amount</p>
                      <p className="text-sm font-bold text-slate-800">₹{booking.price}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {booking.status === 'created' && (
                        <button
                          onClick={() => setCancellingBooking(booking)}
                          className="p-2 bg-slate-50 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg transition-all"
                          title="Cancel Booking"
                        >
                          <XCircle size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedBooking(booking)}
                        className="p-2 bg-slate-50 text-slate-600 hover:bg-blue-600 hover:text-white rounded-lg transition-all"
                      >
                        <Eye size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Document Upload Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBooking(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="relative w-full max-w-2xl bg-white rounded-[1.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-200">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">Documents</h3>
                    <p className="text-[10px] text-slate-500">{selectedBooking.serviceName}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedBooking(null)} className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 overflow-auto space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedBooking.documents.map((doc) => (
                    <div key={doc.name} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="font-bold text-xs text-slate-800">{doc.name}</h5>
                        {doc.url ? (
                          doc.verified ? (
                            <div className="flex items-center gap-1 text-emerald-600 text-[9px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded-full">
                              <ShieldCheck size={10} /> Verified
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-rose-600 text-[9px] font-bold bg-rose-50 px-1.5 py-0.5 rounded-full">
                              <ShieldAlert size={10} /> Failed
                            </div>
                          )
                        ) : (
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Required</span>
                        )}
                      </div>

                      {doc.url ? (
                        <div className="relative group rounded-xl overflow-hidden aspect-video bg-white border border-slate-200">
                          <img src={doc.url} alt={doc.name} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <label className="p-1.5 bg-white text-slate-800 rounded-lg cursor-pointer hover:bg-blue-600 hover:text-white transition-all">
                              <Upload size={14} />
                              <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(selectedBooking.id, doc.name, e)} />
                            </label>
                          </div>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-2 h-24 border-2 border-dashed border-slate-200 rounded-xl hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer group">
                          {uploading === doc.name ? (
                            <Loader2 className="animate-spin text-blue-600" size={18} />
                          ) : (
                            <>
                              <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center text-slate-400 group-hover:text-blue-600">
                                <Upload size={16} />
                              </div>
                              <span className="text-[10px] font-medium text-slate-500 group-hover:text-blue-600">Upload</span>
                            </>
                          )}
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(selectedBooking.id, doc.name, e)} />
                        </label>
                      )}

                      {doc.aiCheck && (
                        <p className={cn("text-[10px] font-medium p-2 rounded-lg", doc.verified ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                          <span className="font-bold">AI:</span> {doc.aiCheck}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setSelectedBooking(null)}
                  className="px-6 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-md shadow-blue-200 text-xs"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Confirmation Modal */}
      <AnimatePresence>
        {cancellingBooking && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCancellingBooking(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="relative w-full max-w-sm bg-white rounded-[1.5rem] shadow-2xl overflow-hidden p-6 text-center"
            >
              <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 mx-auto mb-4">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Cancel Booking?</h3>
              <p className="text-xs text-slate-500 mb-6">
                Are you sure you want to cancel your booking for <span className="font-bold text-slate-700">{cancellingBooking.serviceName}</span>? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setCancellingBooking(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-600 font-bold rounded-xl text-xs"
                >
                  No, Keep it
                </button>
                <button
                  onClick={() => handleCancelBooking(cancellingBooking.id)}
                  className="flex-1 px-4 py-2.5 bg-rose-600 text-white font-bold rounded-xl shadow-md shadow-rose-200 text-xs"
                >
                  Yes, Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
