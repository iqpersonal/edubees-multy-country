import express from 'express';
import { AiHomeworkService } from '../services/aiHomework';

const router = express.Router();
const aiService = new AiHomeworkService();

router.get('/generate-quiz', async (req, res) => {
    try {
        const { subject, difficulty } = req.query;
        if (!subject) {
            res.status(400).json({ error: 'Subject is required' });
            return;
        }

        const quiz = await aiService.generateQuiz(subject as string, difficulty as string);
        res.json(quiz);
    } catch (error: any) {
        console.error('Quiz generation error:', error);
        res.status(500).json({ error: error.message });
    }
});

router.post('/analyze-pdf', async (req, res) => {
    try {
        const { fileUrl, type } = req.body;
        if (!fileUrl || !type) {
            res.status(400).json({ error: 'fileUrl and type are required' });
            return;
        }

        const result = await aiService.generateFromPDF(fileUrl, type);
        res.json(result);
    } catch (error: any) {
        console.error('PDF analysis error:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
