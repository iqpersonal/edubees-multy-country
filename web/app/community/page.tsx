'use client';
import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import Link from 'next/link';

export default function CommunityListPage() {
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const snap = await getDocs(query(collection(db, 'communities'), where('status', '==', 'active'), orderBy('createdAt', 'desc')));
      setCommunities(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Communities</h1>
          <p className="text-gray-500 mt-1">Join communities to learn together</p>
        </div>
        {auth.currentUser && (
          <Link href="/community/create" className="px-5 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">
            Create Community
          </Link>
        )}
      </div>

      {communities.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-5xl mb-4">🏘️</p>
          <p className="text-lg">No communities yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {communities.map(c => (
            <Link key={c.id} href={`/community/${c.id}`} className="block bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
              <div className="h-24 bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center">
                <span className="text-3xl">🏘️</span>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-lg">{c.name}</h3>
                  {c.type === 'paid' && <span className="text-xs bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full font-medium">PRO</span>}
                </div>
                {c.description && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{c.description}</p>}
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{c.memberCount || 0} member{c.memberCount !== 1 ? 's' : ''}</span>
                  <span>{c.postCount || 0} posts</span>
                  <span>by {c.creatorName}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}