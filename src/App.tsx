import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from './types';
import { 
  LayoutDashboard, 
  Users, 
  PlusCircle, 
  Briefcase, 
  MessageSquare, 
  List, 
  LogOut, 
  Menu, 
  X,
  User as UserIcon,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CustomerPage from './pages/CustomerPage';
import BookingPage from './pages/BookingPage';
import MyBookingsPage from './pages/MyBookingsPage';
import RaiseRequestPage from './pages/RaiseRequestPage';
import ServiceListPage from './pages/ServiceListPage';
import ProfilePage from './pages/ProfilePage';
import PolicyPage from './pages/PolicyPage';
import ReferralPage from './pages/ReferralPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

const NavItem = ({ to, icon: Icon, label, active }: { to: string, icon: any, label: string, active: boolean }) => (
  <Link
    to={to}
    className={cn(
      "flex flex-col items-center justify-center flex-1 min-w-0 py-0.5 px-0.5 transition-all duration-200",
      active ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
    )}
  >
    <div className={cn(
      "p-0.5 rounded-lg transition-all duration-200",
      active ? "bg-blue-50 text-blue-600" : "bg-transparent"
    )}>
      <Icon size={16} className={cn("transition-transform duration-200", active && "scale-110")} />
    </div>
    <span className={cn(
      "text-[7px] font-bold mt-0.5 truncate w-full text-center tracking-tighter",
      active ? "text-blue-600" : "text-slate-500"
    )}>
      {label}
    </span>
  </Link>
);

const Layout = ({ children, user, profile }: { children: React.ReactNode, user: User, profile: UserProfile | null }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const menuItems = [
    { to: '/', icon: LayoutDashboard, label: 'Home' },
    { to: '/customers', icon: Users, label: 'Clients' },
    { to: '/create-booking', icon: PlusCircle, label: 'Book' },
    { to: '/my-bookings', icon: Briefcase, label: 'Orders' },
    { to: '/services', icon: List, label: 'Services' },
    { to: '/raise-request', icon: MessageSquare, label: 'Help' },
  ];

  const isAdmin = profile?.role === 'admin' || user.email === 'princeraj3389@gmail.com';

  if (isAdmin) {
    menuItems.push({ to: '/admin', icon: ShieldCheck, label: 'Admin' });
  }

  const currentLabel = menuItems.find(item => item.to === location.pathname)?.label || 'BizOps';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="h-10 bg-white border-b border-slate-200 flex items-center justify-between px-4 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center text-white font-bold text-[10px] shadow-md shadow-blue-100">
            B
          </div>
          <h1 className="text-xs font-bold text-slate-800 tracking-tight">BizOps</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <Link 
            to="/profile"
            className={cn(
              "flex items-center gap-2 p-1 pr-2 rounded-xl transition-all",
              location.pathname === '/profile' ? "bg-blue-50 text-blue-600 ring-1 ring-blue-100" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <div className={cn(
              "w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black transition-colors overflow-hidden",
              location.pathname === '/profile' ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"
            )}>
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                profile?.name?.charAt(0) || 'U'
              )}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-[9px] font-bold leading-none">{profile?.name || 'User'}</p>
              <p className="text-[7px] mt-0.5 opacity-70">{user.email}</p>
            </div>
          </Link>
          <button 
            onClick={handleLogout}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
            title="Logout"
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-16 overflow-x-hidden">
        <div className="p-2 sm:p-3 lg:p-4 max-w-7xl mx-auto">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">
              {currentLabel}
            </h2>
            <div className="h-0.5 w-6 bg-blue-600 rounded-full" />
          </div>
          {children}
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 px-1 pb-safe pt-0.5 z-50 shadow-[0_-8px_30px_rgba(0,0,0,0.04)]">
        <div className="max-w-lg mx-auto flex items-center justify-between h-12">
          {menuItems.map((item) => (
            <NavItem
              key={item.to}
              to={item.to}
              icon={item.icon}
              label={item.label}
              active={location.pathname === item.to}
            />
          ))}
        </div>
      </nav>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (user) {
        const docRef = doc(db, 'users', user.uid);
        unsubscribeProfile = onSnapshot(docRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          }
          setLoading(false);
        }, (error) => {
          console.error("Error listening to profile:", error);
          setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-600 font-medium animate-pulse">Loading BizOps...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to="/" />} />
        
        <Route path="/" element={user ? <Layout user={user} profile={profile}><DashboardPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/customers" element={user ? <Layout user={user} profile={profile}><CustomerPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/create-booking" element={user ? <Layout user={user} profile={profile}><BookingPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/my-bookings" element={user ? <Layout user={user} profile={profile}><MyBookingsPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/raise-request" element={user ? <Layout user={user} profile={profile}><RaiseRequestPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/services" element={user ? <Layout user={user} profile={profile}><ServiceListPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/profile" element={user ? <Layout user={user} profile={profile}><ProfilePage /></Layout> : <Navigate to="/login" />} />
        <Route path="/policy" element={user ? <Layout user={user} profile={profile}><PolicyPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/referrals" element={user ? <Layout user={user} profile={profile}><ReferralPage /></Layout> : <Navigate to="/login" />} />
        
        {/* Admin Routes */}
        <Route 
          path="/admin" 
          element={user && (profile?.role === 'admin' || user.email === 'princeraj3389@gmail.com') ? <Layout user={user} profile={profile}><AdminDashboardPage /></Layout> : <Navigate to="/" />} 
        />
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}
