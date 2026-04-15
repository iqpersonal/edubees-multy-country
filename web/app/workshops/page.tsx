'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Workshop {
  id: string;
  title: string;
  description: string;
  creatorName: string;
  scheduledAt: string;
  duration: number;
  price: number;
  currency: string;
  maxAttendees: number;
  registeredCount: number;
  status: string;
  coverImage?: string;
  level?: string;
  tags?: string[];
}

export default function WorkshopsPage() {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'upcoming' | 'live' | 'past'>('upcoming');

  useEffect(() => {
    loadWorkshops();
  }, [filter]);

  async function loadWorkshops() {
    setLoading(true);
    try {
      const status = filter === 'upcoming' ? 'scheduled' : filter === 'past' ? 'completed' : 'live';
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/workshops?status=${status}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) setWorkshops(await res.json());
    } catch (e) {
      console.error('Failed to load workshops', e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Workshops</h1>
        <Link
          href="/creator/workshops/create"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
        >
          + Create Workshop
        </Link>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(['upcoming', 'live', 'past'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${
              filter === f
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
            }`}
          >
            {f === 'live' && '🔴 '}
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading...</div>
      ) : workshops.length === 0 ? (
        <div className="text-center py-20 text-gray-400">No workshops found</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workshops.map((ws) => (
            <Link key={ws.id} href={`/workshops/${ws.id}`}>
              <div className="border rounded-xl overflow-hidden hover:shadow-lg transition dark:border-gray-700">
                {ws.coverImage && (
                  <img src={ws.coverImage} alt={ws.title} className="w-full h-40 object-cover" />
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-lg truncate">{ws.title}</h3>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded ${
                        ws.status === 'live'
                          ? 'bg-red-100 text-red-600'
                          : ws.status === 'completed'
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-indigo-100 text-indigo-600'
                      }`}
                    >
                      {ws.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-2">by {ws.creatorName}</p>
                  <div className="flex items-center text-sm text-gray-400 gap-3">
                    <span>📅 {new Date(ws.scheduledAt).toLocaleDateString()}</span>
                    <span>⏱ {ws.duration}min</span>
                    <span>👥 {ws.registeredCount}/{ws.maxAttendees}</span>
                  </div>
                  <div className="mt-3 text-lg font-bold text-indigo-600">
                    {ws.price > 0 ? `${ws.currency} ${ws.price}` : 'FREE'}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}