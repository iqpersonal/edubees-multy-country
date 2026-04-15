import { Router } from 'express';
import { CommunityController } from '../controllers/communityController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const cc = new CommunityController();

// Public
router.get('/', cc.listCommunities);
router.get('/:communityId', cc.getCommunity);

// Protected - Community CRUD
router.post('/', authMiddleware, cc.createCommunity);
router.put('/:communityId', authMiddleware, cc.updateCommunity);

// Membership
router.post('/:communityId/join', authMiddleware, cc.joinCommunity);
router.post('/:communityId/leave', authMiddleware, cc.leaveCommunity);
router.get('/:communityId/membership', authMiddleware, cc.getMembership);

// Posts
router.get('/:communityId/posts', cc.listPosts);
router.post('/:communityId/posts', authMiddleware, cc.createPost);
router.delete('/:communityId/posts/:postId', authMiddleware, cc.deletePost);
router.post('/:communityId/posts/:postId/like', authMiddleware, cc.likePost);
router.post('/:communityId/posts/:postId/vote', authMiddleware, cc.votePoll);
router.post('/:communityId/posts/:postId/pin', authMiddleware, cc.pinPost);

// Comments
router.get('/:communityId/posts/:postId/comments', cc.listComments);
router.post('/:communityId/posts/:postId/comments', authMiddleware, cc.addComment);
router.delete('/:communityId/posts/:postId/comments/:commentId', authMiddleware, cc.deleteComment);

// Rooms
router.post('/:communityId/rooms', authMiddleware, cc.createRoom);
router.get('/:communityId/rooms/:roomId/messages', cc.listRoomMessages);
router.post('/:communityId/rooms/:roomId/messages', authMiddleware, cc.sendRoomMessage);

// Direct Messages
router.get('/dm/conversations', authMiddleware, cc.listConversations);
router.post('/dm/conversations', authMiddleware, cc.startConversation);
router.get('/dm/conversations/:conversationId/messages', authMiddleware, cc.listDirectMessages);
router.post('/dm/conversations/:conversationId/messages', authMiddleware, cc.sendDirectMessage);

// Moderation
router.put('/:communityId/members/:userId/role', authMiddleware, cc.updateMemberRole);
router.post('/:communityId/members/:userId/ban', authMiddleware, cc.banMember);
router.post('/:communityId/posts/:postId/report', authMiddleware, cc.reportPost);

export default router;