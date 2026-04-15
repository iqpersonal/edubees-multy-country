import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';
import { AuthRequest } from '../middleware/auth';

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_CONTENT_LENGTH = 50000;
const MAX_SUBJECT_LENGTH = 100;
const MAX_PAGE_SIZE = 50;
const DEFAULT_PAGE_SIZE = 20;
const VALID_CURRENCIES = ['SAR', 'AED', 'KWD', 'USD'];
const VALID_LEVELS = ['General', 'Beginner', 'Intermediate', 'Advanced'];
const VALID_STATUSES = ['draft', 'published', 'archived'];
const VALID_LESSON_TYPES = ['video', 'text', 'quiz', 'assignment'];

function sanitizeText(input: string, maxLength: number): string {
    if (!input || typeof input !== 'string') return '';
    return input.replace(/<script[^>]*>.*?<\/script>/gi, '').replace(/<iframe[^>]*>.*?<\/iframe>/gi, '').trim().substring(0, maxLength);
}

function isCreatorRole(role?: string): boolean {
    return role === 'tutor' || role === 'teacher' || role === 'creator';
}

export class CourseController {
    async createCourse(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const userRole = authReq.user?.role;
        if (!userId || !isCreatorRole(userRole)) return res.status(403).json({ error: 'Only creators can create courses' });
        try {
            const { title, subject, price, currency, description, level, tags, requirements, whatYouLearn } = req.body;
            if (!title || typeof title !== 'string' || title.trim().length === 0) return res.status(400).json({ error: 'Title is required' });
            if (!subject || typeof subject !== 'string') return res.status(400).json({ error: 'Subject is required' });
            if (price === undefined || isNaN(Number(price)) || Number(price) < 0 || Number(price) > 100000) return res.status(400).json({ error: 'Invalid price' });
            const db = firebaseAdmin.firestore();
            const userDoc = await db.collection('users').doc(userId).get();
            const creatorName = userDoc.data()?.name || 'Unknown';
            const now = new Date().toISOString();
            const newCourse = {
                title: sanitizeText(title, MAX_TITLE_LENGTH), subject: sanitizeText(subject, MAX_SUBJECT_LENGTH),
                price: Number(price), currency: VALID_CURRENCIES.includes(currency) ? currency : 'SAR',
                description: sanitizeText(description || '', MAX_DESCRIPTION_LENGTH),
                level: VALID_LEVELS.includes(level) ? level : 'General',
                creatorId: userId, creatorName, status: 'draft' as const,
                sectionCount: 0, lessonCount: 0, totalDuration: 0, enrolledCount: 0, rating: 0, reviewCount: 0,
                tags: Array.isArray(tags) ? tags.map((t: string) => sanitizeText(t, 50)).slice(0, 10) : [],
                requirements: Array.isArray(requirements) ? requirements.map((r: string) => sanitizeText(r, 200)).slice(0, 10) : [],
                whatYouLearn: Array.isArray(whatYouLearn) ? whatYouLearn.map((w: string) => sanitizeText(w, 200)).slice(0, 10) : [],
                createdAt: now, updatedAt: now,
            };
            const courseRef = await db.collection('courses').add(newCourse);
            return res.status(201).json({ id: courseRef.id, ...newCourse });
        } catch (error) { console.error('Error creating course:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async updateCourse(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId } = req.params;
        if (!userId || !courseId) return res.status(400).json({ error: 'Missing parameters' });
        try {
            const db = firebaseAdmin.firestore();
            const courseRef = db.collection('courses').doc(courseId);
            const courseDoc = await courseRef.get();
            if (!courseDoc.exists) return res.status(404).json({ error: 'Course not found' });
            if (courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Not your course' });
            const allowed = ['title', 'description', 'subject', 'level', 'price', 'currency', 'tags', 'requirements', 'whatYouLearn', 'status', 'thumbnail', 'promoVideoUrl'];
            const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
            for (const key of allowed) {
                if (req.body[key] !== undefined) {
                    if (key === 'title') updates[key] = sanitizeText(req.body[key], MAX_TITLE_LENGTH);
                    else if (key === 'description') updates[key] = sanitizeText(req.body[key], MAX_DESCRIPTION_LENGTH);
                    else if (key === 'status' && VALID_STATUSES.includes(req.body[key])) {
                        updates[key] = req.body[key];
                        if (req.body[key] === 'published' && !courseDoc.data()?.publishedAt) updates.publishedAt = new Date().toISOString();
                    } else if (key === 'price') updates[key] = Math.max(0, Math.min(100000, Number(req.body[key])));
                    else if (key === 'currency' && VALID_CURRENCIES.includes(req.body[key])) updates[key] = req.body[key];
                    else if (key === 'level' && VALID_LEVELS.includes(req.body[key])) updates[key] = req.body[key];
                    else if (Array.isArray(req.body[key])) updates[key] = req.body[key].slice(0, 10);
                    else if (typeof req.body[key] === 'string') updates[key] = sanitizeText(req.body[key], 500);
                }
            }
            await courseRef.update(updates);
            return res.json({ id: courseId, ...updates });
        } catch (error) { console.error('Error updating course:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }
    async getCourse(req: Request, res: Response) {
        try {
            const { courseId } = req.params;
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists) return res.status(404).json({ error: 'Course not found' });
            const sectionsSnap = await db.collection('courses').doc(courseId).collection('sections').orderBy('order').get();
            const sections = await Promise.all(sectionsSnap.docs.map(async (secDoc) => {
                const lessonsSnap = await db.collection('courses').doc(courseId).collection('sections').doc(secDoc.id).collection('lessons').orderBy('order').get();
                return { id: secDoc.id, ...secDoc.data(), lessons: lessonsSnap.docs.map(l => ({ id: l.id, ...l.data() })) };
            }));
            return res.json({ id: courseDoc.id, ...courseDoc.data(), sections });
        } catch (error) { console.error('Error getting course:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async listCourses(req: Request, res: Response) {
        try {
            const limitParam = parseInt(req.query.limit as string) || DEFAULT_PAGE_SIZE;
            const pageSize = Math.min(Math.max(1, limitParam), MAX_PAGE_SIZE);
            const startAfter = req.query.startAfter as string | undefined;
            const creatorId = req.query.creatorId as string | undefined;
            const status = req.query.status as string | undefined;
            const db = firebaseAdmin.firestore();
            let query: FirebaseFirestore.Query = db.collection('courses').orderBy('createdAt', 'desc');
            if (creatorId) query = query.where('creatorId', '==', creatorId);
            if (status && VALID_STATUSES.includes(status)) query = query.where('status', '==', status);
            query = query.limit(pageSize);
            if (startAfter) {
                const startDoc = await db.collection('courses').doc(startAfter).get();
                if (startDoc.exists) query = query.startAfter(startDoc);
            }
            const snapshot = await query.get();
            const courses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json({ courses, hasMore: courses.length === pageSize, lastId: courses.length > 0 ? courses[courses.length - 1].id : null });
        } catch (error) { console.error('Error listing courses:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async createSection(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists) return res.status(404).json({ error: 'Course not found' });
            if (courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Not your course' });
            const { title, description } = req.body;
            if (!title || typeof title !== 'string') return res.status(400).json({ error: 'Title is required' });
            const existingSections = await db.collection('courses').doc(courseId).collection('sections').get();
            const now = new Date().toISOString();
            const section = { courseId, title: sanitizeText(title, MAX_TITLE_LENGTH), description: sanitizeText(description || '', MAX_DESCRIPTION_LENGTH), order: existingSections.size, lessonCount: 0, totalDuration: 0, createdAt: now, updatedAt: now };
            const ref = await db.collection('courses').doc(courseId).collection('sections').add(section);
            await db.collection('courses').doc(courseId).update({ sectionCount: existingSections.size + 1, updatedAt: now });
            return res.status(201).json({ id: ref.id, ...section });
        } catch (error) { console.error('Error creating section:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async updateSection(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const sectionRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId);
            if (!(await sectionRef.get()).exists) return res.status(404).json({ error: 'Section not found' });
            const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
            if (req.body.title) updates.title = sanitizeText(req.body.title, MAX_TITLE_LENGTH);
            if (req.body.description !== undefined) updates.description = sanitizeText(req.body.description, MAX_DESCRIPTION_LENGTH);
            if (typeof req.body.order === 'number') updates.order = req.body.order;
            await sectionRef.update(updates);
            return res.json({ id: sectionId, ...updates });
        } catch (error) { console.error('Error updating section:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async deleteSection(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const lessonsSnap = await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').get();
            const batch = db.batch();
            lessonsSnap.docs.forEach(doc => batch.delete(doc.ref));
            batch.delete(db.collection('courses').doc(courseId).collection('sections').doc(sectionId));
            await batch.commit();
            const remaining = await db.collection('courses').doc(courseId).collection('sections').get();
            const totalLessons = remaining.docs.reduce((s, d) => s + (d.data().lessonCount || 0), 0);
            const totalDuration = remaining.docs.reduce((s, d) => s + (d.data().totalDuration || 0), 0);
            await db.collection('courses').doc(courseId).update({ sectionCount: remaining.size, lessonCount: totalLessons, totalDuration, updatedAt: new Date().toISOString() });
            return res.json({ success: true });
        } catch (error) { console.error('Error deleting section:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }
    async getCourse(req: Request, res: Response) {
        try {
            const { courseId } = req.params;
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists) return res.status(404).json({ error: 'Course not found' });
            const sectionsSnap = await db.collection('courses').doc(courseId).collection('sections').orderBy('order').get();
            const sections = await Promise.all(sectionsSnap.docs.map(async (secDoc) => {
                const lessonsSnap = await db.collection('courses').doc(courseId).collection('sections').doc(secDoc.id).collection('lessons').orderBy('order').get();
                return { id: secDoc.id, ...secDoc.data(), lessons: lessonsSnap.docs.map(l => ({ id: l.id, ...l.data() })) };
            }));
            return res.json({ id: courseDoc.id, ...courseDoc.data(), sections });
        } catch (error) { console.error('Error getting course:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async listCourses(req: Request, res: Response) {
        try {
            const limitParam = parseInt(req.query.limit as string) || DEFAULT_PAGE_SIZE;
            const pageSize = Math.min(Math.max(1, limitParam), MAX_PAGE_SIZE);
            const startAfter = req.query.startAfter as string | undefined;
            const creatorId = req.query.creatorId as string | undefined;
            const status = req.query.status as string | undefined;
            const db = firebaseAdmin.firestore();
            let query: FirebaseFirestore.Query = db.collection('courses').orderBy('createdAt', 'desc');
            if (creatorId) query = query.where('creatorId', '==', creatorId);
            if (status && VALID_STATUSES.includes(status)) query = query.where('status', '==', status);
            query = query.limit(pageSize);
            if (startAfter) {
                const startDoc = await db.collection('courses').doc(startAfter).get();
                if (startDoc.exists) query = query.startAfter(startDoc);
            }
            const snapshot = await query.get();
            const courses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json({ courses, hasMore: courses.length === pageSize, lastId: courses.length > 0 ? courses[courses.length - 1].id : null });
        } catch (error) { console.error('Error listing courses:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async createSection(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists) return res.status(404).json({ error: 'Course not found' });
            if (courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Not your course' });
            const { title, description } = req.body;
            if (!title || typeof title !== 'string') return res.status(400).json({ error: 'Title is required' });
            const existingSections = await db.collection('courses').doc(courseId).collection('sections').get();
            const now = new Date().toISOString();
            const section = { courseId, title: sanitizeText(title, MAX_TITLE_LENGTH), description: sanitizeText(description || '', MAX_DESCRIPTION_LENGTH), order: existingSections.size, lessonCount: 0, totalDuration: 0, createdAt: now, updatedAt: now };
            const ref = await db.collection('courses').doc(courseId).collection('sections').add(section);
            await db.collection('courses').doc(courseId).update({ sectionCount: existingSections.size + 1, updatedAt: now });
            return res.status(201).json({ id: ref.id, ...section });
        } catch (error) { console.error('Error creating section:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async updateSection(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const sectionRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId);
            if (!(await sectionRef.get()).exists) return res.status(404).json({ error: 'Section not found' });
            const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
            if (req.body.title) updates.title = sanitizeText(req.body.title, MAX_TITLE_LENGTH);
            if (req.body.description !== undefined) updates.description = sanitizeText(req.body.description, MAX_DESCRIPTION_LENGTH);
            if (typeof req.body.order === 'number') updates.order = req.body.order;
            await sectionRef.update(updates);
            return res.json({ id: sectionId, ...updates });
        } catch (error) { console.error('Error updating section:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async deleteSection(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const lessonsSnap = await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').get();
            const batch = db.batch();
            lessonsSnap.docs.forEach(doc => batch.delete(doc.ref));
            batch.delete(db.collection('courses').doc(courseId).collection('sections').doc(sectionId));
            await batch.commit();
            const remaining = await db.collection('courses').doc(courseId).collection('sections').get();
            const totalLessons = remaining.docs.reduce((s, d) => s + (d.data().lessonCount || 0), 0);
            const totalDuration = remaining.docs.reduce((s, d) => s + (d.data().totalDuration || 0), 0);
            await db.collection('courses').doc(courseId).update({ sectionCount: remaining.size, lessonCount: totalLessons, totalDuration, updatedAt: new Date().toISOString() });
            return res.json({ success: true });
        } catch (error) { console.error('Error deleting section:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }
    async createLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const sectionRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId);
            const sectionDoc = await sectionRef.get();
            if (!sectionDoc.exists) return res.status(404).json({ error: 'Section not found' });
            const { title, type, content, videoUrl, videoDuration, isFree, estimatedMinutes, quizQuestions, passingScore, assignmentPrompt, maxScore } = req.body;
            if (!title) return res.status(400).json({ error: 'Title is required' });
            if (!VALID_LESSON_TYPES.includes(type)) return res.status(400).json({ error: 'Invalid lesson type' });
            const existingLessons = await sectionRef.collection('lessons').get();
            const now = new Date().toISOString();
            const lesson: Record<string, any> = { sectionId, courseId, title: sanitizeText(title, MAX_TITLE_LENGTH), type, order: existingLessons.size, isFree: Boolean(isFree), estimatedMinutes: Number(estimatedMinutes) || 0, createdAt: now, updatedAt: now };
            if (type === 'video') { lesson.videoUrl = videoUrl || ''; lesson.videoDuration = Number(videoDuration) || 0; }
            else if (type === 'text') { lesson.content = sanitizeText(content || '', MAX_CONTENT_LENGTH); }
            else if (type === 'quiz') { lesson.quizQuestions = Array.isArray(quizQuestions) ? quizQuestions.slice(0, 50) : []; lesson.passingScore = Number(passingScore) || 70; }
            else if (type === 'assignment') { lesson.assignmentPrompt = sanitizeText(assignmentPrompt || '', MAX_DESCRIPTION_LENGTH); lesson.maxScore = Number(maxScore) || 100; }
            const ref = await sectionRef.collection('lessons').add(lesson);
            const newCount = existingLessons.size + 1;
            const newDur = (sectionDoc.data()?.totalDuration || 0) + (lesson.estimatedMinutes || 0);
            await sectionRef.update({ lessonCount: newCount, totalDuration: newDur, updatedAt: now });
            const allSections = await db.collection('courses').doc(courseId).collection('sections').get();
            await db.collection('courses').doc(courseId).update({ lessonCount: allSections.docs.reduce((s, d) => s + (d.data().lessonCount || 0), 0), totalDuration: allSections.docs.reduce((s, d) => s + (d.data().totalDuration || 0), 0), updatedAt: now });
            return res.status(201).json({ id: ref.id, ...lesson });
        } catch (error) { console.error('Error creating lesson:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async updateLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const lessonRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId);
            if (!(await lessonRef.get()).exists) return res.status(404).json({ error: 'Lesson not found' });
            const allowed = ['title', 'content', 'videoUrl', 'videoDuration', 'isFree', 'estimatedMinutes', 'quizQuestions', 'passingScore', 'assignmentPrompt', 'maxScore', 'order'];
            const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
            for (const key of allowed) { if (req.body[key] !== undefined) { if (key === 'title') updates[key] = sanitizeText(req.body[key], MAX_TITLE_LENGTH); else if (key === 'content') updates[key] = sanitizeText(req.body[key], MAX_CONTENT_LENGTH); else updates[key] = req.body[key]; } }
            await lessonRef.update(updates);
            return res.json({ id: lessonId, ...updates });
        } catch (error) { console.error('Error updating lesson:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async deleteLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).delete();
            const remaining = await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').get();
            const secDur = remaining.docs.reduce((s, d) => s + (d.data().estimatedMinutes || 0), 0);
            await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).update({ lessonCount: remaining.size, totalDuration: secDur, updatedAt: new Date().toISOString() });
            const allSec = await db.collection('courses').doc(courseId).collection('sections').get();
            await db.collection('courses').doc(courseId).update({ lessonCount: allSec.docs.reduce((s, d) => s + (d.data().lessonCount || 0), 0), totalDuration: allSec.docs.reduce((s, d) => s + (d.data().totalDuration || 0), 0), updatedAt: new Date().toISOString() });
            return res.json({ success: true });
        } catch (error) { console.error('Error deleting lesson:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }
    async createLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const sectionRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId);
            const sectionDoc = await sectionRef.get();
            if (!sectionDoc.exists) return res.status(404).json({ error: 'Section not found' });
            const { title, type, content, videoUrl, videoDuration, isFree, estimatedMinutes, quizQuestions, passingScore, assignmentPrompt, maxScore } = req.body;
            if (!title) return res.status(400).json({ error: 'Title is required' });
            if (!VALID_LESSON_TYPES.includes(type)) return res.status(400).json({ error: 'Invalid lesson type' });
            const existingLessons = await sectionRef.collection('lessons').get();
            const now = new Date().toISOString();
            const lesson: Record<string, any> = { sectionId, courseId, title: sanitizeText(title, MAX_TITLE_LENGTH), type, order: existingLessons.size, isFree: Boolean(isFree), estimatedMinutes: Number(estimatedMinutes) || 0, createdAt: now, updatedAt: now };
            if (type === 'video') { lesson.videoUrl = videoUrl || ''; lesson.videoDuration = Number(videoDuration) || 0; }
            else if (type === 'text') { lesson.content = sanitizeText(content || '', MAX_CONTENT_LENGTH); }
            else if (type === 'quiz') { lesson.quizQuestions = Array.isArray(quizQuestions) ? quizQuestions.slice(0, 50) : []; lesson.passingScore = Number(passingScore) || 70; }
            else if (type === 'assignment') { lesson.assignmentPrompt = sanitizeText(assignmentPrompt || '', MAX_DESCRIPTION_LENGTH); lesson.maxScore = Number(maxScore) || 100; }
            const ref = await sectionRef.collection('lessons').add(lesson);
            const newCount = existingLessons.size + 1;
            const newDur = (sectionDoc.data()?.totalDuration || 0) + (lesson.estimatedMinutes || 0);
            await sectionRef.update({ lessonCount: newCount, totalDuration: newDur, updatedAt: now });
            const allSections = await db.collection('courses').doc(courseId).collection('sections').get();
            await db.collection('courses').doc(courseId).update({ lessonCount: allSections.docs.reduce((s, d) => s + (d.data().lessonCount || 0), 0), totalDuration: allSections.docs.reduce((s, d) => s + (d.data().totalDuration || 0), 0), updatedAt: now });
            return res.status(201).json({ id: ref.id, ...lesson });
        } catch (error) { console.error('Error creating lesson:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async updateLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            const lessonRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId);
            if (!(await lessonRef.get()).exists) return res.status(404).json({ error: 'Lesson not found' });
            const allowed = ['title', 'content', 'videoUrl', 'videoDuration', 'isFree', 'estimatedMinutes', 'quizQuestions', 'passingScore', 'assignmentPrompt', 'maxScore', 'order'];
            const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
            for (const key of allowed) { if (req.body[key] !== undefined) { if (key === 'title') updates[key] = sanitizeText(req.body[key], MAX_TITLE_LENGTH); else if (key === 'content') updates[key] = sanitizeText(req.body[key], MAX_CONTENT_LENGTH); else updates[key] = req.body[key]; } }
            await lessonRef.update(updates);
            return res.json({ id: lessonId, ...updates });
        } catch (error) { console.error('Error updating lesson:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async deleteLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Forbidden' });
            await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).delete();
            const remaining = await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').get();
            const secDur = remaining.docs.reduce((s, d) => s + (d.data().estimatedMinutes || 0), 0);
            await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).update({ lessonCount: remaining.size, totalDuration: secDur, updatedAt: new Date().toISOString() });
            const allSec = await db.collection('courses').doc(courseId).collection('sections').get();
            await db.collection('courses').doc(courseId).update({ lessonCount: allSec.docs.reduce((s, d) => s + (d.data().lessonCount || 0), 0), totalDuration: allSec.docs.reduce((s, d) => s + (d.data().totalDuration || 0), 0), updatedAt: new Date().toISOString() });
            return res.json({ success: true });
        } catch (error) { console.error('Error deleting lesson:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }
    async enrollInCourse(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists) return res.status(404).json({ error: 'Course not found' });
            if (courseDoc.data()?.status !== 'published') return res.status(400).json({ error: 'Course not available' });
            const enrollRef = db.collection('courses').doc(courseId).collection('enrollments').doc(userId);
            if ((await enrollRef.get()).exists) return res.status(409).json({ error: 'Already enrolled' });
            const now = new Date().toISOString();
            const enrollment = { userId, courseId, completedLessons: [], progress: 0, enrolledAt: now, lastAccessedAt: now };
            await enrollRef.set(enrollment);
            await db.collection('courses').doc(courseId).update({ enrolledCount: (courseDoc.data()?.enrolledCount || 0) + 1 });
            return res.status(201).json(enrollment);
        } catch (error) { console.error('Error enrolling:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async getEnrollment(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const doc = await db.collection('courses').doc(courseId).collection('enrollments').doc(userId).get();
            if (!doc.exists) return res.status(404).json({ error: 'Not enrolled' });
            return res.json({ id: doc.id, ...doc.data() });
        } catch (error) { console.error('Error:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async completeLesson(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const enrollRef = db.collection('courses').doc(courseId).collection('enrollments').doc(userId);
            const enrollDoc = await enrollRef.get();
            if (!enrollDoc.exists) return res.status(404).json({ error: 'Not enrolled' });
            const data = enrollDoc.data()!;
            const completed = new Set<string>(data.completedLessons || []);
            completed.add(lessonId);
            const courseDoc = await db.collection('courses').doc(courseId).get();
            const totalLessons = courseDoc.data()?.lessonCount || 1;
            const progress = Math.round((completed.size / totalLessons) * 100);
            const updates: Record<string, any> = { completedLessons: Array.from(completed), currentLessonId: lessonId, progress, lastAccessedAt: new Date().toISOString() };
            if (progress >= 100) updates.completedAt = new Date().toISOString();
            await enrollRef.update(updates);
            return res.json(updates);
        } catch (error) { console.error('Error:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async submitQuiz(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            if (!(await db.collection('courses').doc(courseId).collection('enrollments').doc(userId).get()).exists) return res.status(403).json({ error: 'Not enrolled' });
            const lessonDoc = await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).get();
            if (!lessonDoc.exists || lessonDoc.data()?.type !== 'quiz') return res.status(400).json({ error: 'Not a quiz' });
            const { answers } = req.body;
            if (!Array.isArray(answers)) return res.status(400).json({ error: 'Answers required' });
            const questions = lessonDoc.data()?.quizQuestions || [];
            let correct = 0;
            for (let i = 0; i < questions.length; i++) { if (answers[i] === questions[i].correctIndex) correct++; }
            const score = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
            const submission = { lessonId, userId, type: 'quiz', answers, score, passed: score >= (lessonDoc.data()?.passingScore || 70), submittedAt: new Date().toISOString() };
            await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).collection('submissions').doc(userId).set(submission);
            return res.status(201).json(submission);
        } catch (error) { console.error('Error:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async submitAssignment(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            if (!(await db.collection('courses').doc(courseId).collection('enrollments').doc(userId).get()).exists) return res.status(403).json({ error: 'Not enrolled' });
            const { submissionText, submissionFileUrl } = req.body;
            if (!submissionText && !submissionFileUrl) return res.status(400).json({ error: 'Content required' });
            const submission = { lessonId, userId, type: 'assignment', submissionText: sanitizeText(submissionText || '', MAX_CONTENT_LENGTH), submissionFileUrl: submissionFileUrl || null, submittedAt: new Date().toISOString() };
            await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).collection('submissions').doc(userId).set(submission);
            return res.status(201).json(submission);
        } catch (error) { console.error('Error:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async gradeAssignment(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId, studentId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Only creator can grade' });
            const { grade, feedback } = req.body;
            if (grade === undefined || isNaN(Number(grade))) return res.status(400).json({ error: 'Grade required' });
            const subRef = db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).collection('submissions').doc(studentId);
            if (!(await subRef.get()).exists) return res.status(404).json({ error: 'Submission not found' });
            const updates = { grade: Number(grade), feedback: sanitizeText(feedback || '', MAX_DESCRIPTION_LENGTH), gradedBy: userId, gradedAt: new Date().toISOString() };
            await subRef.update(updates);
            return res.json(updates);
        } catch (error) { console.error('Error:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }

    async listSubmissions(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const userId = authReq.user?.userId;
        const { courseId, sectionId, lessonId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Unauthorized' });
        try {
            const db = firebaseAdmin.firestore();
            const courseDoc = await db.collection('courses').doc(courseId).get();
            if (!courseDoc.exists || courseDoc.data()?.creatorId !== userId) return res.status(403).json({ error: 'Only creator can view' });
            const snap = await db.collection('courses').doc(courseId).collection('sections').doc(sectionId).collection('lessons').doc(lessonId).collection('submissions').get();
            return res.json({ submissions: snap.docs.map(d => ({ id: d.id, ...d.data() })) });
        } catch (error) { console.error('Error:', error); return res.status(500).json({ error: 'Internal Server Error' }); }
    }
}