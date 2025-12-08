# Talimi Platform

Arabic-first online tuition platform with live video classes, AI-powered homework assistance, and comprehensive course management.

## Project Structure
- `backend/`: Node.js + Express + TypeScript API
- `mobile/`: Flutter App (iOS & Android)
- `web/`: Next.js Web App with i18n support
- `functions/`: Firebase Cloud Functions
- `data/`: Seed data for Firestore
- `docs/`: API Specs and Backlog

## Prerequisites
- Node.js 20+ (for backend and web)
- Flutter 3.2+ (for mobile)
- Firebase CLI (`npm install -g firebase-tools`)
- Firebase project with Firestore and Authentication enabled

## Getting Started

### 1. Firebase Setup
1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Firebase Authentication (Phone Auth)
3. Enable Cloud Firestore
4. Enable Cloud Storage
5. Download `serviceAccountKey.json` from Project Settings > Service Accounts
6. Place it in `backend/` and `functions/` directories
7. For mobile, run: `flutterfire configure` in the mobile directory

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
4. Edit `.env` and add your configuration:
   - Generate secure JWT secrets (min 32 characters)
   - Add your Agora App ID and Certificate
   - Add your GCP Project ID
5. Start the development server:
   ```bash
   npm run dev
   ```
   The server will start at `http://localhost:3000`.
   API is available at `http://localhost:3000/api/v1/`

### 3. Web Setup
1. Navigate to the web directory:
   ```bash
   cd web
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env.local` with Firebase config
4. Start the development server:
   ```bash
   npm run dev
   ```
   The web app will start at `http://localhost:3001`.

### 4. Mobile Setup
1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```
2. Install dependencies:
   ```bash
   flutter pub get
   ```
3. Configure Firebase (if not done):
   ```bash
   flutterfire configure
   ```
4. Run the app:
   ```bash
   flutter run
   ```
   Or select a device in VS Code and press F5.

## Environment Variables

### Backend (.env)
```bash
PORT=3000
NODE_ENV=development

# JWT Configuration (REQUIRED in production)
JWT_SECRET=your_jwt_secret_min_32_chars
REFRESH_SECRET=your_refresh_secret_min_32_chars

# Agora RTC Configuration
AGORA_APP_ID=your_agora_app_id
AGORA_APP_CERTIFICATE=your_agora_certificate

# Google Cloud Platform
GCP_PROJECT=your_gcp_project_id
```

### Web (.env.local)
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

## Security Notes
- Never commit `.env` files or `serviceAccountKey.json`
- Use strong JWT secrets in production (32+ characters)
- Configure CORS for production domains in `backend/src/index.ts`
- Review and adjust rate limits based on your needs

## API Documentation
- Health Check: `GET /health`
- API v1: `GET /api/v1/`
- OpenAPI spec: See `docs/openapi.json`

## Testing
```bash
# Backend tests
cd backend && npm test

# Mobile tests
cd mobile && flutter test
```

## Deployment
See individual README files in each directory for deployment instructions.

## License
Proprietary
