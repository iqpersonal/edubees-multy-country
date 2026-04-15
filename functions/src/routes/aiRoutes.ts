import express from 'express';
import { AiHomeworkService } from '../services/aiHomework';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();
let aiService: AiHomeworkService | null = null;

function getAiService(): AiHomeworkService {
    if (!aiService) {
        aiService = new AiHomeworkService();
    }
    return aiService;
}

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const VALID_PDF_TYPES = ['quiz', 'plan', 'summary'];

router.get('/generate-quiz', authMiddleware, async (req, res) => {
    try {
        const { subject, difficulty } = req.query;
        if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
            res.status(400).json({ error: 'Subject is required' });
            return;
        }

        if (subject.length > 200) {
            res.status(400).json({ error: 'Subject must be 200 characters or less' });
            return;
        }

        const safeDifficulty = (typeof difficulty === 'string' && VALID_DIFFICULTIES.includes(difficulty))
            ? difficulty
            : 'medium';

        const quiz = await getAiService().generateQuiz(subject, safeDifficulty);
        res.json(quiz);
    } catch (error: any) {
        console.error('Quiz generation error:', error);
        res.status(500).json({ error: 'Quiz generation failed' });
    }
});

router.post('/analyze-pdf', authMiddleware, async (req, res) => {
    try {
        const { fileUrl, type } = req.body;

        if (!fileUrl || typeof fileUrl !== 'string') {
            res.status(400).json({ error: 'fileUrl is required' });
            return;
        }

        if (!type || !VALID_PDF_TYPES.includes(type)) {
            res.status(400).json({ error: 'type must be one of: quiz, plan, summary' });
            return;
        }

        const result = await getAiService().generateFromPDF(fileUrl, type);
        res.json(result);
    } catch (error: any) {
        console.error('PDF analysis error:', error);
        // Return specific error for URL validation failures
        if (error.message?.includes('only Firebase Storage URLs')) {
            res.status(400).json({ error: error.message });
            return;
        }
        res.status(500).json({ error: 'PDF analysis failed' });
    }
});

export default router;
