import { firebaseAdmin } from '../config/firebase';

export interface PlatformPlan {
    id: string;
    name: string;
    tier: 'free' | 'pro' | 'business';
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

export interface CreatorSubscription {
    uid: string;
    planId: string;
    tier: 'free' | 'pro' | 'business';
    status: 'active' | 'cancelled' | 'past_due' | 'trialing';
    billingCycle: 'monthly' | 'yearly';
    startDate: string;
    expiresAt: string;
    stripeSubscriptionId?: string;
    cancelledAt?: string;
}

const DEFAULT_PLANS: PlatformPlan[] = [
    {
        id: 'free',
        name: 'Free',
        tier: 'free',
        price: { monthly: 0, yearly: 0, currency: 'USD' },
        features: [
            'Up to 2 courses',
            'Up to 50 members',
            '1 GB storage',
            'Basic analytics',
            '15% platform commission',
        ],
        limits: {
            maxCourses: 2,
            maxMembers: 50,
            maxStorageGb: 1,
            commissionRate: 15,
            customBranding: false,
            analytics: false,
            prioritySupport: false,
        },
    },
    {
        id: 'pro',
        name: 'Pro',
        tier: 'pro',
        price: { monthly: 29, yearly: 290, currency: 'USD' },
        features: [
            'Unlimited courses',
            'Up to 1,000 members',
            '50 GB storage',
            'Advanced analytics',
            '8% platform commission',
            'Custom branding',
            'Email support',
        ],
        limits: {
            maxCourses: -1,
            maxMembers: 1000,
            maxStorageGb: 50,
            commissionRate: 8,
            customBranding: true,
            analytics: true,
            prioritySupport: false,
        },
    },
    {
        id: 'business',
        name: 'Business',
        tier: 'business',
        price: { monthly: 99, yearly: 990, currency: 'USD' },
        features: [
            'Unlimited courses',
            'Unlimited members',
            '500 GB storage',
            'Full analytics suite',
            '3% platform commission',
            'Custom branding & domain',
            'Priority support',
            'API access',
        ],
        limits: {
            maxCourses: -1,
            maxMembers: -1,
            maxStorageGb: 500,
            commissionRate: 3,
            customBranding: true,
            analytics: true,
            prioritySupport: true,
        },
    },
];

export class CreatorSubscriptionService {
    private db = firebaseAdmin.firestore();

    async seedPlans(): Promise<void> {
        const batch = this.db.batch();
        for (const plan of DEFAULT_PLANS) {
            batch.set(this.db.collection('platformPlans').doc(plan.id), plan);
        }
        await batch.commit();
    }

    async getPlans(): Promise<PlatformPlan[]> {
        const snapshot = await this.db.collection('platformPlans').get();
        if (snapshot.empty) {
            await this.seedPlans();
            return DEFAULT_PLANS;
        }
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PlatformPlan));
    }

    async getSubscription(uid: string): Promise<CreatorSubscription | null> {
        const doc = await this.db.collection('creatorSubscriptions').doc(uid).get();
        if (!doc.exists) return null;
        return doc.data() as CreatorSubscription;
    }

    async createFreeSubscription(uid: string): Promise<CreatorSubscription> {
        const sub: CreatorSubscription = {
            uid,
            planId: 'free',
            tier: 'free',
            status: 'active',
            billingCycle: 'monthly',
            startDate: new Date().toISOString(),
            expiresAt: '',
        };
        await this.db.collection('creatorSubscriptions').doc(uid).set(sub);
        return sub;
    }

    async upgradePlan(uid: string, tier: 'pro' | 'business', billingCycle: 'monthly' | 'yearly'): Promise<CreatorSubscription> {
        // In production this would integrate with Stripe Billing
        const now = new Date();
        const expiresAt = new Date(now);
        if (billingCycle === 'monthly') {
            expiresAt.setMonth(expiresAt.getMonth() + 1);
        } else {
            expiresAt.setFullYear(expiresAt.getFullYear() + 1);
        }

        const sub: CreatorSubscription = {
            uid,
            planId: tier,
            tier,
            status: 'active',
            billingCycle,
            startDate: now.toISOString(),
            expiresAt: expiresAt.toISOString(),
        };

        await this.db.collection('creatorSubscriptions').doc(uid).set(sub);

        // Update user's subscriptionTier
        await this.db.collection('users').doc(uid).update({
            subscriptionTier: tier,
            updatedAt: now.toISOString(),
        });

        return sub;
    }

    async cancelSubscription(uid: string): Promise<void> {
        await this.db.collection('creatorSubscriptions').doc(uid).update({
            status: 'cancelled',
            cancelledAt: new Date().toISOString(),
        });

        await this.db.collection('users').doc(uid).update({
            subscriptionTier: 'free',
            updatedAt: new Date().toISOString(),
        });
    }

    async getCommissionRate(uid: string): Promise<number> {
        const sub = await this.getSubscription(uid);
        if (!sub) return 15;

        const plans = await this.getPlans();
        const plan = plans.find(p => p.tier === sub.tier);
        return plan?.limits.commissionRate ?? 15;
    }
}