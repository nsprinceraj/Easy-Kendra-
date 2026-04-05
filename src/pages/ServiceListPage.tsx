import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  List, 
  Eye, 
  PlusCircle, 
  X, 
  FileText, 
  ChevronRight,
  ShieldCheck,
  Building2,
  CreditCard,
  Search,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Service } from '../types';
import { cn } from '../lib/utils';

export default function ServiceListPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const q = query(collection(db, 'services'), orderBy('category', 'asc'));
        const snap = await getDocs(q);
        setServices(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'services');
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const categories = Array.from(new Set(services.map(s => s.category)));

  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         service.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory ? service.category === activeCategory : true;
    return matchesSearch && matchesCategory;
  });

  const handleBookNow = (service: Service) => {
    navigate('/create-booking', { state: { service } });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-4" />
        <p className="text-xs text-slate-500 font-medium">Loading services...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Bar */}
      <div className="bg-white p-4 rounded-[1.5rem] shadow-sm border border-slate-100 space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Search services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] focus:ring-2 focus:ring-blue-500/20 outline-none transition-all font-medium"
            />
          </div>
          
          <select
            value={activeCategory || ''}
            onChange={(e) => setActiveCategory(e.target.value || null)}
            className="w-32 bg-white border border-slate-200 rounded-lg px-2 py-2 text-[10px] font-bold outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-slate-700 cursor-pointer shadow-sm"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredServices.map((service) => (
          <motion.div
            key={service.id}
            whileHover={{ y: -4 }}
            className="bg-white rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col group"
          >
            <div className="p-5 flex-1">
              <div className="flex items-center justify-between mb-4">
                <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[9px] font-bold rounded-full uppercase tracking-widest">
                  {service.category}
                </span>
                <div className="text-blue-600 font-bold text-base">₹{service.price}</div>
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition-colors">{service.name}</h3>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => setSelectedService(service)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-white text-slate-600 font-bold rounded-lg border border-slate-200 hover:bg-slate-100 transition-all"
              >
                <Eye size={14} />
                <span className="text-[10px]">Docs</span>
              </button>
              <button
                onClick={() => handleBookNow(service)}
                className="flex-[1.5] flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-md shadow-blue-200 hover:bg-blue-700 transition-all group"
              >
                <PlusCircle size={14} />
                <span className="text-[10px]">Book</span>
                <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        ))}
        {filteredServices.length === 0 && (
          <div className="col-span-full py-20 text-center">
            <p className="text-slate-500 text-lg">No services found matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Document View Modal */}
      <AnimatePresence>
        {selectedService && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedService(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 lg:p-10">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
                      <FileText size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">Required Documents</h3>
                      <p className="text-sm text-slate-500">{selectedService.name}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedService(null)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-3 mb-10">
                  {selectedService.requiredDocuments.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-blue-600 shadow-sm">
                        <ShieldCheck size={18} />
                      </div>
                      <span className="font-bold text-slate-700">{doc}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => handleBookNow(selectedService)}
                  className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2 group"
                >
                  <PlusCircle size={20} />
                  <span>Create Booking Now</span>
                  <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
