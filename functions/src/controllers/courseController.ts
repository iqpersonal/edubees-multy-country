import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';
import { AuthRequest } from '../middleware/auth';

export class CourseController {
    /**
     * Creates a new course.
     * Only 'tutor' role allowed.
     */
    async createCourse(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const userRole = authReq.user?.role;

        if (!userId || userRole !== 'tutor') {
            return res.status(403).json({ error: 'Unauthorized: Only tutors can create courses' });
        }

        try {
            const { title, subject, price, currency, description, level } = req.body;

            // Basic Validation
            if (!title || !subject || !price) {
                return res.status(400).json({ error: 'Missing required fields: title, subject, price' });
            }

            const db = firebaseAdmin.firestore();

            // Get Tutor Name for denormalization
            const tutorDoc = await db.collection('tutors').doc(userId).get();
            const tutorData = tutorDoc.data();
            const tutorName = tutorData?.name || 'Unknown Tutor';

            const newCourse = {
                title,
                subject,
                price: Number(price),
                currency: currency || 'SAR',
                description: description || '',
                level: level || 'General',
                tutorId: userId,
                tutorName: tutorName,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                rating: 0,
                studentsCount: 0,
                modules: [] // Initialize empty curriculum
            };

            const courseRef = await db.collection('courses').add(newCourse);

            return res.status(201).json({
                id: courseRef.id,
                ...newCourse
            });
        } catch (error) {
            console.error('Error creating course:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * List courses (optional, if we want server-side filtering later)
     * currently handled by client-side Firestore SDK for simplicity, but good to have API.
     */
    async listCourses(req: Request, res: Response) {
        try {
            const snapshot = await firebaseAdmin.firestore().collection('courses').get();
            const courses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json(courses);
        } catch (error) {
            console.error('Error listing courses:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }
}
