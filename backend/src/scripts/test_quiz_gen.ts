
import { AiHomeworkService } from '../services/aiHomework';
import dotenv from 'dotenv';
dotenv.config();

const aiService = new AiHomeworkService();

async function testQuizGen() {
    console.log('--- Starting AI Quiz Generation Test ---');

    // Test Subjects
    const subjects = ['Physics', 'Saudi History'];

    for (const subject of subjects) {
        console.log(`\nGenerating Quiz for: ${subject}...`);
        try {
            const start = Date.now();
            const quiz = await aiService.generateQuiz(subject, 'medium');
            const duration = (Date.now() - start) / 1000;

            console.log(`✅ Generated in ${duration}s`);
            console.log('Quiz Structure Valid:', Array.isArray(quiz) && quiz.length === 3);
            console.log('First Question:', quiz[0].text);
            console.log('Options:', quiz[0].options);

        } catch (error: any) {
            console.error(`❌ Failed to generate quiz for ${subject}:`, error.message);
        }
    }

    console.log('\n--- Test Complete ---');
}

testQuizGen();
