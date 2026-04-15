'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Workshop {
  id: string;
  title: string;
  description: string;
  creatorId: string;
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
  recordingUrl?: string;
}

export default function WorkshopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [loading, setLoading] = useState(true);
  const [registered, setRegistered] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadWorkshop();
  }, [id]);

  async function loadWorkshop() {
    try {
      const token = localStorage.getItem('token');
      const [wsRes, regRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/workshops/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/workshops/${id}/registration`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (wsRes.ok) setWorkshop(await wsRes.json());
      if (regRes.ok) {
        const reg = await regRes.json();
        setRegistered(!!reg);
      }
    } catch (e) {
      console.error('Failed to load workshop', e);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    setActionLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/workshops/${id}/register`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        setRegistered(true);
        loadWorkshop();
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    setActionLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/workshops/${id}/register`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) {
        setRegistered(false);
        loadWorkshop();
      }
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>;
  if (!workshop) return <div className="text-center py-20">Workshop not found</div>;

  const isLive = workshop.status === 'live';
  const isCompleted = workshop.status === 'completed';
  const date = new Date(workshop.scheduledAt);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {workshop.coverImage && (
        <img
          src={workshop.coverImage}
          alt={workshop.title}
          className="w-full h-64 object-cover rounded-xl mb-6"
        />
      )}

      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold">{workshop.title}</h1>
          <p className="text-gray-500 mt-1">by {workshop.creatorName}</p>
        </div>
        <span
          className={`text-sm font-bold px-3 py-1 rounded-full ${
            isLive
              ? 'bg-red-100 text-red-600 animate-pulse'
              : isCompleted
              ? 'bg-gray-100 text-gray-500'
              : 'bg-indigo-100 text-indigo-600'
          }`}
        >
          {workshop.status.toUpperCase()}
        </span>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
          <p className="text-sm text-gray-400">Date</p>
          <p className="font-semibold">{date.toLocaleDateString()}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
          <p className="text-sm text-gray-400">Time</p>
          <p className="font-semibold">{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
          <p className="text-sm text-gray-400">Duration</p>
          <p className="font-semibold">{workshop.duration} min</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
          <p className="text-sm text-gray-400">Seats</p>
          <p className="font-semibold">{workshop.registeredCount}/{workshop.maxAttendees}</p>
        </div>
      </div>

      {/* Price */}
      <div className="mb-6">
        <span className="text-3xl font-bold text-indigo-600">
          {workshop.price > 0 ? `${workshop.currency} ${workshop.price}` : 'FREE'}
        </span>
      </div>

      {/* Description */}
      <div className="mb-8">
        <h2 className="text-xl font-bold mb-3">About this Workshop</h2>
        <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
          {workshop.description}
        </p>
      </div>

      {workshop.tags && workshop.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          {workshop.tags.map((tag) => (
            <span key={tag} className="bg-gray-100 dark:bg-gray-700 text-sm px-3 py-1 rounded-full">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Recording */}
      {isCompleted && workshop.recordingUrl && (
        <div className="mb-8 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl">
          <h3 className="font-semibold mb-2">📹 Watch Recording</h3>
          <video controls className="w-full rounded-lg" src={workshop.recordingUrl} />
        </div>
      )}

      {/* Actions */}
      <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t py-4 -mx-4 px-4">
        {isLive && registered ? (
          <button
            onClick={() => router.push(`/workshops/${id}/live`)}
            className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700"
          >
            🔴 Join Live
          </button>
        ) : registered ? (
          <button
            onClick={handleCancel}
            disabled={actionLoading}
            className="w-full border-2 border-gray-300 py-3 rounded-xl font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            {actionLoading ? 'Cancelling...' : 'Cancel Registration'}
          </button>
        ) : workshop.status !== 'completed' && workshop.status !== 'cancelled' ? (
          <button
            onClick={handleRegister}
            disabled={actionLoading || workshop.registeredCount >= workshop.maxAttendees}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {actionLoading
              ? 'Registering...'
              : workshop.registeredCount >= workshop.maxAttendees
              ? 'Workshop Full'
              : 'Register Now'}
          </button>
        ) : null}
      </div>
    </div>
  );
}