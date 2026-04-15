import { Timestamp } from 'firebase-admin/firestore';

export interface Community {
  id?: string;
  name: string;
  description: string;
  creatorId: string;
  creatorName: string;
  type: 'free' | 'paid';
  price: number;
  currency: string;
  coverImage: string;
  memberCount: number;
  postCount: number;
  tags: string[];
  status: 'active' | 'archived';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CommunityPost {
  id?: string;
  communityId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  type: 'text' | 'image' | 'poll' | 'video';
  mediaUrl: string;
  pollOptions: PollOption[];
  likesCount: number;
  commentsCount: number;
  isPinned: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  voterIds: string[];
}

export interface PostComment {
  id?: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  likesCount: number;
  parentCommentId: string;
  createdAt: Timestamp;
}

export interface CommunityRoom {
  id?: string;
  communityId: string;
  name: string;
  description: string;
  type: 'general' | 'announcement' | 'topic';
  messageCount: number;
  lastMessageAt: Timestamp | null;
  createdAt: Timestamp;
}

export interface RoomMessage {
  id?: string;
  roomId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  type: 'text' | 'image' | 'file';
  mediaUrl: string;
  createdAt: Timestamp;
}

export interface CommunityMember {
  id?: string;
  userId: string;
  communityId: string;
  displayName: string;
  avatar: string;
  role: 'admin' | 'moderator' | 'member';
  joinedAt: Timestamp;
}

export interface DirectConversation {
  id?: string;
  participants: string[];
  participantNames: Record<string, string>;
  lastMessage: string;
  lastMessageAt: Timestamp;
  createdAt: Timestamp;
}

export interface DirectMessage {
  id?: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  type: 'text' | 'image' | 'file';
  mediaUrl: string;
  readBy: string[];
  createdAt: Timestamp;
}