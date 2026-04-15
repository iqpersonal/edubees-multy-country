'use client';

import { useState, useEffect, FormEvent } from 'react';

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  billingCycle: string;
  benefits: string[];
  subscriberCount: number;
  isActive: boolean;
  gatedCourseIds: string[];
  gatedCommunityIds: string[];
  gatedWorkshopAccess: boolean;
}

export default function CreatorMembershipsPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', price: 0, currency: 'INR',
    billingCycle: 'monthly', benefits: '', gatedWorkshopAccess: false,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { loadPlans(); }, []);

  async function loadPlans() {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/memberships/plans/mine`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) setPlans(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const body = {
        ...form,
        benefits: form.benefits.split('\n').map(b => b.trim()).filter(Boolean),
        gatedCourseIds: [], gatedCommunityIds: [],
      };
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/memberships/plans`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowForm(false);
        setForm({ name: '', description: '', price: 0, currency: 'INR', billingCycle: 'monthly', benefits: '', gatedWorkshopAccess: false });
        loadPlans();
      }
    } finally { setSubmitting(false); }
  }

  async function toggleActive(plan: Plan) {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/memberships/plans/${plan.id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !plan.isActive }),
    });
    loadPlans();
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Membership Plans</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">
          {showForm ? 'Cancel' : '+ New Plan'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 mb-8 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Plan Name</label>
              <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium mb-1">Price</label>
                <input type="number" min={0} value={form.price} onChange={e => setForm({...form, price: +e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Billing</label>
                <select value={form.billingCycle} onChange={e => setForm({...form, billingCycle: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600">
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea required rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})}
              className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Benefits (one per line)</label>
            <textarea rows={3} value={form.benefits} onChange={e => setForm({...form, benefits: e.target.value})}
              placeholder="Access to all courses&#10;Weekly live Q&A&#10;Private community" className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.gatedWorkshopAccess} onChange={e => setForm({...form, gatedWorkshopAccess: e.target.checked})} />
            <span className="text-sm">Include workshop access</span>
          </label>
          <button type="submit" disabled={submitting} className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
            {submitting ? 'Creating...' : 'Create Plan'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading...</div>
      ) : plans.length === 0 ? (
        <div className="text-center py-20 text-gray-400">No plans yet. Create your first membership plan!</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {plans.map(plan => (
            <div key={plan.id} className={`border rounded-xl p-6 ${plan.isActive ? '' : 'opacity-60'} dark:border-gray-700`}>
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-bold">{plan.name}</h3>
                <button onClick={() => toggleActive(plan)} className={`text-xs px-2 py-1 rounded ${plan.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {plan.isActive ? 'Active' : 'Inactive'}
                </button>
              </div>
              <p className="text-2xl font-bold text-indigo-600 mb-2">
                {plan.currency} {plan.price}<span className="text-sm font-normal text-gray-400">/{plan.billingCycle}</span>
              </p>
              <p className="text-gray-500 text-sm mb-3">{plan.description}</p>
              <ul className="space-y-1 mb-4">
                {plan.benefits.map((b, i) => (
                  <li key={i} className="text-sm flex items-center gap-2">
                    <span className="text-green-500">✓</span> {b}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-gray-400">{plan.subscriberCount} subscriber{plan.subscriberCount !== 1 ? 's' : ''}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}