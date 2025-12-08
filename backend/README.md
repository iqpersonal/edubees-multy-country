# Backend API

Node.js + Express + TypeScript backend for Talimi platform.

## Features
- RESTful API with versioning (v1)
- Firebase Authentication integration
- Rate limiting and security headers (Helmet)
- Comprehensive error handling
- Request logging with Morgan
- AI-powered homework assistance (Vertex AI)
- Agora RTC integration for live classes

## Getting Started

### Prerequisites
- Node.js 20+
- npm or yarn
- Firebase service account key

### Installation
```bash
npm install
```

### Configuration
1. Copy `.env.example` to `.env`
2. Fill in all required values
3. Place `serviceAccountKey.json` in this directory

### Development
```bash
npm run dev
```
Server runs on http://localhost:3000

### Production Build
```bash
npm run build
npm start
```

## API Endpoints

### Health Check
- `GET /health` - Server health status

### Authentication
All protected endpoints require Bearer token in Authorization header.

### API v1 Routes
- `GET /api/v1/classes/:bookingId/join` - Join a class
- `POST /api/v1/classes/recording` - Recording callback
- `GET /api/v1/courses` - List courses
- `POST /api/v1/courses` - Create course
- `GET /api/v1/ai/generate-quiz` - Generate AI quiz
- `POST /api/v1/ai/analyze-pdf` - Analyze PDF content

## Security
- Helmet.js for security headers
- Rate limiting (100 requests per 15 minutes)
- CORS configured for production domains
- JWT token validation
- Input sanitization recommended

## Environment Variables
See `.env.example` for all required variables.

## Testing
```bash
npm test
```

## Deployment
1. Set NODE_ENV=production
2. Ensure all environment variables are set
3. Build: `npm run build`
4. Start: `npm start`

## Troubleshooting
- Check Firebase credentials are correct
- Ensure JWT secrets are set in production
- Verify Agora credentials for live classes
