'use client';

import { useState, useEffect } from 'react';

interface Membership {
  id: string;
  planId: string;
  creatorId: string;
  status: string;
  startDate: any;
  renewDate: any;
  plan?: {
    name: string;
    description: string;
    price: number;
    currency: string;
    billingCycle: string;
    benefits: string[];
    creatorName: string;
  };
}

export default function MyMembershipsPage() {
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  useEffect(() => { loadMemberships(); }, []);

  async function loadMemberships() {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/memberships/mine`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) setMemberships(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleCancel(membershipId: string) {
    if (!confirm('Cancel this membership? You will lose access at the end of the billing period.')) return;
    setCancelling(membershipId);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/memberships/${membershipId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) loadMemberships();
    } finally { setCancelling(null); }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Memberships</h1>

      {memberships.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-400 mb-4">You don&apos;t have any memberships yet.</p>
          <a href="/workshops" className="text-indigo-600 hover:underline">Browse creators</a>
        </div>
      ) : (
        <div className="space-y-4">
          {memberships.map(m => (
            <div key={m.id} className="border rounded-xl p-6 dark:border-gray-700">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold">{m.plan?.name || 'Unknown Plan'}</h3>
                  <p className="text-sm text-gray-500">by {m.plan?.creatorName || 'Unknown'}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded ${
                  m.status === 'active' ? 'bg-green-100 text-green-600' :
                  m.status === 'cancelled' ? 'bg-orange-100 text-orange-600' :
                  'bg-gray-100 text-gray-500'
                }`}>
                  {m.status.toUpperCase()}
                </span>
              </div>

              {m.plan && (
                <>
                  <p className="text-xl font-bold text-indigo-600 mt-3">
                    {m.plan.currency} {m.plan.price}<span className="text-sm font-normal text-gray-400">/{m.plan.billingCycle}</span>
                  </p>
                  <ul className="mt-3 space-y-1">
                    {m.plan.benefits.map((b, i) => (
                      <li key={i} className="text-sm flex items-center gap-2">
                        <span className="text-green-500">✓</span> {b}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="flex justify-between items-center mt-4 pt-4 border-t dark:border-gray-700">
                <div className="text-xs text-gray-400">
                  {m.renewDate && m.status === 'active' && (
                    <span>Renews: {new Date(m.renewDate._seconds * 1000).toLocaleDateString()}</span>
                  )}
                </div>
                {m.status === 'active' && (
                  <button
                    onClick={() => handleCancel(m.id)}
                    disabled={cancelling === m.id}
                    className="text-sm text-red-500 hover:text-red-700 disabled:opacity-50"
                  >
                    {cancelling === m.id ? 'Cancelling...' : 'Cancel'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}