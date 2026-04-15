import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';
import { AuthRequest } from '../middleware/auth';

export class SyllabusController {
    /**
     * GET /syllabus/boards
     * Public — list all boards (CBSE, Kerala State).
     */
    async listBoards(req: Request, res: Response) {
        try {
            const db = firebaseAdmin.firestore();
            const snapshot = await db.collection('boards').get();
            const boards = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json(boards);
        } catch (error) {
            console.error('Error listing boards:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * GET /syllabus/boards/:boardId/standards
     * Public — list standards (classes) under a board.
     */
    async listStandards(req: Request, res: Response) {
        try {
            const { boardId } = req.params;
            const db = firebaseAdmin.firestore();
            const snapshot = await db.collection('boards').doc(boardId)
                .collection('standards').orderBy('name').get();

            if (snapshot.empty) {
                return res.status(404).json({ error: 'Board not found or has no standards' });
            }

            const standards = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json(standards);
        } catch (error) {
            console.error('Error listing standards:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * GET /syllabus/boards/:boardId/standards/:standardId/subjects
     * Public — list subjects under a standard.
     */
    async listSubjects(req: Request, res: Response) {
        try {
            const { boardId, standardId } = req.params;
            const db = firebaseAdmin.firestore();
            const snapshot = await db.collection('boards').doc(boardId)
                .collection('standards').doc(standardId)
                .collection('subjects').get();

            if (snapshot.empty) {
                return res.status(404).json({ error: 'Standard not found or has no subjects' });
            }

            const subjects = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json(subjects);
        } catch (error) {
            console.error('Error listing subjects:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * GET /syllabus/boards/:boardId/standards/:standardId/subjects/:subjectId/topics
     * Public — list topics under a subject.
     */
    async listTopics(req: Request, res: Response) {
        try {
            const { boardId, standardId, subjectId } = req.params;
            const db = firebaseAdmin.firestore();
            const snapshot = await db.collection('boards').doc(boardId)
                .collection('standards').doc(standardId)
                .collection('subjects').doc(subjectId)
                .collection('topics').orderBy('order').get();

            if (snapshot.empty) {
                return res.status(404).json({ error: 'Subject not found or has no topics' });
            }

            const topics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return res.json(topics);
        } catch (error) {
            console.error('Error listing topics:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * GET /syllabus/tree/:boardId
     * Public — returns entire board hierarchy in one call (for client-side caching).
     */
    async getBoardTree(req: Request, res: Response) {
        try {
            const { boardId } = req.params;
            const db = firebaseAdmin.firestore();

            const boardDoc = await db.collection('boards').doc(boardId).get();
            if (!boardDoc.exists) {
                return res.status(404).json({ error: 'Board not found' });
            }

            const standardsSnap = await boardDoc.ref.collection('standards').orderBy('name').get();
            const standards = [];

            for (const stdDoc of standardsSnap.docs) {
                const subjectsSnap = await stdDoc.ref.collection('subjects').get();
                const subjects = [];

                for (const subjDoc of subjectsSnap.docs) {
                    const topicsSnap = await subjDoc.ref.collection('topics').orderBy('order').get();
                    const topics = topicsSnap.docs.map(t => ({ id: t.id, ...t.data() }));
                    subjects.push({ id: subjDoc.id, ...subjDoc.data(), topics });
                }

                standards.push({ id: stdDoc.id, ...stdDoc.data(), subjects });
            }

            return res.json({ id: boardDoc.id, ...boardDoc.data(), standards });
        } catch (error) {
            console.error('Error fetching board tree:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * POST /syllabus/boards/:boardId/standards/:standardId/subjects/:subjectId/topics
     * Admin only — add a new topic.
     */
    async addTopic(req: AuthRequest, res: Response) {
        try {
            const userRole = req.user?.role;
            if (userRole !== 'admin') {
                return res.status(403).json({ error: 'Unauthorized: Admin only' });
            }

            const { boardId, standardId, subjectId } = req.params;
            const { title, order } = req.body;

            if (!title) {
                return res.status(400).json({ error: 'Missing required field: title' });
            }

            const db = firebaseAdmin.firestore();
            const topicsRef = db.collection('boards').doc(boardId)
                .collection('standards').doc(standardId)
                .collection('subjects').doc(subjectId)
                .collection('topics');

            const newTopic = {
                title,
                order: order || 0,
                createdAt: new Date().toISOString(),
            };

            const docRef = await topicsRef.add(newTopic);
            return res.status(201).json({ id: docRef.id, ...newTopic });
        } catch (error) {
            console.error('Error adding topic:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }
}