import express from 'express';
import { ClassController } from '../controllers/classController';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();
const classController = new ClassController();

router.get('/:bookingId/join', authMiddleware as any, (req, res) => classController.joinClass(req, res));

export default router;
