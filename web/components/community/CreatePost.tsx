'use client';
import { useState } from 'react';
import { collection, addDoc, doc, updateDoc, increment, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface CreatePostProps {
  communityId: string;
  currentUser: { uid: string; name: string };
  onPostCreated: () => void;
}

export default function CreatePost({ communityId, currentUser, onPostCreated }: CreatePostProps) {
  const [content, setContent] = useState('');
  const [type, setType] = useState<'text' | 'image' | 'poll'>('text');
  const [mediaUrl, setMediaUrl] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [posting, setPosting] = useState(false);

  const submit = async () => {
    if (!content.trim() && type !== 'image') return;
    setPosting(true);
    try {
      const post: any = {
        communityId, authorId: currentUser.uid, authorName: currentUser.name, authorAvatar: '',
        content: content.trim(), type, mediaUrl: type === 'image' ? mediaUrl : '',
        pollOptions: type === 'poll' ? pollOptions.filter(o => o.trim()).map((o, i) => ({ id: `opt_${i}`, text: o.trim(), votes: 0, voterIds: [] })) : [],
        likesCount: 0, commentsCount: 0, isPinned: false,
        createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      };
      await addDoc(collection(db, 'communities', communityId, 'posts'), post);
      await updateDoc(doc(db, 'communities', communityId), { postCount: increment(1) });
      setContent(''); setMediaUrl(''); setPollOptions(['', '']); setType('text');
      onPostCreated();
    } catch (e) { console.error(e); }
    setPosting(false);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 mb-6">
      <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Share something with the community..."
        className="w-full border-0 resize-none focus:ring-0 text-gray-700 placeholder-gray-400 text-sm min-h-[80px]" />

      {type === 'image' && (
        <input value={mediaUrl} onChange={e => setMediaUrl(e.target.value)} placeholder="Image URL"
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3" />
      )}

      {type === 'poll' && (
        <div className="space-y-2 mb-3">
          {pollOptions.map((opt, i) => (
            <div key={i} className="flex gap-2">
              <input value={opt} onChange={e => { const opts = [...pollOptions]; opts[i] = e.target.value; setPollOptions(opts); }}
                placeholder={`Option ${i + 1}`} className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              {pollOptions.length > 2 && (
                <button onClick={() => setPollOptions(pollOptions.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500">✕</button>
              )}
            </div>
          ))}
          {pollOptions.length < 6 && (
            <button onClick={() => setPollOptions([...pollOptions, ''])} className="text-sm text-purple-600 hover:text-purple-800">+ Add option</button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-gray-50">
        <div className="flex gap-2">
          {(['text', 'image', 'poll'] as const).map(t => (
            <button key={t} onClick={() => setType(t)}
              className={`px-3 py-1 rounded-full text-xs font-medium ${type === t ? 'bg-purple-100 text-purple-700' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}>
              {t === 'text' ? '📝 Text' : t === 'image' ? '🖼️ Image' : '📊 Poll'}
            </button>
          ))}
        </div>
        <button onClick={submit} disabled={posting || (!content.trim() && type !== 'image')}
          className="px-5 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
          {posting ? 'Posting...' : 'Post'}
        </button>
      </div>
    </div>
  );
}