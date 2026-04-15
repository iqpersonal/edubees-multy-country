export interface User {
    id: string;
    phoneNumber: string;
    role: 'student' | 'tutor' | 'creator' | 'admin' | 'super-admin';
    name?: string;
    email?: string;
    createdAt: string;
    walletBalance: number;
    isVerified?: boolean;
}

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
    subscriptionTier: 'free' | 'pro' | 'business';
}
