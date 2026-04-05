import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Calendar, 
  MapPin, 
  Briefcase, 
  Building2, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft,
  Loader2,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

const EDUCATION_OPTIONS = [
  "High School",
  "Intermediate (10+2)",
  "Diploma",
  "Bachelor's Degree",
  "Master's Degree",
  "PhD / Doctorate",
  "Professional Certification",
  "Other"
];

const OCCUPATION_OPTIONS = [
  "Student",
  "Salaried Employee",
  "Self-Employed Professional",
  "Business Owner",
  "Freelancer",
  "Retired",
  "Homemaker",
  "Unemployed",
  "Other"
];

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    password: '',
    dob: '',
    gender: 'male',
    pincode: '',
    city: '',
    state: '',
    address: '',
    education: '',
    occupation: '',
    pan: '',
    aadhaar: '',
    hasGst: 'no',
    gst: '',
    hasMsme: 'no',
    msme: '',
    referralCode: '',
    agreed: false
  });

  const navigate = useNavigate();

  // Auto-fill referral code from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      setFormData(prev => ({ ...prev, referralCode: ref.toUpperCase() }));
    }
  }, []);

  // Pincode API Integration
  useEffect(() => {
    const fetchPincodeData = async () => {
      if (formData.pincode.length === 6) {
        setPincodeLoading(true);
        try {
          const response = await fetch(`https://api.postalpincode.in/pincode/${formData.pincode}`);
          const data = await response.json();
          
          if (data[0].Status === "Success") {
            const postOffice = data[0].PostOffice[0];
            setFormData(prev => ({
              ...prev,
              city: postOffice.District,
              state: postOffice.State
            }));
            setErrors(prev => ({ ...prev, pincode: '' }));
          } else {
            setErrors(prev => ({ ...prev, pincode: 'Invalid Pincode' }));
          }
        } catch (error) {
          console.error("Pincode fetch error:", error);
        } finally {
          setPincodeLoading(false);
        }
      }
    };

    fetchPincodeData();
  }, [formData.pincode]);

  const validateEmail = (email: string) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    // Mobile number restriction: 10 digits only numericals
    if (name === 'mobile') {
      const cleaned = value.replace(/\D/g, '').slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: cleaned }));
      return;
    }

    // Pincode restriction: 6 digits only numericals
    if (name === 'pincode') {
      const cleaned = value.replace(/\D/g, '').slice(0, 6);
      setFormData(prev => ({ ...prev, [name]: cleaned }));
      return;
    }

    // PAN restriction: 10 characters uppercase
    if (name === 'pan') {
      const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: cleaned }));
      return;
    }

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateStep = () => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.name.trim()) newErrors.name = "Name is required";
      if (formData.mobile.length !== 10) newErrors.mobile = "Enter a valid 10-digit mobile number";
      if (!validateEmail(formData.email)) newErrors.email = "Enter a valid email address";
      if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    } else if (step === 2) {
      if (!formData.dob) newErrors.dob = "Date of birth is required";
      if (formData.pincode.length !== 6) newErrors.pincode = "Enter a valid 6-digit pincode";
      if (!formData.city) newErrors.city = "City is required";
      if (!formData.state) newErrors.state = "State is required";
      if (!formData.address.trim()) newErrors.address = "Address is required";
    } else if (step === 3) {
      if (!formData.education) newErrors.education = "Please select your education";
      if (!formData.occupation) newErrors.occupation = "Please select your occupation";
      if (!formData.pan.match(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)) newErrors.pan = "Enter a valid PAN number";
      if (formData.aadhaar.replace(/\s/g, '').length !== 12) newErrors.aadhaar = "Enter a valid 12-digit Aadhaar number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep(prev => prev + 1);
    }
  };

  const handleBack = () => setStep(prev => prev - 1);

  const handleRegister = async () => {
    if (!formData.agreed) {
      alert("Please agree to the Terms & Conditions");
      return;
    }
    
    if (validateStep()) {
      await handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    const path = 'users';
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;

      // Generate unique referral code for the new user (3 letters of First Name + last 3 digits of mobile)
      const firstNamePart = formData.name.trim().split(' ')[0].substring(0, 3).toUpperCase();
      const mobilePart = formData.mobile.trim().slice(-3);
      const myReferralCode = `${firstNamePart}${mobilePart}`;
      
      let referredByUid = '';
      
      // Check if referral code was provided
      if (formData.referralCode) {
        const refDoc = await getDoc(doc(db, 'referralCodes', formData.referralCode.toUpperCase()));
        if (refDoc.exists()) {
          referredByUid = refDoc.data().uid;
        }
      }

      const profileData = {
        uid: user.uid,
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email,
        dob: formData.dob,
        gender: formData.gender,
        pincode: formData.pincode,
        city: formData.city,
        state: formData.state,
        address: formData.address,
        education: formData.education,
        occupation: formData.occupation,
        pan: formData.pan.toUpperCase(),
        aadhaar: formData.aadhaar.replace(/\s/g, ''),
        gst: formData.hasGst === 'yes' ? formData.gst : '',
        msme: formData.hasMsme === 'yes' ? formData.msme : '',
        isVerified: false,
        paid: true,
        role: 'user',
        referralCode: myReferralCode,
        referredBy: referredByUid || null,
        referralEarnings: 0,
        referralCount: 0,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, path, user.uid), profileData);
      
      // Map the new referral code
      await setDoc(doc(db, 'referralCodes', myReferralCode), {
        uid: user.uid,
        name: formData.name
      });

      // Handle referral commission for registration (40% of registration fee)
      if (referredByUid) {
        const commissionAmount = 400; 
        const commissionId = `reg_${user.uid}`;
        
        await setDoc(doc(db, 'commissions', commissionId), {
          id: commissionId,
          referrerId: referredByUid,
          referredUserId: user.uid,
          referredUserName: formData.name,
          type: 'registration',
          amount: commissionAmount,
          status: 'pending',
          createdAt: new Date().toISOString()
        });

        await updateDoc(doc(db, 'users', referredByUid), {
          referralEarnings: increment(commissionAmount),
          referralCount: increment(1)
        });
      }

      navigate('/login');
    } catch (error: any) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (name: string) => cn(
    "w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-bold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all",
    errors[name] ? "border-red-500 bg-red-50" : "border-slate-200"
  );
  const labelClass = "text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1 mb-0.5 block";

  const ErrorMsg = ({ name }: { name: string }) => errors[name] ? (
    <p className="text-[10px] text-red-500 font-bold mt-1 ml-1 flex items-center gap-1">
      <AlertCircle size={10} />
      {errors[name]}
    </p>
  ) : null;

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 py-8">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl bg-white rounded-2xl shadow-xl shadow-slate-200/50 overflow-hidden"
      >
        <div className="p-6 lg:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-black text-slate-800">Create Account</h1>
              <p className="text-slate-500 text-[10px] mt-0.5 uppercase font-bold tracking-widest">Step {step} of 4</p>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={cn("h-1 rounded-full transition-all duration-300", step >= i ? "w-6 bg-blue-600" : "w-3 bg-slate-100")} />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className={labelClass}>Full Name</label>
                    <input name="name" value={formData.name} onChange={handleChange} className={inputClass('name')} placeholder="John Doe" />
                    <ErrorMsg name="name" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Mobile Number</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">+91</span>
                      <input name="mobile" value={formData.mobile} onChange={handleChange} className={cn(inputClass('mobile'), "pl-10")} placeholder="0000000000" />
                    </div>
                    <ErrorMsg name="mobile" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Email Address</label>
                    <input name="email" type="email" value={formData.email} onChange={handleChange} className={inputClass('email')} placeholder="john@example.com" />
                    <ErrorMsg name="email" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Password</label>
                    <input name="password" type="password" value={formData.password} onChange={handleChange} className={inputClass('password')} placeholder="••••••••" />
                    <ErrorMsg name="password" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Referral Code (Optional)</label>
                    <input name="referralCode" value={formData.referralCode} onChange={handleChange} className={cn(inputClass('referralCode'), "uppercase")} placeholder="REF123" />
                  </div>
                </div>
                <button onClick={handleNext} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2 group text-xs uppercase tracking-widest">
                  <span>Continue</span>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className={labelClass}>Date of Birth</label>
                    <input name="dob" type="date" value={formData.dob} onChange={handleChange} className={inputClass('dob')} />
                    <ErrorMsg name="dob" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Gender</label>
                    <select name="gender" value={formData.gender} onChange={handleChange} className={inputClass('gender')}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Pincode</label>
                    <div className="relative">
                      <input name="pincode" value={formData.pincode} onChange={handleChange} className={inputClass('pincode')} placeholder="000000" />
                      {pincodeLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-blue-600" size={14} />}
                    </div>
                    <ErrorMsg name="pincode" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>City</label>
                    <input name="city" value={formData.city} onChange={handleChange} className={cn(inputClass('city'), "bg-slate-100")} placeholder="Mumbai" readOnly />
                    <ErrorMsg name="city" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>State</label>
                    <input name="state" value={formData.state} onChange={handleChange} className={cn(inputClass('state'), "bg-slate-100")} placeholder="Maharashtra" readOnly />
                    <ErrorMsg name="state" />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className={labelClass}>Full Address</label>
                    <textarea name="address" value={formData.address} onChange={handleChange} className={cn(inputClass('address'), "h-20 resize-none")} placeholder="Building, Street, Area..." />
                    <ErrorMsg name="address" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={handleBack} className="flex-1 bg-slate-100 text-slate-600 font-bold py-3 rounded-xl text-xs uppercase tracking-widest">Back</button>
                  <button onClick={handleNext} className="flex-[2] bg-blue-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2 group text-xs uppercase tracking-widest">
                    <span>Continue</span>
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className={labelClass}>Education</label>
                    <select name="education" value={formData.education} onChange={handleChange} className={inputClass('education')}>
                      <option value="">Select Education</option>
                      {EDUCATION_OPTIONS.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                    <ErrorMsg name="education" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Occupation</label>
                    <select name="occupation" value={formData.occupation} onChange={handleChange} className={inputClass('occupation')}>
                      <option value="">Select Occupation</option>
                      {OCCUPATION_OPTIONS.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                    <ErrorMsg name="occupation" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>PAN Card Number</label>
                    <input name="pan" value={formData.pan} onChange={handleChange} className={cn(inputClass('pan'), "uppercase")} placeholder="ABCDE1234F" />
                    <ErrorMsg name="pan" />
                  </div>
                  <div className="space-y-1">
                    <label className={labelClass}>Aadhaar Number</label>
                    <input name="aadhaar" value={formData.aadhaar} onChange={handleChange} className={inputClass('aadhaar')} placeholder="0000 0000 0000" />
                    <ErrorMsg name="aadhaar" />
                  </div>
                  
                  <div className="space-y-3 md:col-span-2 p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Do you have GST Registration?</span>
                      <div className="flex gap-3">
                        {['yes', 'no'].map(opt => (
                          <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                            <input type="radio" name="hasGst" value={opt} checked={formData.hasGst === opt} onChange={handleChange} className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-xs font-medium capitalize">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    {formData.hasGst === 'yes' && (
                      <input name="gst" value={formData.gst} onChange={handleChange} className={inputClass('gst')} placeholder="Enter GST Number" />
                    )}

                    <div className="h-px bg-slate-200 my-1" />

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Do you have MSME Registration?</span>
                      <div className="flex gap-3">
                        {['yes', 'no'].map(opt => (
                          <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                            <input type="radio" name="hasMsme" value={opt} checked={formData.hasMsme === opt} onChange={handleChange} className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-xs font-medium capitalize">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    {formData.hasMsme === 'yes' && (
                      <input name="msme" value={formData.msme} onChange={handleChange} className={inputClass('msme')} placeholder="Enter MSME Number" />
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={handleBack} className="flex-1 bg-slate-100 text-slate-600 font-bold py-3 rounded-xl text-xs uppercase tracking-widest">Back</button>
                  <button onClick={handleNext} className="flex-[2] bg-blue-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2 group text-xs uppercase tracking-widest">
                    <span>Continue</span>
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 text-center">
                  <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white mx-auto mb-3 shadow-lg shadow-blue-200">
                    <ShieldCheck size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">Final Step: Verification</h3>
                  <p className="text-slate-600 text-xs mt-1">Your account will be ready for use instantly.</p>
                </div>

                <div className="space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      name="agreed" 
                      checked={formData.agreed} 
                      onChange={handleChange} 
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                    />
                    <span className="text-[11px] text-slate-600 leading-relaxed group-hover:text-slate-800 transition-colors">
                      I agree to the <span className="text-blue-600 font-bold">Terms & Conditions</span> and privacy policy of BizOps.
                    </span>
                  </label>

                  <div className="flex gap-3">
                    <button onClick={handleBack} className="flex-1 bg-slate-100 text-slate-600 font-bold py-3 rounded-xl text-xs uppercase tracking-widest">Back</button>
                    <button 
                      onClick={handleRegister} 
                      disabled={loading}
                      className="flex-[2] bg-blue-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:opacity-50 text-xs uppercase tracking-widest"
                    >
                      {loading ? <Loader2 className="animate-spin" size={16} /> : (
                        <>
                          <CheckCircle2 size={16} />
                          <span>Complete Registration</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="mt-6 text-center text-slate-500 text-xs">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-bold hover:underline">Login</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
