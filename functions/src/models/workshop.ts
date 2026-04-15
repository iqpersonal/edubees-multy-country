import { Timestamp } from 'firebase-admin/firestore';

export interface Workshop {
  id?: string;
  title: string;
  description: string;
  creatorId: string;
  creatorName: string;
  scheduledAt: Timestamp;
  duration: number; // minutes
  price: number;
  currency: string;
  maxAttendees: number;
  registeredCount: number;
  status: 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled';
  coverImage: string;
  tags: string[];
  subject: string;
  level: string;
  recordingUrl: string;
  agoraChannelName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WorkshopRegistration {
  id?: string;
  workshopId: string;
  userId: string;
  userName: string;
  paymentStatus: 'pending' | 'paid' | 'free';
  attended: boolean;
  registeredAt: Timestamp;
}