import { Router } from 'express';
import { CourseController } from '../controllers/courseController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const cc = new CourseController();

// Public
router.get('/', cc.listCourses);
router.get('/:courseId', cc.getCourse);

// Protected - Course CRUD
router.post('/', authMiddleware, cc.createCourse);
router.put('/:courseId', authMiddleware, cc.updateCourse);

// Sections
router.post('/:courseId/sections', authMiddleware, cc.createSection);
router.put('/:courseId/sections/:sectionId', authMiddleware, cc.updateSection);
router.delete('/:courseId/sections/:sectionId', authMiddleware, cc.deleteSection);

// Lessons
router.post('/:courseId/sections/:sectionId/lessons', authMiddleware, cc.createLesson);
router.put('/:courseId/sections/:sectionId/lessons/:lessonId', authMiddleware, cc.updateLesson);
router.delete('/:courseId/sections/:sectionId/lessons/:lessonId', authMiddleware, cc.deleteLesson);

// Enrollment
router.post('/:courseId/enroll', authMiddleware, cc.enrollInCourse);
router.get('/:courseId/enrollment', authMiddleware, cc.getEnrollment);
router.post('/:courseId/lessons/:lessonId/complete', authMiddleware, cc.completeLesson);

// Submissions
router.post('/:courseId/sections/:sectionId/lessons/:lessonId/submit-quiz', authMiddleware, cc.submitQuiz);
router.post('/:courseId/sections/:sectionId/lessons/:lessonId/submit-assignment', authMiddleware, cc.submitAssignment);
router.put('/:courseId/sections/:sectionId/lessons/:lessonId/grade/:studentId', authMiddleware, cc.gradeAssignment);
router.get('/:courseId/sections/:sectionId/lessons/:lessonId/submissions', authMiddleware, cc.listSubmissions);

export default router;