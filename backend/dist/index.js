"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const classRoutes_1 = __importDefault(require("./routes/classRoutes"));
const courseRoutes_1 = __importDefault(require("./routes/courseRoutes"));
const aiRoutes_1 = __importDefault(require("./routes/aiRoutes"));
const logger_1 = require("./middleware/logger");
const errorHandler_1 = require("./middleware/errorHandler");
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';
// Security Middleware
app.use((0, helmet_1.default)());
// CORS Configuration
const corsOptions = {
    origin: isProduction
        ? ['https://talimi.app', 'https://www.talimi.app'] // Replace with your domains
        : '*',
    credentials: true,
};
app.use((0, cors_1.default)(corsOptions));
// Rate Limiting
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);
// Body Parser
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Logging
app.use(logger_1.logger);
// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
app.get('/', (req, res) => {
    res.json({
        message: 'Talimi API is running',
        version: '1.0.0',
        docs: '/api/docs'
    });
});
// API Routes (v1)
app.use('/api/v1/classes', classRoutes_1.default);
app.use('/api/v1/courses', courseRoutes_1.default);
app.use('/api/v1/ai', aiRoutes_1.default);
// Legacy routes (for backward compatibility - can be removed later)
app.use('/classes', classRoutes_1.default);
app.use('/courses', courseRoutes_1.default);
// 404 Handler
app.use(errorHandler_1.notFoundHandler);
// Error Handler (must be last)
app.use(errorHandler_1.errorHandler);
app.listen(port, () => {
    console.log(`🚀 Server running at http://localhost:${port}`);
    console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🏥 Health check: http://localhost:${port}/health`);
});
