import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, onSnapshot, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Customer, Booking, ServiceRequest } from '../types';
import { 
  MessageSquare, 
  Send, 
  User, 
  Briefcase, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  Plus, 
  X, 
  Loader2,
  ChevronRight,
  MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatDate } from '../lib/utils';

export default function RaiseRequestPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    type: 'customer' as 'customer' | 'booking' | 'complaint',
    targetId: '',
    subject: '',
    message: ''
  });

  const [commentText, setCommentText] = useState<{ [id: string]: string }>({});

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    const path = 'requests';
    const q = query(collection(db, path), where('userId', '==', uid));
    const unsubscribe = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ServiceRequest));
      data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setRequests(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    const fetchTargets = async () => {
      const custPath = 'customers';
      const bookPath = 'bookings';
      try {
        const [custSnap, bookSnap] = await Promise.all([
          getDocs(query(collection(db, custPath), where('createdBy', '==', uid))),
          getDocs(query(collection(db, bookPath), where('userId', '==', uid)))
        ]);
        setCustomers(custSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer)));
        setBookings(bookSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
      } catch (error) {
        // We can handle one of them, or both. Let's just use a generic path for error reporting if needed
        handleFirestoreError(error, OperationType.GET, 'customers/bookings');
      }
    };

    fetchTargets();
    return unsubscribe;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSubmitting(true);
    const path = 'requests';
    try {
      await addDoc(collection(db, path), {
        ...formData,
        status: 'open',
        userId: auth.currentUser.uid,
        comments: [],
        createdAt: new Date().toISOString()
      });
      setShowModal(false);
      setFormData({ type: 'customer', targetId: '', subject: '', message: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async (requestId: string) => {
    const text = commentText[requestId];
    if (!text?.trim()) return;

    const path = 'requests';
    try {
      await updateDoc(doc(db, path, requestId), {
        comments: arrayUnion({
          text,
          author: auth.currentUser?.displayName || 'User',
          timestamp: new Date().toISOString()
        })
      });
      setCommentText({ ...commentText, [requestId]: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'open': return { label: 'Open', color: 'bg-blue-50 text-blue-600', icon: Clock };
      case 'in-progress': return { label: 'In Progress', color: 'bg-amber-50 text-amber-600', icon: Loader2 };
      case 'closed': return { label: 'Closed', color: 'bg-emerald-50 text-emerald-600', icon: CheckCircle2 };
      default: return { label: 'Unknown', color: 'bg-slate-50 text-slate-600', icon: AlertCircle };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-800">Support Requests</h2>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-xl shadow-md shadow-blue-200 transition-all flex items-center gap-2 text-xs"
        >
          <Plus size={16} />
          <span>New Request</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {loading ? (
          [1, 2].map(i => <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse" />)
        ) : requests.length === 0 ? (
          <div className="bg-white p-12 rounded-[1.5rem] border border-slate-100 text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300 mx-auto mb-4">
              <MessageSquare size={24} />
            </div>
            <p className="text-xs text-slate-500 font-medium">No requests found</p>
          </div>
        ) : (
          requests.map((request) => {
            const status = getStatusConfig(request.status);
            const StatusIcon = status.icon;
            return (
              <motion.div
                key={request.id}
                layoutId={request.id}
                className="bg-white rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden"
              >
                <div className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-bold rounded-full uppercase tracking-widest">
                          {request.type}
                        </span>
                        <div className={cn("px-2 py-0.5 rounded-full flex items-center gap-1 text-[9px] font-bold", status.color)}>
                          <StatusIcon size={10} className={request.status === 'in-progress' ? 'animate-spin' : ''} />
                          {status.label}
                        </div>
                      </div>
                      <h4 className="text-sm font-bold text-slate-800">{request.subject}</h4>
                      <p className="text-slate-500 text-[10px] leading-relaxed line-clamp-2">{request.message}</p>
                    </div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
                      {formatDate(request.createdAt)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-800 mb-1">
                      <MessageCircle size={14} className="text-blue-600" />
                      Comments ({request.comments.length})
                    </div>
                    
                    <div className="space-y-2 max-h-32 overflow-auto pr-1">
                      {request.comments.map((comment, idx) => (
                        <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="text-[9px] font-bold text-blue-600">{comment.author}</span>
                            <span className="text-[8px] font-bold text-slate-400">{formatDate(comment.timestamp)}</span>
                          </div>
                          <p className="text-[10px] text-slate-600">{comment.text}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 mt-4">
                      <input
                        type="text"
                        placeholder="Add comment..."
                        value={commentText[request.id] || ''}
                        onChange={(e) => setCommentText({ ...commentText, [request.id]: e.target.value })}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-[10px]"
                      />
                      <button
                        onClick={() => handleAddComment(request.id)}
                        className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-md shadow-blue-200"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* New Request Modal */}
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
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-800">Raise Support Request</h3>
                      <p className="text-[10px] text-slate-500">How can we help you?</p>
                    </div>
                  </div>
                  <button onClick={() => setShowModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Request For</label>
                      <select 
                        value={formData.type} 
                        onChange={(e) => setFormData({...formData, type: e.target.value as any, targetId: ''})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                      >
                        <option value="customer">Customer</option>
                        <option value="booking">Booking</option>
                        <option value="complaint">Complaint</option>
                      </select>
                    </div>

                    {formData.type !== 'complaint' && (
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Select {formData.type}</label>
                        <select 
                          required
                          value={formData.targetId} 
                          onChange={(e) => setFormData({...formData, targetId: e.target.value})}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                        >
                          <option value="">Choose {formData.type}...</option>
                          {formData.type === 'customer' ? (
                            customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)
                          ) : (
                            bookings.map(b => <option key={b.id} value={b.id}>{b.serviceName} - {b.customerName}</option>)
                          )}
                        </select>
                      </div>
                    )}

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Subject</label>
                      <input 
                        required 
                        value={formData.subject} 
                        onChange={(e) => setFormData({...formData, subject: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                        placeholder="Subject" 
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider ml-1">Message</label>
                      <textarea 
                        required 
                        value={formData.message} 
                        onChange={(e) => setFormData({...formData, message: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all h-20 resize-none" 
                        placeholder="Describe your request..." 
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
