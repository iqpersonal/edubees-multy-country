'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Crown, Loader2, Zap, Building2 } from 'lucide-react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface Plan {
  id: string;
  name: string;
  tier: string;
  price: { monthly: number; yearly: number; currency: string };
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

export default function CreatorPricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentTier, setCurrentTier] = useState('free');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push('/login');
        return;
      }

      try {
        // Get user's current tier
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setCurrentTier(userDoc.data()?.subscriptionTier || 'free');
        }

        // Load plans from Firestore
        const plansSnap = await getDocs(collection(db, 'platformPlans'));
        if (!plansSnap.empty) {
          setPlans(plansSnap.docs.map(d => ({ id: d.id, ...d.data() } as Plan)));
        } else {
          // Fallback default plans if not seeded yet
          setPlans([
            {
              id: 'free', name: 'Free', tier: 'free',
              price: { monthly: 0, yearly: 0, currency: 'USD' },
              features: ['Up to 2 courses', 'Up to 50 members', '1 GB storage', 'Basic analytics', '15% platform commission'],
              limits: { maxCourses: 2, maxMembers: 50, maxStorageGb: 1, commissionRate: 15, customBranding: false, analytics: false, prioritySupport: false },
            },
            {
              id: 'pro', name: 'Pro', tier: 'pro',
              price: { monthly: 29, yearly: 290, currency: 'USD' },
              features: ['Unlimited courses', 'Up to 1,000 members', '50 GB storage', 'Advanced analytics', '8% platform commission', 'Custom branding', 'Email support'],
              limits: { maxCourses: -1, maxMembers: 1000, maxStorageGb: 50, commissionRate: 8, customBranding: true, analytics: true, prioritySupport: false },
            },
            {
              id: 'business', name: 'Business', tier: 'business',
              price: { monthly: 99, yearly: 990, currency: 'USD' },
              features: ['Unlimited courses', 'Unlimited members', '500 GB storage', 'Full analytics suite', '3% platform commission', 'Custom branding & domain', 'Priority support', 'API access'],
              limits: { maxCourses: -1, maxMembers: -1, maxStorageGb: 500, commissionRate: 3, customBranding: true, analytics: true, prioritySupport: true },
            },
          ]);
        }
      } catch (err) {
        console.error('Error loading plans:', err);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleUpgrade = async (tier: string) => {
    if (tier === 'free' || tier === currentTier) return;
    setUpgrading(tier);

    try {
      const token = await auth.currentUser?.getIdToken();
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const res = await fetch(apiBase + '/creator/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (token || ''),
        },
        body: JSON.stringify({ tier, billingCycle }),
      });

      if (res.ok) {
        setCurrentTier(tier);
      }
    } catch (err) {
      console.error('Upgrade failed:', err);
    } finally {
      setUpgrading(null);
    }
  };

  const tierIcon = (tier: string) => {
    if (tier === 'business') return <Building2 className="w-6 h-6" />;
    if (tier === 'pro') return <Zap className="w-6 h-6" />;
    return <Crown className="w-6 h-6" />;
  };

  const tierColor = (tier: string) => {
    if (tier === 'business') return 'purple';
    if (tier === 'pro') return 'blue';
    return 'gray';
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Plan</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Scale your creator business with the right tools. Upgrade anytime.
          </p>

          {/* Billing Toggle */}
          <div className="mt-8 inline-flex items-center bg-gray-100 rounded-full p-1">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-colors ${
                billingCycle === 'monthly' ? 'bg-white shadow text-gray-900' : 'text-gray-500'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-colors ${
                billingCycle === 'yearly' ? 'bg-white shadow text-gray-900' : 'text-gray-500'
              }`}
            >
              Yearly <span className="text-green-600 text-xs ml-1">Save 17%</span>
            </button>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map(plan => {
            const color = tierColor(plan.tier);
            const isCurrent = plan.tier === currentTier;
            const price = billingCycle === 'monthly' ? plan.price.monthly : plan.price.yearly;

            return (
              <div
                key={plan.id}
                className={`bg-white rounded-xl shadow-sm border-2 p-8 relative ${
                  plan.tier === 'pro' ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200'
                }`}
              >
                {plan.tier === 'pro' && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-blue-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className={`w-12 h-12 rounded-lg bg-${color}-50 flex items-center justify-center mb-4 text-${color}-600`}>
                  {tierIcon(plan.tier)}
                </div>

                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>

                <div className="mt-4 mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    ${price}
                  </span>
                  {price > 0 && (
                    <span className="text-gray-500 text-sm">
                      /{billingCycle === 'monthly' ? 'mo' : 'yr'}
                    </span>
                  )}
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map(feature => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-gray-700">
                      <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleUpgrade(plan.tier)}
                  disabled={isCurrent || upgrading === plan.tier}
                  className={`w-full py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-gray-100 text-gray-500 cursor-default'
                      : plan.tier === 'pro'
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : plan.tier === 'business'
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {upgrading === plan.tier && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isCurrent ? 'Current Plan' : plan.tier === 'free' ? 'Free Forever' : 'Upgrade'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}