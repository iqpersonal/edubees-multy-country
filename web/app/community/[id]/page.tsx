'use client';
import { useState, useEffect, use } from 'react';
import { doc, getDoc, collection, query, orderBy, getDocs, setDoc, deleteDoc, updateDoc, increment, Timestamp, limit } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import PostCard from '@/components/community/PostCard';
import CreatePost from '@/components/community/CreatePost';
import CommentThread from '@/components/community/CommentThread';

export default function CommunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [membership, setMembership] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'feed' | 'rooms' | 'members'>('feed');
  const [expandedComments, setExpandedComments] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  const loadCommunity = async () => {
    const comDoc = await getDoc(doc(db, 'communities', id));
    if (!comDoc.exists()) return;
    setCommunity({ id: comDoc.id, ...comDoc.data() });
    const roomsSnap = await getDocs(query(collection(db, 'communities', id, 'rooms'), orderBy('createdAt')));
    setRooms(roomsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    if (user) {
      const memDoc = await getDoc(doc(db, 'communities', id, 'members', user.uid));
      if (memDoc.exists()) setMembership({ id: memDoc.id, ...memDoc.data() });
    }
    setLoading(false);
  };

  const loadPosts = async () => {
    const snap = await getDocs(query(collection(db, 'communities', id, 'posts'), orderBy('isPinned', 'desc'), orderBy('createdAt', 'desc'), limit(30)));
    setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  useEffect(() => { loadCommunity(); loadPosts(); }, [id]);

  const join = async () => {
    if (!user) return;
    await setDoc(doc(db, 'communities', id, 'members', user.uid), {
      userId: user.uid, communityId: id, displayName: user.displayName || '', avatar: '', role: 'member', joinedAt: Timestamp.now(),
    });
    await updateDoc(doc(db, 'communities', id), { memberCount: increment(1) });
    setMembership({ role: 'member' });
    setCommunity((c: any) => ({ ...c, memberCount: (c.memberCount || 0) + 1 }));
  };

  const leave = async () => {
    if (!user || membership?.role === 'admin') return;
    await deleteDoc(doc(db, 'communities', id, 'members', user.uid));
    await updateDoc(doc(db, 'communities', id), { memberCount: increment(-1) });
    setMembership(null);
    setCommunity((c: any) => ({ ...c, memberCount: Math.max(0, (c.memberCount || 1) - 1) }));
  };

  const deletePost = async (postId: string) => {
    await deleteDoc(doc(db, 'communities', id, 'posts', postId));
    await updateDoc(doc(db, 'communities', id), { postCount: increment(-1) });
    setPosts(posts.filter(p => p.id !== postId));
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div>;
  if (!community) return <div className="text-center py-20 text-gray-500">Community not found</div>;
  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-500 rounded-2xl p-6 mb-6 text-white">
        <h1 className="text-2xl font-bold mb-1">{community.name}</h1>
        {community.description && <p className="text-purple-100 text-sm mb-4">{community.description}</p>}
        <div className="flex items-center gap-4 text-sm text-purple-200">
          <span>{community.memberCount || 0} members</span>
          <span>{community.postCount || 0} posts</span>
          <span>by {community.creatorName}</span>
          {community.type === 'paid' && <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">{community.price} {community.currency}</span>}
        </div>
        <div className="mt-4">
          {membership ? (
            <div className="flex items-center gap-3">
              <span className="bg-white/20 px-3 py-1 rounded-full text-sm">{membership.role}</span>
              {membership.role !== 'admin' && (
                <button onClick={leave} className="text-sm text-purple-200 hover:text-white underline">Leave</button>
              )}
            </div>
          ) : user ? (
            <button onClick={join} className="px-5 py-2 bg-white text-purple-600 rounded-lg text-sm font-semibold hover:bg-purple-50">
              Join Community
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1">
        {(['feed', 'rooms', 'members'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition ${activeTab === tab ? 'bg-white shadow text-purple-700' : 'text-gray-500 hover:text-gray-700'}`}>
            {tab === 'feed' ? '📝 Feed' : tab === 'rooms' ? '💬 Rooms' : '👥 Members'}
          </button>
        ))}
      </div>

      {/* Feed */}
      {activeTab === 'feed' && (
        <div>
          {membership && user && (
            <CreatePost communityId={id} currentUser={{ uid: user.uid, name: user.displayName || '' }} onPostCreated={loadPosts} />
          )}
          {posts.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">📝</p>
              <p>No posts yet. Be the first!</p>
            </div>
          ) : posts.map(post => (
            <div key={post.id}>
              <PostCard post={post} communityId={id} currentUserId={user?.uid || null}
                onDelete={() => deletePost(post.id)} onComment={() => setExpandedComments(expandedComments === post.id ? null : post.id)} />
              {expandedComments === post.id && (
                <CommentThread communityId={id} postId={post.id} currentUser={user ? { uid: user.uid, name: user.displayName || '' } : null} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Rooms */}
      {activeTab === 'rooms' && (
        <div className="space-y-3">
          {rooms.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">💬</p>
              <p>No rooms yet</p>
            </div>
          ) : rooms.map(room => (
            <div key={room.id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-lg">
                {room.type === 'announcement' ? '📢' : room.type === 'topic' ? '🏷️' : '💬'}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-sm">{room.name}</h3>
                {room.description && <p className="text-xs text-gray-400">{room.description}</p>}
              </div>
              <span className="text-xs text-gray-400">{room.messageCount || 0} messages</span>
            </div>
          ))}
        </div>
      )}

      {/* Members placeholder */}
      {activeTab === 'members' && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">👥</p>
          <p>{community.memberCount || 0} members</p>
        </div>
      )}
    </div>
  );
}