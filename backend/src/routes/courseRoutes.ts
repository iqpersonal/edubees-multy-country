import { Router } from 'express';
import { CourseController } from '../controllers/courseController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const courseController = new CourseController();

// Protected Routes
router.post('/', authMiddleware, courseController.createCourse);

// Public Routes (Optional, can rely on client SDK)
router.get('/', courseController.listCourses);

export default router;
