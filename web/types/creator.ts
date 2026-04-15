export type UserRole = 'student' | 'teacher' | 'tutor' | 'creator' | 'admin' | 'super-admin';

export type CreatorSubscriptionTier = 'free' | 'pro' | 'business';

export interface CreatorProfile {
  brandName: string;
  tagline: string;
  bio: string;
  profileBanner?: string;
  socialLinks: {
    website?: string;
    youtube?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
  };
  categories: string[];
  isCreatorVerified: boolean;
  creatorSince?: string;
  totalMembers: number;
  totalRevenue: number;
  subscriptionTier: CreatorSubscriptionTier;
}

export interface CreatorSubscription {
  uid: string;
  plan: CreatorSubscriptionTier;
  status: 'active' | 'cancelled' | 'past_due' | 'trialing';
  billingCycle: 'monthly' | 'yearly';
  startDate: string;
  expiresAt: string;
  stripeSubscriptionId?: string;
  cancelledAt?: string;
}

export interface PlatformPlan {
  id: string;
  name: string;
  tier: CreatorSubscriptionTier;
  price: {
    monthly: number;
    yearly: number;
    currency: string;
  };
  features: string[];
  limits: {
    maxCourses: number;
    maxMembers: number;
    maxStorageGb: number;
    commissionRate: number;
    customBranding: boolean;
    analytics: boolean;
    prioritySupport: boolean;
  };
}