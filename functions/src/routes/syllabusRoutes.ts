import { Router } from 'express';
import { SyllabusController } from '../controllers/syllabusController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const syllabusController = new SyllabusController();

// Public routes — no auth required
router.get('/boards', (req, res) => syllabusController.listBoards(req, res));
router.get('/boards/:boardId/standards', (req, res) => syllabusController.listStandards(req, res));
router.get('/boards/:boardId/standards/:standardId/subjects', (req, res) => syllabusController.listSubjects(req, res));
router.get('/boards/:boardId/standards/:standardId/subjects/:subjectId/topics', (req, res) => syllabusController.listTopics(req, res));

// Full tree (public, useful for client caching)
router.get('/tree/:boardId', (req, res) => syllabusController.getBoardTree(req, res));

// Admin-only: add topic
router.post('/boards/:boardId/standards/:standardId/subjects/:subjectId/topics', authMiddleware as any, (req, res) => syllabusController.addTopic(req as any, res));

export default router;