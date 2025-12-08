import express from 'express';
import { AiHomeworkService } from '../services/aiHomework';

const router = express.Router();
const aiService = new AiHomeworkService();

router.get('/generate-quiz', async (req, res, next) => {
    try {
        const { subject, difficulty } = req.query;
        if (!subject) {
            res.status(400).json({ error: 'Subject is required' });
            return;
        }

        const quiz = await aiService.generateQuiz(subject as string, difficulty as string);
        res.json(quiz);
    } catch (error: any) {
        next(error); // Pass to error handler
    }
});

router.post('/analyze-pdf', async (req, res, next) => {
    try {
        const { fileUrl, type } = req.body;
        if (!fileUrl || !type) {
            res.status(400).json({ error: 'fileUrl and type are required' });
            return;
        }

        const result = await aiService.generateFromPDF(fileUrl, type);
        res.json(result);
    } catch (error: any) {
        next(error); // Pass to error handler
    }
});

export default router;
