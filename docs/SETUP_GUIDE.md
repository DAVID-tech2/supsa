# SUPSA Platform — Setup, Deployment & Operations Guide

## 1. Architecture Overview

The **Seeta University Pharmacy Students Association (SUPSA)** digital platform consists of:

- **Frontend (`client/`)**: React + TypeScript + Vite + Tailwind CSS + Lucide React + Recharts
  - **Public Website**: Moving Announcement Ticker, Navigation Bar, 5-Slide Hero Carousel, Animated Statistics, Vision/Mission/Values, About SUPSA, President's Message, News, Separate Blog, Email Subscription, Footer.
  - **Members Portal (`/portal`)**: Authenticated student and lecturer workspace (Dashboard, Timetables, Academic Library, Secret Ballot Elections, Official Documents, Notifications, Profile).
  - **Executive Management Console (`/admin`)**: Full RBAC-controlled management panel (Member Provisioning + CSV Import, Leadership, UGX Finance Ledger, Timetables, Library, Announcements, Events, Blog, News, Documents, Elections, Website Media & Settings, Pharmify RAG Knowledge Base, Audit Logs, Super Admin Role Control).
  - **Pharmify AI**: Context-aware RAG assistant embedded on both the Public Website and Members Portal.

- **Backend (`server/`)**: Node.js + Express + TypeScript REST API
  - **Dual Persistence Mode**: Automatically uses **Cloud Firestore** when Firebase Admin credentials are present, or falls back seamlessly to a local JSON database (`server/.data/supsa-db.json`) for zero-cost local development.
  - **AI Providers**: Google Gemini API (Google AI Studio) primary + Groq API automatic fallback + local keyword retrieval fallback.
  - **Media Uploads**: ImageKit SDK on backend (`POST /api/uploads/upload`), with clean local Data URL / URL fallback during local development.

---

## 2. Environment Variables

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
SESSION_SECRET=<generate-64-char-random-secret>

# Firebase Admin SDK (Option 1: JSON string, Option 2: individual fields)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# ImageKit (server-only private key)
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=

# Pharmify AI (server-only keys)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
GEMINI_EMBED_MODEL=text-embedding-004
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_IMAGEKIT_PUBLIC_KEY=
VITE_IMAGEKIT_URL_ENDPOINT=
```

---

## 3. Running Locally

1. Install dependencies (if not already installed):
   ```powershell
   npm.cmd install
   npm.cmd --prefix server install
   npm.cmd --prefix client install
   ```

2. Seed initial institutional data (optional — backend also auto-seeds on startup):
   ```powershell
   npm.cmd run seed
   ```

3. Start both Backend API (`:5000`) and Frontend Vite Dev Server (`:5173`):
   ```powershell
   npm.cmd run dev
   ```

4. Run TypeScript builds and integration tests:
   ```powershell
   npm.cmd run build
   npm.cmd test
   ```

---

## 4. Bootstrap Super Admin & First-Login Provisioning Flow

- **Bootstrap Super Admin ID**: `SUPSA-ADMIN-0001`
- **Temporary First-Login Password**: `SUPSA-ADMIN-0001` (same as identifier)
- **Mandatory First-Login Security Flow**:
  1. Go to `/login`.
  2. Enter `SUPSA-ADMIN-0001` for both identifier and password.
  3. Confirm your verified account preview and set a new personal password (minimum 8 characters, different from `SUPSA-ADMIN-0001`).
  4. You are automatically logged into `/admin` with full `super_admin` privileges.
- All new students (single or CSV bulk import) and lecturers follow the exact same first-login activation workflow using their registration number or staff ID as their initial temporary password.

---

## 5. Free-Tier Deployment Guide

### A. Firebase (Spark Free Plan — Auth + Firestore + Hosting)
1. Create a Firebase project in Firebase Console and enable:
   - **Authentication** (Email/Password + Custom Tokens via Admin SDK)
   - **Cloud Firestore** (Standard edition)
2. Update `.firebaserc` with your Firebase Project ID.
3. Deploy Firestore rules & indexes:
   ```powershell
   firebase deploy --only firestore:rules,firestore:indexes
   ```
4. Build and deploy Frontend Hosting:
   ```powershell
   npm.cmd --prefix client run build
   firebase deploy --only hosting
   ```
   *(Set `VITE_API_BASE_URL` in `client/.env.production` to your Render API URL before building.)*

### B. Render (Free Web Service — Backend API)
- **Root Directory**: `server`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: Copy all keys from `server/.env` including `CORS_ORIGIN` pointing to your Firebase Hosting URL (e.g., `https://<project-id>.web.app`).
- **UptimeRobot**: Add an HTTP monitor hitting `https://<your-render-service>.onrender.com/api/health` every 5 minutes to prevent cold sleep.

