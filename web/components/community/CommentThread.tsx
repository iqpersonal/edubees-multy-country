'use client';
import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs, addDoc, deleteDoc, doc, updateDoc, increment, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface CommentThreadProps {
  communityId: string;
  postId: string;
  currentUser: { uid: string; name: string } | null;
}

export default function CommentThread({ communityId, postId, currentUser }: CommentThreadProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const snap = await getDocs(query(collection(db, 'communities', communityId, 'posts', postId, 'comments'), orderBy('createdAt', 'asc')));
    setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  useEffect(() => { load(); }, [communityId, postId]);

  const submit = async () => {
    if (!newComment.trim() || !currentUser) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'communities', communityId, 'posts', postId, 'comments'), {
        postId, authorId: currentUser.uid, authorName: currentUser.name, authorAvatar: '',
        content: newComment.trim(), likesCount: 0, parentCommentId: '', createdAt: Timestamp.now(),
      });
      await updateDoc(doc(db, 'communities', communityId, 'posts', postId), { commentsCount: increment(1) });
      setNewComment('');
      await load();
    } catch (e) { console.error(e); }
    setSubmitting(false);
  };

  const remove = async (commentId: string) => {
    await deleteDoc(doc(db, 'communities', communityId, 'posts', postId, 'comments', commentId));
    await updateDoc(doc(db, 'communities', communityId, 'posts', postId), { commentsCount: increment(-1) });
    await load();
  };

  return (
    <div className="bg-gray-50 rounded-lg p-4 mt-2">
      {comments.map(c => (
        <div key={c.id} className="flex gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {(c.authorName || '?')[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{c.authorName}</span>
              <span className="text-xs text-gray-400">{c.createdAt?.toDate ? formatTime(c.createdAt.toDate()) : ''}</span>
              {currentUser?.uid === c.authorId && (
                <button onClick={() => remove(c.id)} className="text-xs text-gray-400 hover:text-red-500 ml-auto">Delete</button>
              )}
            </div>
            <p className="text-sm text-gray-700 mt-0.5">{c.content}</p>
          </div>
        </div>
      ))}
      {currentUser && (
        <div className="flex gap-2 mt-3">
          <input value={newComment} onChange={e => setNewComment(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Add a comment..."
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <button onClick={submit} disabled={submitting || !newComment.trim()}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
            {submitting ? '...' : 'Reply'}
          </button>
        </div>
      )}
    </div>
  );
}

function formatTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}