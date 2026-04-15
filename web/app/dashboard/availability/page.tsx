'use client';

import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, ArrowLeft, Clock, Save } from 'lucide-react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import { db, auth } from '@/lib/firebase';
import { doc, collection, getDocs, writeBatch, query, where } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

export default function AvailabilityPage() {
  const [availability, setAvailability] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const times = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        await loadAvailability(user.uid);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadAvailability = async (uid: string) => {
    try {
      const snapshot = await getDocs(collection(db, 'users', uid, 'availability'));
      const slots: string[] = [];
      snapshot.docs.forEach(d => {
        const data = d.data();
        if (data.startTime) {
          // Web format: { startTime: ISO string }
          const date = new Date(data.startTime);
          const day = date.toLocaleDateString('en-US', { weekday: 'short' });
          const time = date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
          slots.push(`${day} ${time}`);
        } else if (data.slot) {
          // Mobile format: { slot: "Mon 09:00" }
          slots.push(data.slot);
        }
      });
      setAvailability([...new Set(slots)]);
    } catch (error) {
      console.error('Error loading availability:', error);
    }
  };

  const toggleSlot = (slot: string) => {
    setAvailability(prev => prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]);
  };

  const selectAll = (day: string) => {
    const daySlots = times.map(t => `${day} ${t}`);
    const allSelected = daySlots.every(s => availability.includes(s));
    if (allSelected) {
      setAvailability(prev => prev.filter(s => !s.startsWith(day)));
    } else {
      setAvailability(prev => [...new Set([...prev, ...daySlots])]);
    }
  };

  const saveChanges = async () => {
    if (!userId) return;
    setSaving(true);
    setMessage('');
    try {
      const batch = writeBatch(db);
      const today = new Date();

      // Delete existing unbooked future slots
      const q = query(collection(db, 'users', userId, 'availability'), where('startTime', '>', today.toISOString()));
      const snapshot = await getDocs(q);
      snapshot.docs.forEach(d => {
        if (!d.data().isBooked) batch.delete(d.ref);
      });

      // Create new slots for the next 4 weeks
      for (let i = 0; i < 28; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

        const timesForDay = availability.filter(s => s.startsWith(dayName)).map(s => s.split(' ')[1]);

        timesForDay.forEach(time => {
          const [hour, minute] = time.split(':').map(Number);
          const slotStart = new Date(date);
          slotStart.setHours(hour, minute, 0, 0);
          const slotEnd = new Date(slotStart);
          slotEnd.setHours(hour + 1);

          const slotId = `${slotStart.toISOString()}_${userId}`;
          const slotRef = doc(db, 'users', userId, 'availability', slotId);
          batch.set(slotRef, {
            startTime: slotStart.toISOString(),
            endTime: slotEnd.toISOString(),
            isBooked: false,
            bookedBy: null,
            bookingId: null,
            createdAt: new Date().toISOString(),
          });
        });
      }

      await batch.commit();
      setMessage('Availability saved for the next 4 weeks!');
    } catch (error) {
      console.error('Error saving:', error);
      setMessage('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex justify-center items-center bg-slate-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="flex items-center text-slate-500 hover:text-primary mb-6 transition">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><Calendar className="w-6 h-6 text-primary" /> Manage Availability</h1>
              <p className="text-slate-500 text-sm mt-1">Click slots to toggle availability. Changes apply for the next 4 weeks.</p>
            </div>
          </div>

          {message && (
            <div className={`p-4 rounded-lg mb-6 ${message.includes('Failed') ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>{message}</div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-xs font-bold text-slate-400 uppercase tracking-wider text-right pr-3 w-16">Time</th>
                  {days.map(d => (
                    <th key={d} className="text-center pb-2">
                      <button onClick={() => selectAll(d)} className="text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-primary transition px-2 py-1 rounded">{d}</button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {times.map(time => (
                  <tr key={time}>
                    <td className="text-xs font-mono text-slate-400 text-right pr-3 py-1">{time}</td>
                    {days.map(day => {
                      const slotId = `${day} ${time}`;
                      const isSelected = availability.includes(slotId);
                      return (
                        <td key={slotId} className="p-1 text-center">
                          <button
                            onClick={() => toggleSlot(slotId)}
                            className={`w-full aspect-[2/1] rounded-lg transition-all duration-150 flex items-center justify-center border text-xs font-bold ${isSelected
                              ? 'bg-primary border-primary text-white shadow-sm'
                              : 'bg-slate-50 border-slate-200 hover:border-primary/40 hover:bg-primary/5 text-transparent'
                            }`}
                          >
                            {isSelected && <CheckCircle className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2"><span className="w-4 h-4 bg-slate-50 border border-slate-200 rounded"></span> Unavailable</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 bg-primary rounded"></span> Available</div>
              <span className="text-slate-400">|</span>
              <span>{availability.length} slots selected</span>
            </div>
            <button
              onClick={saveChanges}
              disabled={saving}
              className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-70"
            >
              {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Saving...</> : <><Save className="w-4 h-4" /> Save Schedule</>}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}