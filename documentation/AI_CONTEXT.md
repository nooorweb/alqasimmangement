# AI Context

This file is optimized for AI agents working on this repository.

## Project Summary
Academy Management System is a React/Vite + Express/MySQL app. It manages:
- admins/auth
- courses
- applicants
- enrollments
- fees
- certificates
- public verification

Frontend lives in `frontend/src`. Backend lives in `backend`.

## Read These Files First
1. `frontend/src/App.jsx` - route map and providers.
2. `frontend/src/lib/api.js` - all frontend API wrappers and Axios interceptors.
3. `frontend/src/contexts/AuthContext.jsx` - auth state/localStorage behavior.
4. `frontend/src/contexts/ThemeContext.jsx` - theme/academy config behavior.
5. `frontend/src/components/Layout.jsx` - authenticated app shell.
6. `backend/server.js` - route mounting and production static serving.
7. `backend/config/initDatabase.js` - database schema.
8. `backend/routes/enrollments.js` - applicant enrollment and status logic.
9. `backend/routes/certificates.js` - certificate generation/download logic.

## Important Patterns
- Frontend API calls should use `frontend/src/lib/api.js`.
- Auth token is stored as `localStorage.token`.
- User object is stored as `localStorage.user`.
- Components usually use local `useState` and `useEffect`; there is no global data cache.
- Toast notifications use `react-hot-toast`.
- Shared CSS classes are defined in `frontend/src/index.css`.
- Academy branding is centralized in `frontend/src/config/academy.json`.
- Tailwind brand color is custom `primary`; current sidebar uses `primary-900`.

## API Base Behavior
`normalizeApiBaseUrl()` in `frontend/src/lib/api.js` appends `/api` if missing.

Examples that work:
```env
VITE_API_URL=http://localhost:5000
VITE_API_URL=http://localhost:5000/api
```

## Authentication Reality
- Frontend protects dashboard routes.
- Axios sends bearer token when present.
- Backend only enforces JWT on `/api/auth/verify`.
- CRUD route auth middleware is commented out in several route files.

## Data Model Shortcut
The `enrollments` table is the central table:
- pending applicants are `enrollments.status = 'pending'`
- enrolled students are `status = 'enrolled'`
- certificate-eligible students are `status = 'completed'`
- student identity is often grouped by `email` or `cnic_no`

## Major Workflows
- Create applicant: `ApplicantForm -> studentsAPI.create -> POST /api/students`.
- Enroll applicant: `EnrollmentForm/EnrollmentAdminForm -> PUT /api/enrollments/:id/enroll`.
- Add payment: `Fees/StudentDetails -> POST /api/fees`.
- Generate certificate: `Certificates -> POST /api/certificates/generate`.
- Download certificate: open `/api/certificates/download/:fileName`.

## Known Issues / Risks
- `backend/routes/enrollments.js` has `module.exports = router` before two route definitions. This still works because the same router object is mutated, but it is confusing.
- `GET /api/enrollments/stats/overview` is declared after `GET /api/enrollments/:id`, so it may be shadowed.
- `GET /api/students/stats/overview` is declared after `GET /api/students/:cnic`, so it may be shadowed.
- Enrollment status code references `certificate_issued`, but the initialized enum does not include it.
- `students.js` route `GET /:email/enrollments` contains a trailing comma in the SQL select list.
- Some certificate routes are legacy and reference fields not in the current `certificates` schema.
- Certificate generation has unreachable old email-sending code after an early `return`.
- Email API is temporarily disabled in `frontend/src/lib/api.js`, `frontend/src/components/EmailTest.jsx`, `backend/routes/emailTest.js`, and `backend/routes/certificates.js`.
- `courses` schema requires `category` and `schedule_type`, but `POST /courses` does not insert those fields. This may fail on a fresh schema unless MySQL defaults or schema drift exist.
- There are two auth context files: active one is `frontend/src/contexts/AuthContext.jsx`; `frontend/contexts/AuthContext.js` appears stale/outside `src`.
- Backend logs database pool stats every 30 seconds.
- Some source files contain mojibake in console strings/comments from encoding issues.

## Current Theme
- Purple brand:
  - `primary-50 #f5f3ff`
  - `primary-100 #ede9fe`
  - `primary-500 #7c3aed`
  - `primary-600 #6d28d9`
  - `primary-800 #2d1f4e`
  - `primary-900 #16131f`
- Academy config theme color: `#6d28d9`.

## Safe Editing Guidelines
- Keep API wrappers in sync with backend route paths.
- If changing enrollment statuses, update both DB enum and UI status mapping.
- If enabling email, remove/replace `TEMP DISABLED FOR DEVELOPMENT` code paths deliberately.
- If changing certificates, check both preview and backend PDF download.
- If changing routing order, put specific routes like `/stats/overview` before parameter routes like `/:id`.
- Prefer `PageHeader`, `AcademyMark`, and shared CSS classes for UI consistency.

## Test / Verification Commands
```bash
cd frontend
npm run build
```

```bash
node --check backend/routes/certificates.js
node --check backend/routes/emailTest.js
```

## Documentation Map
- `PROJECT_OVERVIEW.md`: product and stack summary.
- `ARCHITECTURE.md`: layers and data flow.
- `FOLDER_STRUCTURE.md`: directory map.
- `API_DOCUMENTATION.md`: endpoint reference.
- `COMPONENTS.md`: frontend component roles.
- `DATABASE_SCHEMA.md`: MySQL schema.
- `WORKFLOWS.md`: key user/system flows.
- `SETUP_GUIDE.md`: local run/build/deploy notes.
- `AI_CONTEXT.md`: high-signal AI agent briefing.
