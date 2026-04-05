import React, { useState, useEffect, useRef } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile } from '../types';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  Briefcase, 
  Building2, 
  ShieldCheck, 
  Loader2, 
  Edit2, 
  Save, 
  X,
  CreditCard,
  GraduationCap,
  FileText,
  Camera,
  Upload,
  CheckCircle2,
  Lock,
  Plus,
  Minus,
  Globe,
  Gift,
  ChevronRight,
  BadgeCheck,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Link } from 'react-router-dom';
import { GoogleGenAI, Type } from "@google/genai";

const VerifiedBadge = ({ size = 16, className }: { size?: number, className?: string }) => (
  <div className={cn("relative flex items-center justify-center", className)} style={{ width: size, height: size }}>
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <path d="M12 2L14.81 3.62L18 3.17L18.45 6.36L21.27 7.98L20 11L21.27 14.02L18.45 15.64L18 18.83L14.81 18.38L12 20L9.19 18.38L6 18.83L5.55 15.64L2.73 14.02L4 11L2.73 7.98L5.55 6.36L6 3.17L9.19 3.62L12 2Z" fill="#FACC15" />
      <path d="M9 12L11 14L15 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

const InfoItem = ({ 
  icon: Icon, 
  label, 
  value, 
  name, 
  type = "text", 
  isEditing, 
  isFieldLocked, 
  formData, 
  handleChange 
}: { 
  icon: any, 
  label: string, 
  value?: string, 
  name: string, 
  type?: string,
  isEditing: boolean,
  isFieldLocked: (name: string) => boolean,
  formData: any,
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void
}) => {
  const locked = isFieldLocked(name);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-slate-400">
          <Icon size={12} />
          <span className="text-[9px] font-bold uppercase tracking-wider">{label}</span>
        </div>
        {isEditing && locked && (
          <div className="flex items-center gap-1 text-[7px] font-bold text-slate-400 uppercase">
            <Lock size={7} />
            <span>Locked</span>
          </div>
        )}
      </div>
      {isEditing ? (
        name === 'gender' ? (
          <select
            name={name}
            value={(formData as any)[name] || ''}
            onChange={handleChange}
            disabled={locked}
            className={cn(
              "w-full px-2 py-1.5 border rounded-lg text-[10px] font-bold outline-none transition-all",
              locked 
                ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed" 
                : "bg-slate-50 border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            )}
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        ) : (
          <input
            type={type}
            name={name}
            value={(formData as any)[name] || ''}
            onChange={handleChange}
            disabled={locked}
            className={cn(
              "w-full px-2 py-1.5 border rounded-lg text-[10px] font-bold outline-none transition-all",
              locked 
                ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed" 
                : "bg-slate-50 border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            )}
          />
        )
      ) : (
        <p className="text-xs font-bold text-slate-800 ml-4.5 capitalize">{value || 'Not provided'}</p>
      )}
    </div>
  );
};

const DocUpload = ({ 
  label, 
  type, 
  url, 
  verificationStatus, 
  verifyDocument, 
  docInputRef, 
  handleFileChange,
  disabled = false
}: { 
  label: string, 
  type: 'pan' | 'aadhaar' | 'gst' | 'msme', 
  url?: string,
  verificationStatus: any,
  verifyDocument: (type: 'pan' | 'aadhaar') => Promise<void>,
  docInputRef: React.MutableRefObject<{ [key: string]: HTMLInputElement | null }>,
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | 'pan' | 'aadhaar' | 'gst' | 'msme') => Promise<void>,
  disabled?: boolean
}) => {
  const isVerifiable = type === 'pan' || type === 'aadhaar';
  const status = isVerifiable ? verificationStatus[type as 'pan' | 'aadhaar'] : 'idle';

  return (
    <div className={cn(
      "p-3 rounded-xl border flex items-center justify-between group transition-all",
      disabled ? "bg-slate-50 opacity-60 grayscale border-slate-100" : "bg-slate-50 border-slate-100"
    )}>
      <div className="flex items-center gap-2.5">
        <div className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
          url ? (status === 'success' ? "bg-yellow-50" : "bg-emerald-50 text-emerald-600") : "bg-white text-slate-400"
        )}>
          {url ? (
            status === 'success' ? <VerifiedBadge size={16} /> : <FileText size={16} />
          ) : <FileText size={16} />}
        </div>
        <div>
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
          <p className={cn(
            "text-[10px] font-bold",
            status === 'success' ? "text-yellow-600" : (disabled ? "text-slate-400" : "text-slate-800")
          )}>
            {disabled ? "Fill details first" : (url ? (status === 'success' ? "Verified" : "Uploaded") : "Not Uploaded")}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        {url && isVerifiable && status !== 'success' && !disabled && (
          <button 
            onClick={() => verifyDocument(type as 'pan' | 'aadhaar')}
            disabled={status === 'loading'}
            className="px-2 py-1 bg-blue-600 text-white text-[8px] font-black uppercase tracking-widest rounded-md hover:bg-blue-700 transition-all shadow-sm flex items-center gap-1 disabled:opacity-50"
          >
            {status === 'loading' ? <Loader2 className="animate-spin" size={8} /> : <ShieldCheck size={8} />}
            {status === 'loading' ? 'Wait...' : 'Verify'}
          </button>
        )}
        
        {status === 'success' ? (
          <a 
            href={url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-1.5 bg-yellow-100 text-yellow-600 rounded-lg hover:bg-yellow-200 transition-all"
            title="View Verified Document"
          >
            <Eye size={14} />
          </a>
        ) : (
          <div className="flex items-center gap-1.5">
            {url && (
              <a 
                href={url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200 transition-all"
                title="View Uploaded Document"
              >
                <Eye size={14} />
              </a>
            )}
            {!disabled && (
              <button 
                onClick={() => docInputRef.current[type]?.click()}
                className={cn(
                  "p-1.5 rounded-lg transition-all",
                  url ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-white text-blue-600 shadow-sm hover:bg-blue-50"
                )}
                title={url ? "Change Document" : "Upload Document"}
              >
                <Upload size={14} />
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*,.pdf" 
                  ref={el => { docInputRef.current[type] = el; }}
                  onChange={(e) => handleFileChange(e, type)}
                />
              </button>
            )}
            {disabled && (
              <div className="p-1.5 bg-slate-100 text-slate-300 rounded-lg cursor-not-allowed" title="Please fill details first">
                <Lock size={14} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<{
    pan: 'idle' | 'loading' | 'success' | 'error';
    aadhaar: 'idle' | 'loading' | 'success' | 'error';
  }>({ pan: 'idle', aadhaar: 'idle' });
  const [formData, setFormData] = useState<Partial<UserProfile>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    personal: true,
    address: false,
    documents: false,
    identity: true
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<{ [key: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    const fetchProfile = async () => {
      if (!auth.currentUser) return;
      try {
        const docRef = doc(db, 'users', auth.currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          setProfile(data);
          setFormData(data);
          
          // Initialize verification status from persisted data
          setVerificationStatus({
            pan: (data as any).panVerified ? 'success' : 'idle',
            aadhaar: (data as any).aadhaarVerified ? 'success' : 'idle'
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'users');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | 'pan' | 'aadhaar' | 'gst' | 'msme') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (limit to 800KB for Firestore base64 storage)
    if (file.size > 800 * 1024) {
      alert("File is too large. Please upload a file smaller than 800KB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      if (!auth.currentUser || !profile) return;

      setSaving(true);
      try {
        const docRef = doc(db, 'users', auth.currentUser.uid);
        let updateData: any = {};

        if (type === 'photo') {
          updateData.photoURL = base64String;
          setProfile(prev => prev ? { ...prev, photoURL: base64String } : null);
          setFormData(prev => ({ ...prev, photoURL: base64String }));
        } else {
          const docKey = `${type}Url`;
          updateData = {
            documents: {
              ...(profile.documents || {}),
              [docKey]: base64String
            }
          };
          setProfile(prev => prev ? { 
            ...prev, 
            documents: { ...(prev.documents || {}), [docKey]: base64String } 
          } : null);
          // Reset verification status when new document is uploaded
          if (type === 'pan' || type === 'aadhaar') {
            setVerificationStatus(prev => ({ ...prev, [type]: 'idle' }));
          }
        }

        await updateDoc(docRef, updateData);
        alert(`${type.toUpperCase()} uploaded successfully!`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'users');
      } finally {
        setSaving(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const verifyDocument = async (type: 'pan' | 'aadhaar') => {
    const docKey = `${type}Url`;
    const image = profile?.documents?.[docKey as keyof typeof profile.documents];
    if (!image || !profile) return;

    setVerificationStatus(prev => ({ ...prev, [type]: 'loading' }));
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const [header, base64Data] = image.split(',');
      const mimeType = header.split(':')[1].split(';')[0];
      
      const prompt = type === 'pan' 
        ? `Extract the following information from this PAN card image: Name, Date of Birth (DD/MM/YYYY), Gender, and PAN Number. 
           Return the data in JSON format with keys: name, dob, gender, panNumber. 
           Gender should be 'male', 'female', or 'other'.`
        : `Extract the following information from this Aadhaar card image: Name, Date of Birth (DD/MM/YYYY), and Gender. 
           Return the data in JSON format with keys: name, dob, gender. 
           Gender should be 'male', 'female', or 'other'.`;

      const schemaProperties: any = {
        name: { type: Type.STRING },
        dob: { type: Type.STRING },
        gender: { type: Type.STRING },
      };

      if (type === 'pan') {
        schemaProperties.panNumber = { type: Type.STRING };
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { text: prompt },
          { inlineData: { data: base64Data, mimeType } }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: type === 'pan' ? ["name", "dob", "gender", "panNumber"] : ["name", "dob", "gender"]
          }
        }
      });

      const result = JSON.parse(response.text || '{}');
      
      // Compare with profile data
      const nameMatch = result.name?.toLowerCase().includes(profile.name.toLowerCase()) || profile.name.toLowerCase().includes(result.name?.toLowerCase());
      
      // Normalize DOB for comparison (assuming DD/MM/YYYY from AI and YYYY-MM-DD from profile)
      const [d, m, y] = result.dob?.split('/') || [];
      const aiDob = y && m && d ? `${y}-${m}-${d}` : '';
      const dobMatch = aiDob === profile.dob;
      
      const genderMatch = result.gender?.toLowerCase() === profile.gender.toLowerCase();
      
      let panMatch = true;
      if (type === 'pan') {
        panMatch = result.panNumber?.replace(/\s/g, '').toUpperCase() === profile.pan.toUpperCase();
      }

      if (nameMatch && dobMatch && genderMatch && panMatch) {
        setVerificationStatus(prev => ({ ...prev, [type]: 'success' }));
        
        // Persist individual verification status
        const updateData: any = { [`${type}Verified`]: true };
        
        // Check if both are now verified
        const isPanVerified = type === 'pan' || (profile as any).panVerified;
        const isAadhaarVerified = type === 'aadhaar' || (profile as any).aadhaarVerified;
        
        if (isPanVerified && isAadhaarVerified) {
          updateData.isVerified = true;
          setProfile(prev => prev ? { ...prev, isVerified: true, [`${type}Verified`]: true } : null);
        } else {
          setProfile(prev => prev ? { ...prev, [`${type}Verified`]: true } : null);
        }

        await updateDoc(doc(db, 'users', profile.uid), updateData);
        alert(`${type.toUpperCase()} verified successfully!`);
      } else {
        setVerificationStatus(prev => ({ ...prev, [type]: 'error' }));
        let errorMsg = `Mismatch found in ${type.toUpperCase()} card: `;
        if (!nameMatch) errorMsg += "Name ";
        if (!dobMatch) errorMsg += "DOB ";
        if (!genderMatch) errorMsg += "Gender ";
        if (!panMatch) errorMsg += "PAN Number ";
        alert(errorMsg);
      }
    } catch (error) {
      console.error(`AI Verification Error (${type}):`, error);
      setVerificationStatus(prev => ({ ...prev, [type]: 'error' }));
      alert(`AI Verification failed for ${type.toUpperCase()}`);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser || !profile) return;
    setSaving(true);
    try {
      const docRef = doc(db, 'users', auth.currentUser.uid);
      await updateDoc(docRef, formData);
      setProfile({ ...profile, ...formData } as UserProfile);
      setIsEditing(false);
      alert("Profile updated successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="animate-spin text-blue-600" size={32} />
        <p className="text-slate-500 font-medium animate-pulse">Loading profile...</p>
      </div>
    );
  }

  const isFieldLocked = (name: string) => {
    // If the field has a value in the original profile, it's locked
    return !!(profile as any)[name];
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6 pb-20"
    >
      {/* Profile Header Card */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-600 relative">
          <div className="absolute -bottom-12 left-8">
            <div className="relative group">
              <div className="w-24 h-24 rounded-3xl bg-white p-1 shadow-2xl">
                <div className="w-full h-full rounded-2xl bg-slate-100 flex items-center justify-center text-blue-600 font-black text-3xl overflow-hidden">
                  {profile?.photoURL ? (
                    <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    profile?.name?.charAt(0)
                  )}
                </div>
              </div>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-blue-600 text-white rounded-xl shadow-lg border-2 border-white hover:bg-blue-700 transition-all scale-90 group-hover:scale-100"
              >
                <Camera size={16} />
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*" 
                  ref={fileInputRef}
                  onChange={(e) => handleFileChange(e, 'photo')}
                />
              </button>
            </div>
          </div>
          <div className="absolute top-4 right-6 flex flex-col gap-2">
            <button 
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              disabled={saving}
              className={cn(
                "px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-lg",
                isEditing 
                  ? "bg-emerald-500 text-white shadow-emerald-200 hover:bg-emerald-600" 
                  : "bg-white/20 text-white backdrop-blur-md hover:bg-white/30"
              )}
            >
              {saving ? <Loader2 className="animate-spin" size={14} /> : (isEditing ? <Save size={14} /> : <Edit2 size={14} />)}
              {isEditing ? "Save Changes" : "Edit Profile"}
            </button>
            {isEditing && (
              <button 
                onClick={() => { setIsEditing(false); setFormData(profile || {}); }}
                className="px-5 py-2.5 bg-white/10 text-white backdrop-blur-md rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-white/20 transition-all"
              >
                <X size={14} />
                Cancel
              </button>
            )}
          </div>
        </div>
        
        <div className="pt-16 pb-8 px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-800 tracking-tight">{profile?.name}</h1>
                {profile?.isVerified && (
                  <VerifiedBadge size={24} className="drop-shadow-sm" />
                )}
              </div>
              <div className="flex items-center gap-4 mt-1">
                <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                  <Mail size={14} />
                  {profile?.email}
                </div>
                <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                  <Phone size={14} />
                  {profile?.mobile}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={cn(
                "px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5",
                profile?.isVerified ? "bg-yellow-50 text-yellow-700 border border-yellow-100" : 
                profile?.paid ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : 
                "bg-amber-50 text-amber-600 border border-amber-100"
              )}>
                {profile?.isVerified ? (
                  <>
                    <VerifiedBadge size={12} />
                    Verified Member
                  </>
                ) : profile?.paid ? "Premium Member" : "Free Account"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Details */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
            <button 
              onClick={() => setExpandedSections(prev => ({ ...prev, personal: !prev.personal }))}
              className="w-full p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                  <User size={18} />
                </div>
                <h3 className="text-base font-bold text-slate-800">Personal Information</h3>
              </div>
              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                {expandedSections.personal ? <Minus size={14} /> : <Plus size={14} />}
              </div>
            </button>
            
            <AnimatePresence>
              {expandedSections.personal && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-6 pt-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <InfoItem icon={Calendar} label="Date of Birth" value={profile?.dob} name="dob" type="date" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={User} label="Gender" value={profile?.gender} name="gender" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={GraduationCap} label="Education" value={profile?.education} name="education" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={Briefcase} label="Occupation" value={profile?.occupation} name="occupation" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
            <button 
              onClick={() => setExpandedSections(prev => ({ ...prev, address: !prev.address }))}
              className="w-full p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                  <MapPin size={18} />
                </div>
                <h3 className="text-base font-bold text-slate-800">Address Details</h3>
              </div>
              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                {expandedSections.address ? <Minus size={14} /> : <Plus size={14} />}
              </div>
            </button>
            
            <AnimatePresence>
              {expandedSections.address && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-6 pt-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="sm:col-span-2">
                        <InfoItem icon={MapPin} label="Full Address" value={profile?.address} name="address" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      </div>
                      <InfoItem icon={Building2} label="City" value={profile?.city} name="city" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={Building2} label="State" value={profile?.state} name="state" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={MapPin} label="Pincode" value={profile?.pincode} name="pincode" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Document Upload Section */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
            <button 
              onClick={() => setExpandedSections(prev => ({ ...prev, documents: !prev.documents }))}
              className="w-full p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center text-amber-600">
                  <Upload size={18} />
                </div>
                <h3 className="text-base font-bold text-slate-800">Document Uploads</h3>
              </div>
              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                {expandedSections.documents ? <Minus size={14} /> : <Plus size={14} />}
              </div>
            </button>
            
            <AnimatePresence>
              {expandedSections.documents && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-6 pt-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <DocUpload label="PAN Card" type="pan" url={profile?.documents?.panUrl} verificationStatus={verificationStatus} verifyDocument={verifyDocument} docInputRef={docInputRef} handleFileChange={handleFileChange} disabled={!profile?.pan} />
                      <DocUpload label="Aadhaar Card" type="aadhaar" url={profile?.documents?.aadhaarUrl} verificationStatus={verificationStatus} verifyDocument={verifyDocument} docInputRef={docInputRef} handleFileChange={handleFileChange} disabled={!profile?.aadhaar} />
                      <DocUpload label="GST Certificate" type="gst" url={profile?.documents?.gstUrl} verificationStatus={verificationStatus} verifyDocument={verifyDocument} docInputRef={docInputRef} handleFileChange={handleFileChange} disabled={!profile?.gst} />
                      <DocUpload label="MSME Certificate" type="msme" url={profile?.documents?.msmeUrl} verificationStatus={verificationStatus} verifyDocument={verifyDocument} docInputRef={docInputRef} handleFileChange={handleFileChange} disabled={!profile?.msme} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Identity & Tax */}
        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
            <button 
              onClick={() => setExpandedSections(prev => ({ ...prev, identity: !prev.identity }))}
              className="w-full p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600">
                  <ShieldCheck size={18} />
                </div>
                <h3 className="text-base font-bold text-slate-800">Identity & Tax</h3>
              </div>
              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                {expandedSections.identity ? <Minus size={14} /> : <Plus size={14} />}
              </div>
            </button>
            
            <AnimatePresence>
              {expandedSections.identity && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-6 pt-0">
                    <div className="space-y-6">
                      <InfoItem icon={CreditCard} label="PAN Number" value={profile?.pan} name="pan" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={CreditCard} label="Aadhaar Number" value={profile?.aadhaar} name="aadhaar" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={Building2} label="GST Number" value={profile?.gst} name="gst" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                      <InfoItem icon={Building2} label="MSME Number" value={profile?.msme} name="msme" isEditing={isEditing} isFieldLocked={isFieldLocked} formData={formData} handleChange={handleChange} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="bg-blue-600 p-6 rounded-[2rem] shadow-lg shadow-blue-200 text-white space-y-4">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm">Account Security</h4>
              <p className="text-[10px] text-blue-100 mt-1">Your data is encrypted and stored securely using industry standards.</p>
            </div>
            <button className="w-full py-2.5 bg-white text-blue-600 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-blue-50 transition-colors">
              Change Password
            </button>
          </div>

          <Link to="/policy" className="block bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4 hover:border-blue-200 transition-all group">
            <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all">
              <FileText size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-800">Policies & Support</h4>
              <p className="text-[10px] text-slate-500 mt-1">Terms, Refunds, and Contact Information.</p>
            </div>
          </Link>

          {/* Refer & Earn */}
          <Link 
            to="/referrals"
            className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2rem] p-6 shadow-xl shadow-blue-200 flex items-center justify-between group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-white backdrop-blur-md">
                <Gift size={24} />
              </div>
              <div>
                <h3 className="text-white font-bold">Refer & Earn</h3>
                <p className="text-blue-100 text-[10px]">Earn up to 40% commission</p>
              </div>
            </div>
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur-md group-hover:translate-x-1 transition-transform">
              <ChevronRight size={16} />
            </div>
          </Link>

        </div>
      </div>
    </motion.div>
  );
}
