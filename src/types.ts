export interface UserProfile {
  uid: string;
  name: string;
  mobile: string;
  email: string;
  dob: string;
  gender: 'male' | 'female' | 'other';
  pincode: string;
  city: string;
  state: string;
  address: string;
  education: string;
  occupation: string;
  pan: string;
  aadhaar: string;
  gst?: string;
  msme?: string;
  photoURL?: string;
  documents?: {
    panUrl?: string;
    aadhaarUrl?: string;
    gstUrl?: string;
    msmeUrl?: string;
  };
  isVerified: boolean;
  panVerified?: boolean;
  aadhaarVerified?: boolean;
  paid: boolean;
  referralCode: string;
  referredBy?: string;
  referralEarnings: number;
  referralCount: number;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  pincode: string;
  city: string;
  state: string;
  address: string;
  aadhaar: string;
  createdBy: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  serviceCategory: string;
  serviceName: string;
  price: number;
  status: 'created' | 'processing' | 'pending' | 'cancelled_customer' | 'cancelled_company';
  documents: { name: string; url: string; verified: boolean; aiCheck?: string }[];
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRequest {
  id: string;
  type: 'customer' | 'booking' | 'complaint';
  targetId?: string; // customerId or bookingId
  subject: string;
  message: string;
  status: 'open' | 'in-progress' | 'closed';
  userId: string;
  comments: { text: string; author: string; timestamp: string }[];
  createdAt: string;
}

export interface Service {
  id: string;
  category: string;
  name: string;
  price: number;
  requiredDocuments: string[];
}

export interface ReferralCommission {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredUserName: string;
  type: 'registration' | 'service';
  amount: number;
  status: 'pending' | 'paid';
  serviceName?: string;
  createdAt: string;
}
