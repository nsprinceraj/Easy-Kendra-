import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { 
  Users, 
  Briefcase, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Gift,
  DollarSign
} from 'lucide-react';
import { motion } from 'motion/react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalBookings: 0,
    pendingBookings: 0,
    completedBookings: 0,
    revenue: 0,
    totalReferrals: 0,
    referralEarnings: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const custPath = 'customers';
      const bookPath = 'bookings';

      try {
        const customersQuery = query(collection(db, custPath), where('createdBy', '==', uid));
        const bookingsQuery = query(collection(db, bookPath), where('userId', '==', uid));
        const userDocRef = doc(db, 'users', uid);

        const [customersSnap, bookingsSnap, userDocSnap] = await Promise.all([
          getDocs(customersQuery),
          getDocs(bookingsQuery),
          getDoc(userDocRef)
        ]);

        const bookings = bookingsSnap.docs.map(doc => doc.data());
        const totalRevenue = bookings.reduce((acc, curr) => acc + (curr.price || 0), 0);
        const userData = userDocSnap.exists() ? userDocSnap.data() : {};

        // Auto-upgrade primary admin role if needed
        if (auth.currentUser.email === 'princeraj3389@gmail.com' && userData.role !== 'admin') {
          await updateDoc(userDocRef, { role: 'admin' });
        }

        setStats({
          totalCustomers: customersSnap.size,
          totalBookings: bookingsSnap.size,
          pendingBookings: bookings.filter(b => b.status === 'created' || b.status === 'processing').length,
          completedBookings: bookings.filter(b => b.status === 'pending').length,
          revenue: totalRevenue,
          totalReferrals: userData.referralCount || 0,
          referralEarnings: userData.referralEarnings || 0
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'dashboard_data');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const chartData = [
    { name: 'Jan', bookings: 4 },
    { name: 'Feb', bookings: 7 },
    { name: 'Mar', bookings: stats.totalBookings },
  ];

  const pieData = [
    { name: 'Processing', value: stats.pendingBookings },
    { name: 'Completed', value: stats.completedBookings },
    { name: 'Cancelled', value: stats.totalBookings - stats.pendingBookings - stats.completedBookings },
  ].filter(d => d.value > 0);

  const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
    <motion.div 
      whileHover={{ y: -3 }}
      className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between">
        <div className={cn("p-2 rounded-xl", color)}>
          <Icon size={18} className="text-white" />
        </div>
        {trend && (
          <div className={cn("flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full", trend > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
            {trend > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div>
        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{title}</p>
        <h3 className="text-lg font-bold text-slate-800 mt-0.5">{value}</h3>
      </div>
    </motion.div>
  );

  if (loading) return <div className="animate-pulse space-y-6">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-slate-200 rounded-2xl" />)}
    </div>
    <div className="h-64 bg-slate-200 rounded-2xl" />
  </div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Customers" value={stats.totalCustomers} icon={Users} color="bg-blue-600" trend={12} />
        <StatCard title="Total Bookings" value={stats.totalBookings} icon={Briefcase} color="bg-indigo-600" trend={8} />
        <StatCard title="Pending Tasks" value={stats.pendingBookings} icon={Clock} color="bg-amber-500" trend={-5} />
        <StatCard title="Total Revenue" value={`₹${stats.revenue}`} icon={TrendingUp} color="bg-emerald-600" trend={15} />
        <StatCard title="Total Referrals" value={stats.totalReferrals} icon={Gift} color="bg-purple-600" trend={5} />
        <StatCard title="Referral Earnings" value={`₹${stats.referralEarnings}`} icon={DollarSign} color="bg-rose-600" trend={20} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-bold text-slate-800">Booking Overview</h3>
            <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-[10px] font-bold outline-none">
              <option>Last 6 Months</option>
              <option>Last Year</option>
            </select>
          </div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} dy={5} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '10px' }}
                />
                <Area type="monotone" dataKey="bookings" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorBookings)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-100">
          <h3 className="text-base font-bold text-slate-800 mb-6">Status Distribution</h3>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData.length > 0 ? pieData : [{ name: 'No Data', value: 1 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={6}
                  dataKey="value"
                >
                  {(pieData.length > 0 ? pieData : [{ name: 'No Data', value: 1 }]).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {pieData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-[10px] font-medium text-slate-600">{item.name}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-800">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
