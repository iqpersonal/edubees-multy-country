import { Timestamp } from 'firebase-admin/firestore';

export interface MembershipPlan {
  id?: string;
  creatorId: string;
  creatorName: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly';
  benefits: string[];
  gatedCourseIds: string[];
  gatedCommunityIds: string[];
  gatedWorkshopAccess: boolean;
  isActive: boolean;
  subscriberCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Membership {
  id?: string;
  userId: string;
  userName: string;
  planId: string;
  creatorId: string;
  status: 'active' | 'cancelled' | 'past_due' | 'expired';
  startDate: Timestamp;
  renewDate: Timestamp;
  cancelledAt?: Timestamp;
  paymentMethod?: string;
  stripeSubscriptionId?: string;
}