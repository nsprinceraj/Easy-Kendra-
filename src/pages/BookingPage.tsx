import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc, updateDoc, increment, orderBy } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Customer, Service } from '../types';
import { 
  Search, 
  ChevronRight, 
  CheckCircle2, 
  CreditCard, 
  FileText, 
  Eye, 
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function BookingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(location.state?.customer || null);
  
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser) return;
      setLoading(true);
      try {
        const [custSnap, servSnap] = await Promise.all([
          getDocs(query(collection(db, 'customers'), where('createdBy', '==', auth.currentUser.uid))),
          getDocs(query(collection(db, 'services'), orderBy('category', 'asc')))
        ]);
        setCustomers(custSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer)));
        setServices(servSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'booking_data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Handle pre-selected service from Service List page
  useEffect(() => {
    if (location.state?.service) {
      const service = location.state.service as Service;
      setSelectedCategory(service.category);
      setSelectedService(service);
    }
  }, [location.state]);

  useEffect(() => {
    if (selectedCustomer && !location.state?.service) setStep(2);
    else if (selectedCustomer && location.state?.service) setStep(3);
  }, [selectedCustomer, location.state]);

  const categories = Array.from(new Set(services.map(s => s.category)));
  const filteredServices = services.filter(s => s.category === selectedCategory);

  const handleConfirmBooking = async () => {
    if (!auth.currentUser || !selectedCustomer || !selectedService) {
      console.warn("Missing data for booking:", { user: !!auth.currentUser, customer: !!selectedCustomer, service: !!selectedService });
      return;
    }
    
    setPaymentLoading(true);
    const path = 'bookings';
    console.log("Initiating booking for:", selectedService.name, "Amount:", selectedService.price);
    
    try {
      // 1. Create Cashfree Order via Backend
      const response = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderAmount: selectedService.price,
          customerId: selectedCustomer.id,
          customerPhone: selectedCustomer.mobile,
          customerEmail: selectedCustomer.email,
          customerName: selectedCustomer.name,
        }),
      });

      const orderData = await response.json();
      console.log("Order creation response:", orderData);

      if (!response.ok) {
        throw new Error(orderData.error || 'Failed to initiate payment. Please check if Cashfree credentials are set in Settings.');
      }

      // 2. Initialize Cashfree SDK
      if (!(window as any).Cashfree) {
        throw new Error("Cashfree SDK not loaded. Please check your internet connection and refresh.");
      }

      const envMode = (import.meta as any).env.VITE_CASHFREE_ENV === 'PRODUCTION' ? 'production' : 'sandbox';
      const currentOrigin = window.location.origin;
      console.log("Initializing Cashfree in mode:", envMode);
      console.log("Current Origin (Whitelist this):", currentOrigin);
      
      // @ts-ignore
      const cashfree = window.Cashfree({
        mode: envMode
      });

      let checkoutOptions = {
        paymentSessionId: orderData.payment_session_id,
        redirectTarget: "_self", 
      };

      console.log("Opening Cashfree checkout...");
      // 3. Open Checkout
      cashfree.checkout(checkoutOptions).then(async (result: any) => {
        console.log("Checkout result:", result);
        
        if (result.error) {
          console.error("Payment Error:", result.error);
          alert(result.error.message);
          setPaymentLoading(false);
          return;
        }

        if (result.redirect) {
          console.log("Payment Redirected");
          return;
        }

        if (result.paymentDetails) {
          console.log("Payment successful, creating booking...");
          const bookingData = {
            customerId: selectedCustomer.id,
            customerName: selectedCustomer.name,
            serviceCategory: selectedService.category,
            serviceName: selectedService.name,
            price: selectedService.price,
            status: 'created',
            documents: selectedService.requiredDocuments.map(name => ({ name, url: '', verified: false })),
            userId: auth.currentUser.uid,
            paymentId: result.paymentDetails.paymentId,
            orderId: orderData.order_id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          await addDoc(collection(db, path), bookingData);

          // Handle referral commission for service (10% of service price)
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
          const userProfile = userDoc.data();
          
          if (userProfile?.referredBy) {
            const commissionAmount = Math.floor(selectedService.price * 0.1);
            const commissionId = `svc_${Date.now()}_${auth.currentUser.uid}`;
            
            await addDoc(collection(db, 'commissions'), {
              id: commissionId,
              referrerId: userProfile.referredBy,
              referredUserId: auth.currentUser.uid,
              referredUserName: userProfile.name,
              type: 'service',
              amount: commissionAmount,
              status: 'pending',
              serviceName: selectedService.name,
              createdAt: new Date().toISOString()
            });

            // Update referrer earnings
            await updateDoc(doc(db, 'users', userProfile.referredBy), {
              referralEarnings: increment(commissionAmount)
            });
          }

          navigate('/my-bookings');
        }
      });

    } catch (error) {
      console.error("Booking Error:", error);
      alert(error instanceof Error ? error.message : "An error occurred during booking");
      setPaymentLoading(false);
    }
  };

  const createBooking = async () => {
    // This function is now integrated into handleConfirmBooking for real payments
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.mobile.includes(search)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Progress Bar */}
      <div className="flex items-center justify-between px-1">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className={cn(
              "w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[10px] transition-all shrink-0",
              step === i ? "bg-blue-600 text-white shadow-md shadow-blue-200" : 
              step > i ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"
            )}>
              {step > i ? <CheckCircle2 size={12} /> : i}
            </div>
            {i < 4 && <div className={cn("flex-1 h-0.5 mx-1 rounded-full", step > i ? "bg-emerald-500" : "bg-slate-100")} />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            <div className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-4">Choose Customer</h2>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  placeholder="Search customer..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                />
              </div>
              <div className="space-y-2 max-h-[300px] overflow-auto pr-1">
                {filteredCustomers.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCustomer(c)}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-sm text-slate-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        {c.name.charAt(0)}
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-sm text-slate-800 leading-tight">{c.name}</p>
                        <p className="text-[10px] text-slate-500">{c.mobile}</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </button>
                ))}
                {filteredCustomers.length === 0 && (
                  <div className="text-center py-6">
                    <p className="text-xs text-slate-500">No customers found. <button onClick={() => navigate('/customers')} className="text-blue-600 font-bold">Add New</button></p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-8">
                <button onClick={() => setStep(1)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"><ArrowLeft size={20} /></button>
                <h2 className="text-xl font-bold text-slate-800">Select Service</h2>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Category</label>
                  <div className="relative">
                    <select
                      value={selectedCategory || ""}
                      onChange={(e) => { 
                        setSelectedCategory(e.target.value); 
                        setSelectedService(null); 
                      }}
                      className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all cursor-pointer"
                    >
                      <option value="" disabled>Choose a category</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                      <ChevronRight size={18} className="rotate-90" />
                    </div>
                  </div>
                </div>

                {selectedCategory && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Service</label>
                    <div className="relative">
                      <select
                        value={selectedService?.id || ""}
                        onChange={(e) => {
                          const service = services.find(s => s.id === e.target.value);
                          if (service) setSelectedService(service);
                        }}
                        className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all cursor-pointer"
                      >
                        <option value="" disabled>Choose a service</option>
                        {filteredServices.map(service => (
                          <option key={service.id} value={service.id}>
                            {service.name} (₹{service.price})
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <ChevronRight size={18} className="rotate-90" />
                      </div>
                    </div>
                  </motion.div>
                )}

                {selectedService && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-5 bg-blue-50 rounded-3xl border border-blue-100 mt-4"
                  >
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-bold text-blue-800 text-sm">{selectedService.name}</h4>
                      <span className="text-lg font-black text-blue-600">₹{selectedService.price}</span>
                    </div>
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Required Documents</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedService.requiredDocuments.map(doc => (
                          <span key={doc} className="px-2 py-1 bg-white text-[9px] font-bold text-blue-600 rounded-lg border border-blue-100">{doc}</span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {selectedService && (
                <button
                  onClick={() => setStep(3)}
                  className="w-full mt-10 bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-200 flex items-center justify-center gap-3 group text-sm transition-all hover:bg-blue-700 active:scale-[0.98]"
                >
                  <span>Continue to Summary</span>
                  <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {step === 3 && selectedService && (
          <motion.div key="step3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            <div className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <button onClick={() => setStep(2)} className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400"><ArrowLeft size={18} /></button>
                <h2 className="text-lg font-bold text-slate-800">Summary</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <h4 className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2">Customer</h4>
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-slate-800">{selectedCustomer?.name}</p>
                      <p className="text-[10px] text-slate-600">{selectedCustomer?.mobile}</p>
                    </div>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <h4 className="text-[9px] font-bold text-blue-400 uppercase tracking-widest mb-2">Service</h4>
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-blue-800">{selectedService.name}</p>
                      <div className="flex justify-between items-center pt-2 border-t border-blue-200 mt-2">
                        <span className="font-bold text-xs text-blue-800">Total</span>
                        <span className="text-lg font-bold text-blue-800">₹{selectedService.price}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-slate-800">Required Documents</h4>
                  <div className="space-y-2">
                    {selectedService.requiredDocuments.map(doc => (
                      <div key={doc} className="flex items-center gap-2 p-2.5 bg-white border border-slate-100 rounded-xl">
                        <div className="w-6 h-6 bg-slate-50 rounded-md flex items-center justify-center text-slate-400">
                          <FileText size={14} />
                        </div>
                        <span className="text-[10px] font-medium text-slate-700">{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setStep(4)}
                className="w-full mt-8 bg-blue-600 text-white font-bold py-3 rounded-xl shadow-md shadow-blue-200 flex items-center justify-center gap-2 group text-sm"
              >
                <span>Confirm</span>
                <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 4 && selectedService && (
          <motion.div key="step4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 text-center">
              <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-blue-200">
                <ShieldCheck size={28} />
              </div>
              <h2 className="text-xl font-bold text-slate-800 mb-1">Secure Payment</h2>
              <p className="text-xs text-slate-500 mb-6">Confirm booking for {selectedService.name}</p>

              <div className="max-w-xs mx-auto p-5 bg-slate-50 rounded-[1.5rem] border border-slate-100 mb-6">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[10px] text-slate-500 font-medium">Fee</span>
                  <span className="text-xs font-bold text-slate-800">₹{selectedService.price}</span>
                </div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[10px] text-slate-500 font-medium">GST (18%)</span>
                  <span className="text-xs font-bold text-slate-800">₹{(selectedService.price * 0.18).toFixed(0)}</span>
                </div>
                <div className="h-px bg-slate-200 my-3" />
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-800">Total</span>
                  <span className="text-xl font-bold text-blue-600">₹{(selectedService.price * 1.18).toFixed(0)}</span>
                </div>
              </div>

              <div className="flex gap-3 max-w-xs mx-auto">
                <button onClick={() => setStep(3)} className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl text-xs">Back</button>
                <button 
                  onClick={handleConfirmBooking}
                  disabled={paymentLoading || loading}
                  className="flex-[2] px-4 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-md shadow-blue-200 flex items-center justify-center gap-2 text-xs"
                >
                  {paymentLoading || loading ? <Loader2 className="animate-spin" size={16} /> : (
                    <>
                      <CreditCard size={16} />
                      <span>Pay Now</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
