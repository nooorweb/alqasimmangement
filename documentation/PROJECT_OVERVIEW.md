# Project Overview

## Purpose
Academy Management System is a full-stack web application for managing an academy's courses, applicants, enrollments, fees, certificates, and admin access.

## Core Features
- Admin signup, login, token verification, and protected routes.
- Course CRUD with search, pagination, and publish metadata.
- Applicant management using the `enrollments` table with `pending` status.
- Enrollment approval with batch, admission, emergency contact, and initial fee capture.
- Fee tracking with total fee, discounts, remaining fee, and payment history.
- Student profile views grouped by CNIC.
- Certificate generation, preview, PDF download, and QR verification.
- Theme and academy branding configuration through centralized JSON.

## Tech Stack
### Frontend
- React 18 with Vite.
- React Router DOM for client routing.
- Axios API client with auth interceptors.
- Tailwind CSS for styling.
- Lucide React icons.
- Framer Motion on auth screens.
- React Hot Toast for notifications.

### Backend
- Node.js and Express.
- MySQL via `mysql2` connection pool.
- JWT auth with `jsonwebtoken`.
- Password hashing with `bcryptjs`.
- PDF generation with `pdfkit`.
- QR generation with `qrcode`.
- Email infrastructure exists with Nodemailer, but email sending is temporarily disabled.

### Database
- MySQL database, default name `global` in code or `academy_management` in `backend/env.example`.
- Main tables: `admins`, `courses`, `enrollments`, `fees`, `results`, `certificates`.

## High-Level Architecture
```text
React/Vite frontend
  -> src/lib/api.js Axios client
  -> Express API under /api/*
  -> MySQL database
```

In production, the backend can serve the Vite build from `frontend/dist` when it exists. In development, the frontend runs on port `3000` and proxies `/api` to the backend on port `5000`.

## Key Entry Points
- Frontend app: `frontend/src/App.jsx`
- API client: `frontend/src/lib/api.js`
- Auth state: `frontend/src/contexts/AuthContext.jsx`
- Theme state: `frontend/src/contexts/ThemeContext.jsx`
- Backend server: `backend/server.js`
- Database init: `backend/config/initDatabase.js`
- DB pool: `backend/config/database.js`
