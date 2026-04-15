import { VertexAI } from '@google-cloud/vertexai';
const pdf = require('pdf-parse');

// Allowed Firebase Storage URL patterns for SSRF prevention
const ALLOWED_URL_PATTERNS = [
    /^https:\/\/firebasestorage\.googleapis\.com\//,
    /^https:\/\/storage\.googleapis\.com\//,
    /^gs:\/\//,
];

function isAllowedUrl(url: string): boolean {
    return ALLOWED_URL_PATTERNS.some(pattern => pattern.test(url));
}

// Sanitize user input before injecting into AI prompts
function sanitizePromptInput(input: string, maxLength: number = 200): string {
    return input
        .replace(/[<>{}[\]\\]/g, '')
        .replace(/\n/g, ' ')
        .trim()
        .substring(0, maxLength);
}

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const VALID_PDF_TYPES = ['quiz', 'plan', 'summary'];

export class AiHomeworkService {
    private vertexAi: VertexAI;

    constructor() {
        const project = process.env.GCP_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
        if (!project) {
            throw new Error('GCP_PROJECT or GOOGLE_CLOUD_PROJECT environment variable is required');
        }
        this.vertexAi = new VertexAI({
            project,
            location: 'us-central1'
        });
    }


    async solveProblem(imageUrl: string, subject: string): Promise<any> {
        if (!isAllowedUrl(imageUrl)) {
            throw new Error('Invalid file URL: only Firebase Storage URLs are allowed');
        }

        const sanitizedSubject = sanitizePromptInput(subject);

        // 1. OCR & Analysis (Multimodal model like Gemini Pro Vision)
        const model = this.vertexAi.getGenerativeModel({ model: 'gemini-pro-vision' });

        const prompt = `
      You are an expert tutor for the Indian school curriculum (CBSE/ICSE).
      Subject: ${sanitizedSubject}
      Analyze this image.
      1. Identify the problem.
      2. Solve it step-by-step.
      3. Identify the curriculum chapter this belongs to.
      4. Provide a confidence score.
    `;

        const imagePart = {
            fileData: {
                fileUri: imageUrl,
                mimeType: 'image/jpeg',
            },
        };

        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }, imagePart as any] }],
        });

        const response = result.response;
        const text = response.candidates[0].content.parts[0].text;

        // Parse response (Mock parsing)
        return {
            solution: text,
            steps: [
                { step: 1, content: "Identify the variables..." },
                { step: 2, content: "Apply the formula..." }
            ],
            curriculumReference: "Grade 11 Math, Chapter 4",
            confidence: 0.95
        };
    }

    async generateQuiz(subject: string, difficulty: string = 'medium'): Promise<any> {
        const sanitizedSubject = sanitizePromptInput(subject, 100);
        if (!sanitizedSubject) {
            throw new Error('Subject is required');
        }

        const safeDifficulty = VALID_DIFFICULTIES.includes(difficulty) ? difficulty : 'medium';

        const model = this.vertexAi.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `
            Generate a ${safeDifficulty} difficulty quiz for the subject: "${sanitizedSubject}".
            Create exactly 3 multiple choice questions.
            
            Return ONLY a valid JSON array with objects containing:
            - id: number
            - text: string (the question)
            - options: string array (4 options)
            - correctAnswer: number (0-3 index of the correct option)

            Example JSON:
            [
              { "id": 1, "text": "Question?", "options": ["A", "B", "C", "D"], "correctAnswer": 0 }
            ]
        `;

        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.candidates[0].content.parts[0].text;

        try {
            // Clean up code blocks if present
            const cleanText = text?.replace(/```json/g, '').replace(/```/g, '').trim();
            if (!cleanText) throw new Error('Empty response from AI');
            return JSON.parse(cleanText);
        } catch (e) {
            console.error('Failed to parse AI quiz response');
            throw new Error('AI generation failed to produce valid JSON');
        }
    }

    async generateFromPDF(fileUrl: string, type: 'quiz' | 'plan' | 'summary'): Promise<any> {
        // SSRF Prevention: Only allow Firebase Storage URLs
        if (!isAllowedUrl(fileUrl)) {
            throw new Error('Invalid file URL: only Firebase Storage URLs are allowed');
        }

        if (!VALID_PDF_TYPES.includes(type)) {
            throw new Error('Invalid type: must be quiz, plan, or summary');
        }

        // 1. Download PDF
        const response = await fetch(fileUrl);
        if (!response.ok) throw new Error('Failed to download PDF');

        const contentType = response.headers.get('content-type');
        if (contentType && !contentType.includes('application/pdf') && !contentType.includes('application/octet-stream')) {
            throw new Error('Invalid file type: expected PDF');
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Limit PDF size to 10MB
        if (buffer.length > 10 * 1024 * 1024) {
            throw new Error('PDF too large: maximum size is 10MB');
        }

        // 2. Extract Text
        const data = await pdf(buffer);
        const text = data.text.slice(0, 30000); // Limit context window if needed

        // 3. Generate Content
        const model = this.vertexAi.getGenerativeModel({ model: 'gemini-pro' });
        let prompt = '';

        if (type === 'quiz') {
            prompt = `
                Based on the following text, generate a 5-question multiple choice quiz.
                Return ONLY valid JSON array: [{ "id": 1, "text": "...", "options": ["..."], "correctAnswer": 0 }]
                
                TEXT:
                ${text}
            `;
        } else if (type === 'plan') {
            prompt = `
                Create a structured lesson plan based on the following text. Include Objectives, Materials, and Procedure.
                Return Markdown format.
                
                TEXT:
                ${text}
            `;
        } else {
            prompt = `
                Summarize the following text into key points and a brief overview.
                Return Markdown format.
                
                TEXT:
                ${text}
            `;
        }

        const result = await model.generateContent(prompt);
        const responseText = result.response.candidates[0].content.parts[0].text;

        if (type === 'quiz') {
            try {
                const cleanText = (responseText || '').replace(/```json/g, '').replace(/```/g, '').trim();
                return JSON.parse(cleanText);
            } catch (e) {
                return []; // Fallback
            }
        }

        return { content: responseText };
    }
}
