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
const express_1 = __importDefault(require("express"));
const aiHomework_1 = require("../services/aiHomework");
const router = express_1.default.Router();
const aiService = new aiHomework_1.AiHomeworkService();
router.get('/generate-quiz', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { subject, difficulty } = req.query;
        if (!subject) {
            res.status(400).json({ error: 'Subject is required' });
            return;
        }
        const quiz = yield aiService.generateQuiz(subject, difficulty);
        res.json(quiz);
    }
    catch (error) {
        console.error('Quiz generation error:', error);
        res.status(500).json({ error: error.message });
    }
}));
router.post('/analyze-pdf', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { fileUrl, type } = req.body;
        if (!fileUrl || !type) {
            res.status(400).json({ error: 'fileUrl and type are required' });
            return;
        }
        const result = yield aiService.generateFromPDF(fileUrl, type);
        res.json(result);
    }
    catch (error) {
        console.error('PDF analysis error:', error);
        res.status(500).json({ error: error.message });
    }
}));
exports.default = router;
