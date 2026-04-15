import { Timestamp } from 'firebase-admin/firestore';

export interface DigitalProduct {
  id?: string;
  creatorId: string;
  creatorName: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  fileUrl: string;
  fileType: string;
  fileName: string;
  fileSizeBytes: number;
  coverImage?: string;
  tags: string[];
  category: string;
  downloadCount: number;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Purchase {
  id?: string;
  userId: string;
  userName: string;
  productId: string;
  creatorId: string;
  amount: number;
  currency: string;
  paymentStatus: 'pending' | 'paid' | 'free';
  downloadUrl: string;
  downloadCount: number;
  purchasedAt: Timestamp;
}