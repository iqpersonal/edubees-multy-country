"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiHomeworkService = void 0;
const vertexai_1 = require("@google-cloud/vertexai");
const pdf = require('pdf-parse');
class AiHomeworkService {
    constructor() {
        this.vertexAi = new vertexai_1.VertexAI({ project: process.env.GCP_PROJECT || 'talimi-dev', location: 'me-central1' }); // Saudi region if available or closest
    }
    solveProblem(imageUrl, subject) {
        return __awaiter(this, void 0, void 0, function* () {
            // 1. OCR & Analysis (Multimodal model like Gemini Pro Vision)
            const model = this.vertexAi.getGenerativeModel({ model: 'gemini-pro-vision' });
            const prompt = `
      You are an expert tutor for the Saudi National Curriculum and IGCSE.
      Analyze this image. 
      1. Identify the problem.
      2. Solve it step-by-step in Arabic (and English if requested).
      3. Identify the curriculum chapter this belongs to (e.g., "Math 3, Chapter 5: Integration").
      4. Provide a confidence score.
    `;
            const imagePart = {
                fileData: {
                    fileUri: imageUrl,
                    mimeType: 'image/jpeg',
                },
            };
            const result = yield model.generateContent({
                contents: [{ role: 'user', parts: [{ text: prompt }, imagePart] }],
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
        });
    }
    generateQuiz(subject_1) {
        return __awaiter(this, arguments, void 0, function* (subject, difficulty = 'medium') {
            const model = this.vertexAi.getGenerativeModel({ model: 'gemini-pro' });
            const prompt = `
            Generate a ${difficulty} difficulty quiz for the subject: "${subject}".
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
            const result = yield model.generateContent(prompt);
            const response = result.response;
            const text = response.candidates[0].content.parts[0].text;
            try {
                // Clean up code blocks if present
                const cleanText = text === null || text === void 0 ? void 0 : text.replace(/```json/g, '').replace(/```/g, '').trim();
                if (!cleanText)
                    throw new Error('Empty response from AI');
                return JSON.parse(cleanText);
            }
            catch (e) {
                console.error('Failed to parse AI response:', text);
                throw new Error('AI generation failed to produce valid JSON');
            }
        });
    }
    generateFromPDF(fileUrl, type) {
        return __awaiter(this, void 0, void 0, function* () {
            // 1. Download PDF
            const response = yield fetch(fileUrl);
            if (!response.ok)
                throw new Error(`Failed to download PDF: ${response.statusText}`);
            const arrayBuffer = yield response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            // 2. Extract Text
            const data = yield pdf(buffer);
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
            }
            else if (type === 'plan') {
                prompt = `
                Create a structured lesson plan based on the following text. Include Objectives, Materials, and Procedure.
                Return Markdown format.
                
                TEXT:
                ${text}
            `;
            }
            else {
                prompt = `
                Summarize the following text into key points and a brief overview.
                Return Markdown format.
                
                TEXT:
                ${text}
            `;
            }
            const result = yield model.generateContent(prompt);
            const responseText = result.response.candidates[0].content.parts[0].text;
            if (type === 'quiz') {
                try {
                    const cleanText = (responseText || '').replace(/```json/g, '').replace(/```/g, '').trim();
                    if (!cleanText)
                        return [];
                    return JSON.parse(cleanText);
                }
                catch (e) {
                    return []; // Fallback
                }
            }
            return { content: responseText || '' };
        });
    }
}
exports.AiHomeworkService = AiHomeworkService;
