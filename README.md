# Talimi Platform

## Project Structure
- `backend/`: Node.js + Express + TypeScript API
- `mobile/`: Flutter App
- `web/`: Next.js Web App (Planned)
- `data/`: Seed data for Firestore
- `docs/`: API Specs and Backlog

## Getting Started

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   The server will start at `http://localhost:3000`.

### Mobile Setup
1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```
2. Install dependencies:
   ```bash
   flutter pub get
   ```
3. Run the app:
   ```bash
   flutter run
   ```

## Environment Variables
Create a `.env` file in `backend/` with:
```
PORT=3000
JWT_SECRET=your_secret
REFRESH_SECRET=your_refresh_secret
AGORA_APP_ID=your_agora_app_id
GCP_PROJECT=your_gcp_project_id
```
