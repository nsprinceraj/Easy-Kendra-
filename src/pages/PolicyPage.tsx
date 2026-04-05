import React from 'react';
import { 
  Shield, 
  FileText, 
  RefreshCcw, 
  Mail, 
  MessageCircle, 
  ArrowLeft,
  ChevronRight,
  Info
} from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function PolicyPage() {
  const navigate = useNavigate();

  const Section = ({ icon: Icon, title, children }: { icon: any, title: string, children: React.ReactNode }) => (
    <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
          <Icon size={20} />
        </div>
        <h3 className="text-lg font-black text-slate-800 tracking-tight">{title}</h3>
      </div>
      <div className="text-slate-600 text-sm leading-relaxed space-y-4">
        {children}
      </div>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6 pb-10"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-2">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Policies & Support</h1>
          <p className="text-slate-500 text-xs font-medium">Terms, Refunds, and Contact Information</p>
        </div>
      </div>

      {/* Contact Us */}
      <Section icon={MessageCircle} title="Contact Us">
        <p>We are here to help you with any queries or concerns regarding our services. Feel free to reach out to us through the following channels:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <a 
            href="mailto:info@easykendra.com" 
            className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all group"
          >
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
              <Mail size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Us</p>
              <p className="text-sm font-black text-slate-800">info@easykendra.com</p>
            </div>
          </a>
          <a 
            href="https://wa.me/918750857313" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-all group"
          >
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <MessageCircle size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">WhatsApp</p>
              <p className="text-sm font-black text-slate-800">+91-8750857313</p>
            </div>
          </a>
        </div>
      </Section>

      {/* Terms & Conditions */}
      <Section icon={FileText} title="Terms & Conditions">
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
            <p className="text-xs font-bold text-blue-800">Please read these terms carefully before using our services. By accessing BizOps, you agree to be bound by these terms.</p>
          </div>
          
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
              1. Service Description
            </h4>
            <p className="ml-3.5">BizOps (EasyKendra) provides a platform for business documentation, registration, and consulting services. We act as facilitators between users and various professional services.</p>
            
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
              2. User Obligations
            </h4>
            <p className="ml-3.5">Users must provide accurate, current, and complete information for all service requests. Any delay or rejection due to incorrect information is the sole responsibility of the user.</p>
            
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
              3. Privacy & Data
            </h4>
            <p className="ml-3.5">Your data security is our priority. We use industry-standard encryption to protect your documents. However, users are responsible for maintaining the confidentiality of their account credentials.</p>
            
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
              4. Limitation of Liability
            </h4>
            <p className="ml-3.5">BizOps shall not be liable for any indirect, incidental, or consequential damages resulting from the use or inability to use our services or for the cost of procurement of substitute services.</p>
          </div>
        </div>
      </Section>

      {/* Refunds & Cancellations */}
      <Section icon={RefreshCcw} title="Refunds & Cancellations">
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
            <p className="text-xs font-bold text-amber-800">Our refund policy is designed to be fair to both our customers and our service partners.</p>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-amber-600 rounded-full" />
              Cancellation Policy
            </h4>
            <p className="ml-3.5">You can cancel a service request within 2 hours of booking, provided the processing has not yet started. Once the "Processing" status is initiated, cancellations may not be possible.</p>

            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-amber-600 rounded-full" />
              Refund Eligibility
            </h4>
            <ul className="ml-3.5 list-disc list-inside space-y-1">
              <li>Full refund if the service is cancelled within the allowed window.</li>
              <li>Partial refund (excluding government fees and processing charges) if the application is rejected due to technical reasons from our end.</li>
              <li>No refund if the application is rejected due to incorrect/fraudulent documents provided by the user.</li>
            </ul>

            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-amber-600 rounded-full" />
              Processing Time
            </h4>
            <p className="ml-3.5">Approved refunds will be processed within 5-7 business days and will be credited back to the original payment method used during the booking.</p>
          </div>
        </div>
      </Section>

      {/* Footer Info */}
      <div className="text-center py-4">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">© 2026 BizOps by EasyKendra • All Rights Reserved</p>
      </div>
    </motion.div>
  );
}
