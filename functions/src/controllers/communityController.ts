import { Request, Response } from 'express';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';

const db = getFirestore();

function sanitizeText(text: string): string {
  return text.replace(/<script[^>]*>.*?<\/script>/gi, '').replace(/<iframe[^>]*>.*?<\/iframe>/gi, '').trim();
}

function isCreatorRole(role: string): boolean {
  return ['tutor', 'teacher', 'creator', 'admin', 'super-admin'].includes(role);
}

function isModRole(memberRole: string): boolean {
  return ['admin', 'moderator'].includes(memberRole);
}

export class CommunityController {

  // --- Community CRUD ---

  createCommunity = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (!isCreatorRole(user.role)) return res.status(403).json({ error: 'Only creators can create communities' });
      const { name, description, type, price, currency, coverImage, tags } = req.body;
      if (!name || !type) return res.status(400).json({ error: 'Name and type are required' });
      const community = {
        name: sanitizeText(name), description: sanitizeText(description || ''),
        creatorId: user.uid, creatorName: user.name || '', type,
        price: type === 'paid' ? (price || 0) : 0, currency: currency || 'INR',
        coverImage: coverImage || '', memberCount: 1, postCount: 0,
        tags: (tags || []).map((t: string) => sanitizeText(t)),
        status: 'active', createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      };
      const ref = await db.collection('communities').add(community);
      await db.collection('communities').doc(ref.id).collection('members').doc(user.uid).set({
        userId: user.uid, communityId: ref.id, displayName: user.name || '',
        avatar: '', role: 'admin', joinedAt: Timestamp.now(),
      });
      res.status(201).json({ id: ref.id, ...community });
    } catch (e: any) { res.status(500).json({ error: 'Failed to create community' }); }
  };

  updateCommunity = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId } = req.params;
      const doc = await db.collection('communities').doc(communityId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Community not found' });
      if (doc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      const allowed = ['name', 'description', 'type', 'price', 'currency', 'coverImage', 'tags', 'status'];
      const updates: any = { updatedAt: Timestamp.now() };
      for (const key of allowed) { if (req.body[key] !== undefined) updates[key] = typeof req.body[key] === 'string' ? sanitizeText(req.body[key]) : req.body[key]; }
      await db.collection('communities').doc(communityId).update(updates);
      res.json({ id: communityId, ...updates });
    } catch (e: any) { res.status(500).json({ error: 'Failed to update community' }); }
  };

  getCommunity = async (req: Request, res: Response) => {
    try {
      const { communityId } = req.params;
      const doc = await db.collection('communities').doc(communityId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Community not found' });
      const rooms = await db.collection('communities').doc(communityId).collection('rooms').orderBy('createdAt').get();
      res.json({ id: doc.id, ...doc.data(), rooms: rooms.docs.map(r => ({ id: r.id, ...r.data() })) });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get community' }); }
  };

  listCommunities = async (req: Request, res: Response) => {
    try {
      let query: any = db.collection('communities').where('status', '==', 'active');
      if (req.query.creatorId) query = query.where('creatorId', '==', req.query.creatorId);
      if (req.query.type) query = query.where('type', '==', req.query.type);
      const snap = await query.orderBy('createdAt', 'desc').limit(50).get();
      res.json(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list communities' }); }
  };

  // --- Membership ---

  joinCommunity = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId } = req.params;
      const comDoc = await db.collection('communities').doc(communityId).get();
      if (!comDoc.exists) return res.status(404).json({ error: 'Community not found' });
      const existing = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (existing.exists) return res.status(400).json({ error: 'Already a member' });
      const member = { userId: user.uid, communityId, displayName: user.name || '', avatar: '', role: 'member', joinedAt: Timestamp.now() };
      await db.collection('communities').doc(communityId).collection('members').doc(user.uid).set(member);
      await db.collection('communities').doc(communityId).update({ memberCount: FieldValue.increment(1) });
      res.status(201).json(member);
    } catch (e: any) { res.status(500).json({ error: 'Failed to join community' }); }
  };

  leaveCommunity = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId } = req.params;
      const memberDoc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (!memberDoc.exists) return res.status(404).json({ error: 'Not a member' });
      if (memberDoc.data()!.role === 'admin') return res.status(400).json({ error: 'Admin cannot leave. Transfer ownership first.' });
      await db.collection('communities').doc(communityId).collection('members').doc(user.uid).delete();
      await db.collection('communities').doc(communityId).update({ memberCount: FieldValue.increment(-1) });
      res.json({ message: 'Left community' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to leave community' }); }
  };

  getMembership = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId } = req.params;
      const doc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (!doc.exists) return res.json(null);
      res.json({ id: doc.id, ...doc.data() });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get membership' }); }
  };
  // --- Posts ---

  createPost = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId } = req.params;
      const memberDoc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (!memberDoc.exists) return res.status(403).json({ error: 'Must be a member to post' });
      const { content, type, mediaUrl, pollOptions } = req.body;
      if (!content && !mediaUrl) return res.status(400).json({ error: 'Content or media required' });
      const post = {
        communityId, authorId: user.uid, authorName: user.name || '', authorAvatar: '',
        content: sanitizeText(content || ''), type: type || 'text', mediaUrl: mediaUrl || '',
        pollOptions: type === 'poll' ? (pollOptions || []).map((o: any, i: number) => ({ id: `opt_${i}`, text: sanitizeText(o.text || o), votes: 0, voterIds: [] })) : [],
        likesCount: 0, commentsCount: 0, isPinned: false,
        createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      };
      const ref = await db.collection('communities').doc(communityId).collection('posts').add(post);
      await db.collection('communities').doc(communityId).update({ postCount: FieldValue.increment(1) });
      res.status(201).json({ id: ref.id, ...post });
    } catch (e: any) { res.status(500).json({ error: 'Failed to create post' }); }
  };

  listPosts = async (req: Request, res: Response) => {
    try {
      const { communityId } = req.params;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const snap = await db.collection('communities').doc(communityId).collection('posts')
        .orderBy('isPinned', 'desc').orderBy('createdAt', 'desc').limit(limit).get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list posts' }); }
  };

  deletePost = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId } = req.params;
      const postDoc = await db.collection('communities').doc(communityId).collection('posts').doc(postId).get();
      if (!postDoc.exists) return res.status(404).json({ error: 'Post not found' });
      const post = postDoc.data()!;
      const memberDoc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      const memberRole = memberDoc.exists ? memberDoc.data()!.role : '';
      if (post.authorId !== user.uid && !isModRole(memberRole) && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      await db.collection('communities').doc(communityId).collection('posts').doc(postId).delete();
      await db.collection('communities').doc(communityId).update({ postCount: FieldValue.increment(-1) });
      res.json({ message: 'Post deleted' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to delete post' }); }
  };

  likePost = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId } = req.params;
      const likeRef = db.collection('communities').doc(communityId).collection('posts').doc(postId).collection('likes').doc(user.uid);
      const likeDoc = await likeRef.get();
      if (likeDoc.exists) {
        await likeRef.delete();
        await db.collection('communities').doc(communityId).collection('posts').doc(postId).update({ likesCount: FieldValue.increment(-1) });
        res.json({ liked: false });
      } else {
        await likeRef.set({ userId: user.uid, createdAt: Timestamp.now() });
        await db.collection('communities').doc(communityId).collection('posts').doc(postId).update({ likesCount: FieldValue.increment(1) });
        res.json({ liked: true });
      }
    } catch (e: any) { res.status(500).json({ error: 'Failed to toggle like' }); }
  };

  votePoll = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId } = req.params;
      const { optionId } = req.body;
      if (!optionId) return res.status(400).json({ error: 'optionId required' });
      const postRef = db.collection('communities').doc(communityId).collection('posts').doc(postId);
      const postDoc = await postRef.get();
      if (!postDoc.exists) return res.status(404).json({ error: 'Post not found' });
      const post = postDoc.data()!;
      if (post.type !== 'poll') return res.status(400).json({ error: 'Not a poll' });
      const alreadyVoted = post.pollOptions.some((o: any) => o.voterIds?.includes(user.uid));
      if (alreadyVoted) return res.status(400).json({ error: 'Already voted' });
      const updatedOptions = post.pollOptions.map((o: any) => {
        if (o.id === optionId) return { ...o, votes: (o.votes || 0) + 1, voterIds: [...(o.voterIds || []), user.uid] };
        return o;
      });
      await postRef.update({ pollOptions: updatedOptions });
      res.json({ pollOptions: updatedOptions });
    } catch (e: any) { res.status(500).json({ error: 'Failed to vote' }); }
  };

  pinPost = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId } = req.params;
      const memberDoc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (!memberDoc.exists || !isModRole(memberDoc.data()!.role))
        return res.status(403).json({ error: 'Only moderators can pin posts' });
      const postRef = db.collection('communities').doc(communityId).collection('posts').doc(postId);
      const postDoc = await postRef.get();
      if (!postDoc.exists) return res.status(404).json({ error: 'Post not found' });
      await postRef.update({ isPinned: !postDoc.data()!.isPinned });
      res.json({ isPinned: !postDoc.data()!.isPinned });
    } catch (e: any) { res.status(500).json({ error: 'Failed to pin post' }); }
  };
  // --- Comments ---

  addComment = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId } = req.params;
      const { content, parentCommentId } = req.body;
      if (!content) return res.status(400).json({ error: 'Content required' });
      const comment = {
        postId, authorId: user.uid, authorName: user.name || '', authorAvatar: '',
        content: sanitizeText(content), likesCount: 0, parentCommentId: parentCommentId || '',
        createdAt: Timestamp.now(),
      };
      const ref = await db.collection('communities').doc(communityId).collection('posts').doc(postId).collection('comments').add(comment);
      await db.collection('communities').doc(communityId).collection('posts').doc(postId).update({ commentsCount: FieldValue.increment(1) });
      res.status(201).json({ id: ref.id, ...comment });
    } catch (e: any) { res.status(500).json({ error: 'Failed to add comment' }); }
  };

  listComments = async (req: Request, res: Response) => {
    try {
      const { communityId, postId } = req.params;
      const snap = await db.collection('communities').doc(communityId).collection('posts').doc(postId)
        .collection('comments').orderBy('createdAt', 'asc').limit(100).get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list comments' }); }
  };

  deleteComment = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId, commentId } = req.params;
      const commentDoc = await db.collection('communities').doc(communityId).collection('posts').doc(postId).collection('comments').doc(commentId).get();
      if (!commentDoc.exists) return res.status(404).json({ error: 'Comment not found' });
      if (commentDoc.data()!.authorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      await db.collection('communities').doc(communityId).collection('posts').doc(postId).collection('comments').doc(commentId).delete();
      await db.collection('communities').doc(communityId).collection('posts').doc(postId).update({ commentsCount: FieldValue.increment(-1) });
      res.json({ message: 'Comment deleted' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to delete comment' }); }
  };

  // --- Rooms ---

  createRoom = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId } = req.params;
      const comDoc = await db.collection('communities').doc(communityId).get();
      if (!comDoc.exists) return res.status(404).json({ error: 'Community not found' });
      if (comDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Only the creator can manage rooms' });
      const { name, description, type } = req.body;
      if (!name) return res.status(400).json({ error: 'Name required' });
      const room = { communityId, name: sanitizeText(name), description: sanitizeText(description || ''), type: type || 'general', messageCount: 0, lastMessageAt: null, createdAt: Timestamp.now() };
      const ref = await db.collection('communities').doc(communityId).collection('rooms').add(room);
      res.status(201).json({ id: ref.id, ...room });
    } catch (e: any) { res.status(500).json({ error: 'Failed to create room' }); }
  };

  sendRoomMessage = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, roomId } = req.params;
      const memberDoc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (!memberDoc.exists) return res.status(403).json({ error: 'Must be a member' });
      const roomDoc = await db.collection('communities').doc(communityId).collection('rooms').doc(roomId).get();
      if (!roomDoc.exists) return res.status(404).json({ error: 'Room not found' });
      if (roomDoc.data()!.type === 'announcement' && !isModRole(memberDoc.data()!.role))
        return res.status(403).json({ error: 'Only moderators can post in announcement rooms' });
      const { content, type, mediaUrl } = req.body;
      if (!content && !mediaUrl) return res.status(400).json({ error: 'Content or media required' });
      const msg = { roomId, authorId: user.uid, authorName: user.name || '', authorAvatar: '', content: sanitizeText(content || ''), type: type || 'text', mediaUrl: mediaUrl || '', createdAt: Timestamp.now() };
      const ref = await db.collection('communities').doc(communityId).collection('rooms').doc(roomId).collection('messages').add(msg);
      await db.collection('communities').doc(communityId).collection('rooms').doc(roomId).update({ messageCount: FieldValue.increment(1), lastMessageAt: Timestamp.now() });
      res.status(201).json({ id: ref.id, ...msg });
    } catch (e: any) { res.status(500).json({ error: 'Failed to send message' }); }
  };

  listRoomMessages = async (req: Request, res: Response) => {
    try {
      const { communityId, roomId } = req.params;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const snap = await db.collection('communities').doc(communityId).collection('rooms').doc(roomId)
        .collection('messages').orderBy('createdAt', 'desc').limit(limit).get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })).reverse());
    } catch (e: any) { res.status(500).json({ error: 'Failed to list messages' }); }
  };

  // --- Direct Messages ---

  startConversation = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { recipientId, recipientName } = req.body;
      if (!recipientId) return res.status(400).json({ error: 'recipientId required' });
      const participants = [user.uid, recipientId].sort();
      const existing = await db.collection('directMessages').where('participants', '==', participants).limit(1).get();
      if (!existing.empty) return res.json({ id: existing.docs[0].id, ...existing.docs[0].data() });
      const convo = {
        participants, participantNames: { [user.uid]: user.name || '', [recipientId]: recipientName || '' },
        lastMessage: '', lastMessageAt: Timestamp.now(), createdAt: Timestamp.now(),
      };
      const ref = await db.collection('directMessages').add(convo);
      res.status(201).json({ id: ref.id, ...convo });
    } catch (e: any) { res.status(500).json({ error: 'Failed to start conversation' }); }
  };

  sendDirectMessage = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { conversationId } = req.params;
      const convoDoc = await db.collection('directMessages').doc(conversationId).get();
      if (!convoDoc.exists) return res.status(404).json({ error: 'Conversation not found' });
      if (!convoDoc.data()!.participants.includes(user.uid)) return res.status(403).json({ error: 'Not a participant' });
      const { content, type, mediaUrl } = req.body;
      if (!content && !mediaUrl) return res.status(400).json({ error: 'Content or media required' });
      const msg = { conversationId, senderId: user.uid, senderName: user.name || '', content: sanitizeText(content || ''), type: type || 'text', mediaUrl: mediaUrl || '', readBy: [user.uid], createdAt: Timestamp.now() };
      const ref = await db.collection('directMessages').doc(conversationId).collection('messages').add(msg);
      await db.collection('directMessages').doc(conversationId).update({ lastMessage: (content || '').substring(0, 100), lastMessageAt: Timestamp.now() });
      res.status(201).json({ id: ref.id, ...msg });
    } catch (e: any) { res.status(500).json({ error: 'Failed to send message' }); }
  };

  listConversations = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('directMessages').where('participants', 'array-contains', user.uid).orderBy('lastMessageAt', 'desc').limit(50).get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list conversations' }); }
  };

  listDirectMessages = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { conversationId } = req.params;
      const convoDoc = await db.collection('directMessages').doc(conversationId).get();
      if (!convoDoc.exists) return res.status(404).json({ error: 'Conversation not found' });
      if (!convoDoc.data()!.participants.includes(user.uid)) return res.status(403).json({ error: 'Not a participant' });
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const snap = await db.collection('directMessages').doc(conversationId).collection('messages').orderBy('createdAt', 'desc').limit(limit).get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })).reverse());
    } catch (e: any) { res.status(500).json({ error: 'Failed to list messages' }); }
  };

  // --- Moderation (3.4) ---

  updateMemberRole = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, userId } = req.params;
      const { role } = req.body;
      if (!['member', 'moderator'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
      const comDoc = await db.collection('communities').doc(communityId).get();
      if (!comDoc.exists) return res.status(404).json({ error: 'Community not found' });
      if (comDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Only the creator can change roles' });
      await db.collection('communities').doc(communityId).collection('members').doc(userId).update({ role });
      res.json({ userId, role });
    } catch (e: any) { res.status(500).json({ error: 'Failed to update role' }); }
  };

  banMember = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, userId } = req.params;
      const memberDoc = await db.collection('communities').doc(communityId).collection('members').doc(user.uid).get();
      if (!memberDoc.exists || !isModRole(memberDoc.data()!.role))
        return res.status(403).json({ error: 'Only moderators can ban members' });
      const targetDoc = await db.collection('communities').doc(communityId).collection('members').doc(userId).get();
      if (!targetDoc.exists) return res.status(404).json({ error: 'Member not found' });
      if (targetDoc.data()!.role === 'admin') return res.status(400).json({ error: 'Cannot ban the admin' });
      await db.collection('communities').doc(communityId).collection('members').doc(userId).delete();
      await db.collection('communities').doc(communityId).update({ memberCount: FieldValue.increment(-1) });
      await db.collection('communities').doc(communityId).collection('banned').doc(userId).set({ userId, bannedBy: user.uid, bannedAt: Timestamp.now() });
      res.json({ message: 'Member banned' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to ban member' }); }
  };

  reportPost = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { communityId, postId } = req.params;
      const { reason } = req.body;
      await db.collection('communities').doc(communityId).collection('reports').add({
        postId, reportedBy: user.uid, reason: sanitizeText(reason || ''), status: 'pending', createdAt: Timestamp.now(),
      });
      res.status(201).json({ message: 'Report submitted' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to report post' }); }
  };
}