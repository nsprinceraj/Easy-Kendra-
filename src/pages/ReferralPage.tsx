import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { ReferralCommission, UserProfile } from '../types';
import { 
  Users, 
  TrendingUp, 
  DollarSign, 
  Copy, 
  Share2, 
  ChevronRight,
  ArrowLeft,
  Gift,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function ReferralPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [commissions, setCommissions] = useState<ReferralCommission[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser) return;
      
      try {
        // Fetch User Profile - Use getDoc instead of getDocs query
        const userDocRef = doc(db, 'users', auth.currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          setProfile(userDocSnap.data() as UserProfile);
        }

        // Fetch Commissions
        const commQuery = query(
          collection(db, 'commissions'),
          where('referrerId', '==', auth.currentUser.uid),
          orderBy('createdAt', 'desc')
        );
        const commSnap = await getDocs(commQuery);
        setCommissions(commSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ReferralCommission)));
      } catch (error) {
        console.error("Error fetching referral data:", error);
        // Determine which path failed for better error reporting
        const path = (error as any).path || 'referral_data';
        handleFirestoreError(error, OperationType.GET, path);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleCopy = () => {
    if (profile?.referralCode) {
      // Use the actual origin for the functional link to ensure it works in preview
      const functionalUrl = `${window.location.origin}/register?ref=${profile.referralCode}`;
      navigator.clipboard.writeText(functionalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (profile?.referralCode) {
      const functionalUrl = `${window.location.origin}/register?ref=${profile.referralCode}`;
      const shareData = {
        title: 'Join BizOps',
        text: `Join me on BizOps and earn rewards! Use my referral code: ${profile.referralCode}`,
        url: functionalUrl,
      };

      try {
        if (navigator.share) {
          await navigator.share(shareData);
        } else {
          handleCopy();
          alert("Link copied to clipboard!");
        }
      } catch (err) {
        console.error('Error sharing:', err);
      }
    }
  };

  const stats = [
    { label: 'Total Referrals', value: profile?.referralCount || 0, icon: Users, color: 'blue' },
    { label: 'Total Earnings', value: `₹${profile?.referralEarnings || 0}`, icon: DollarSign, color: 'emerald' },
    { label: 'Pending Payout', value: `₹${commissions.filter(c => c.status === 'pending').reduce((sum, c) => sum + c.amount, 0)}`, icon: Clock, color: 'amber' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-white rounded-lg text-slate-400 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Refer & Earn</h1>
          <p className="text-slate-500 text-xs">Invite friends and earn commissions on their activity.</p>
        </div>
      </div>

      {/* Referral Card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-4 text-white relative overflow-hidden shadow-lg shadow-blue-100">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-xl" />
        
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/20 rounded-full text-[8px] font-bold uppercase tracking-wider backdrop-blur-md">
              <Gift size={8} />
              <span>Referral Program</span>
            </div>
            <h2 className="text-lg font-black leading-tight">
              Earn 40% on Registration <br />
              & 10% on Service Fees
            </h2>
            <p className="text-blue-100 text-[10px] leading-relaxed max-w-sm">
              Share your unique link with your network. When they join and use our services, you earn real money.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-xl rounded-xl p-4 border border-white/20">
            <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest mb-2">Your Referral Code</p>
            <div className="flex gap-2">
              <div className="flex-1 bg-white/10 rounded-lg px-4 py-3 font-mono text-xl font-black tracking-widest text-center border border-white/10">
                {profile?.referralCode || '------'}
              </div>
              <button 
                onClick={handleCopy}
                className="w-12 h-12 bg-white text-blue-600 rounded-lg flex items-center justify-center shadow-md hover:scale-105 transition-all active:scale-95"
                title="Copy Link"
              >
                {copied ? <CheckCircle2 size={20} /> : <Copy size={20} />}
              </button>
            </div>
            <button 
              onClick={handleShare}
              className="w-full mt-3 py-3 bg-blue-500 text-white text-sm font-bold rounded-lg flex items-center justify-center gap-2 hover:bg-blue-400 transition-colors shadow-lg shadow-blue-900/20"
            >
              <Share2 size={16} />
              <span>Share Referral Link</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {stats.map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm"
          >
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center mb-2 shadow-sm",
              stat.color === 'blue' ? "bg-blue-50 text-blue-600" :
              stat.color === 'emerald' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
            )}>
              <stat.icon size={16} />
            </div>
            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
            <p className="text-lg font-black text-slate-800 mt-0.5">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Earnings History */}
      <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400">
              <TrendingUp size={16} />
            </div>
            <h3 className="font-bold text-slate-800 text-sm">Earnings History</h3>
          </div>
        </div>

        <div className="divide-y divide-slate-50">
          {loading ? (
            <div className="p-8 text-center">
              <div className="w-6 h-6 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">Loading history...</p>
            </div>
          ) : commissions.length > 0 ? (
            commissions.map((comm) => (
              <div key={comm.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center",
                    comm.type === 'registration' ? "bg-blue-50 text-blue-600" : "bg-indigo-50 text-indigo-600"
                  )}>
                    {comm.type === 'registration' ? <Users size={18} /> : <TrendingUp size={18} />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-xs">
                      {comm.type === 'registration' ? 'Registration Commission' : `Service: ${comm.serviceName}`}
                    </p>
                    <p className="text-[9px] text-slate-500 mt-0.5">
                      From: <span className="font-bold">{comm.referredUserName}</span> • {new Date(comm.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-black text-emerald-600">+₹{comm.amount}</p>
                  <span className={cn(
                    "text-[7px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full",
                    comm.status === 'paid' ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
                  )}>
                    {comm.status}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center">
              <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto mb-3">
                <Gift size={24} />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">No earnings yet</h4>
              <p className="text-[10px] text-slate-500 mt-1 max-w-[180px] mx-auto">
                Share your referral link to start earning commissions!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
