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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const aiHomework_1 = require("../services/aiHomework");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const aiService = new aiHomework_1.AiHomeworkService();
function testQuizGen() {
    return __awaiter(this, void 0, void 0, function* () {
        console.log('--- Starting AI Quiz Generation Test ---');
        // Test Subjects
        const subjects = ['Physics', 'Saudi History'];
        for (const subject of subjects) {
            console.log(`\nGenerating Quiz for: ${subject}...`);
            try {
                const start = Date.now();
                const quiz = yield aiService.generateQuiz(subject, 'medium');
                const duration = (Date.now() - start) / 1000;
                console.log(`✅ Generated in ${duration}s`);
                console.log('Quiz Structure Valid:', Array.isArray(quiz) && quiz.length === 3);
                console.log('First Question:', quiz[0].text);
                console.log('Options:', quiz[0].options);
            }
            catch (error) {
                console.error(`❌ Failed to generate quiz for ${subject}:`, error.message);
            }
        }
        console.log('\n--- Test Complete ---');
    });
}
testQuizGen();
