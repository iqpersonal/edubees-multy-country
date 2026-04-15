'use client';
import { useState } from 'react';
import { doc, collection, setDoc, deleteDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface PostCardProps {
  post: any;
  communityId: string;
  currentUserId: string | null;
  onDelete?: () => void;
  onComment?: () => void;
}

export default function PostCard({ post, communityId, currentUserId, onDelete, onComment }: PostCardProps) {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [pollOptions, setPollOptions] = useState(post.pollOptions || []);
  const [hasVoted, setHasVoted] = useState(post.pollOptions?.some((o: any) => o.voterIds?.includes(currentUserId)));

  const toggleLike = async () => {
    if (!currentUserId) return;
    const likeRef = doc(db, 'communities', communityId, 'posts', post.id, 'likes', currentUserId);
    const postRef = doc(db, 'communities', communityId, 'posts', post.id);
    if (liked) {
      await deleteDoc(likeRef);
      await updateDoc(postRef, { likesCount: increment(-1) });
      setLikesCount((c: number) => c - 1);
    } else {
      await setDoc(likeRef, { userId: currentUserId, createdAt: new Date() });
      await updateDoc(postRef, { likesCount: increment(1) });
      setLikesCount((c: number) => c + 1);
    }
    setLiked(!liked);
  };

  const votePoll = async (optionId: string) => {
    if (!currentUserId || hasVoted) return;
    const postRef = doc(db, 'communities', communityId, 'posts', post.id);
    const updated = pollOptions.map((o: any) =>
      o.id === optionId ? { ...o, votes: (o.votes || 0) + 1, voterIds: [...(o.voterIds || []), currentUserId] } : o
    );
    await updateDoc(postRef, { pollOptions: updated });
    setPollOptions(updated);
    setHasVoted(true);
  };

  const totalVotes = pollOptions.reduce((sum: number, o: any) => sum + (o.votes || 0), 0);
  const timeAgo = post.createdAt?.toDate ? formatTime(post.createdAt.toDate()) : '';

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
          {(post.authorName || '?')[0]?.toUpperCase()}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm">{post.authorName}</p>
          <p className="text-xs text-gray-400">{timeAgo}</p>
        </div>
        {post.isPinned && <span className="text-xs bg-yellow-50 text-yellow-600 px-2 py-0.5 rounded-full font-medium">📌 Pinned</span>}
        {currentUserId === post.authorId && onDelete && (
          <button onClick={onDelete} className="text-gray-400 hover:text-red-500 text-sm">Delete</button>
        )}
      </div>

      {post.content && <p className="text-gray-700 mb-3 whitespace-pre-wrap">{post.content}</p>}

      {post.type === 'image' && post.mediaUrl && (
        <img src={post.mediaUrl} alt="" className="rounded-lg max-h-96 w-full object-cover mb-3" />
      )}

      {post.type === 'poll' && pollOptions.length > 0 && (
        <div className="space-y-2 mb-3">
          {pollOptions.map((opt: any) => {
            const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
            return (
              <button key={opt.id} onClick={() => votePoll(opt.id)} disabled={hasVoted}
                className="w-full text-left relative rounded-lg border border-gray-200 px-4 py-2.5 overflow-hidden hover:border-purple-300 disabled:cursor-default">
                <div className="absolute inset-0 bg-purple-50 transition-all" style={{ width: `${pct}%` }} />
                <div className="relative flex justify-between">
                  <span className="text-sm font-medium">{opt.text}</span>
                  {hasVoted && <span className="text-sm text-gray-500">{pct}%</span>}
                </div>
              </button>
            );
          })}
          <p className="text-xs text-gray-400">{totalVotes} vote{totalVotes !== 1 ? 's' : ''}</p>
        </div>
      )}

      <div className="flex items-center gap-6 pt-2 border-t border-gray-50">
        <button onClick={toggleLike} className={`flex items-center gap-1.5 text-sm ${liked ? 'text-red-500' : 'text-gray-500'} hover:text-red-500`}>
          {liked ? '❤️' : '🤍'} {likesCount}
        </button>
        <button onClick={onComment} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-blue-500">
          💬 {post.commentsCount || 0}
        </button>
      </div>
    </div>
  );
}

function formatTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}