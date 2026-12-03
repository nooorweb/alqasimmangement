# Workflows

## Local App Startup
1. Run backend on port `5000`.
2. Backend loads `.env`, connects to MySQL, and initializes tables.
3. Run frontend on port `3000`.
4. Vite proxies `/api` to `http://localhost:5000`.

`start-dev.js` starts backend first, then frontend after a short delay.

## Admin Login
1. User opens `/login`.
2. `Login.jsx` submits credentials to `AuthContext.login`.
3. `authAPI.login` posts to `/api/auth/login`.
4. Backend checks `admins.username` and bcrypt password.
5. Backend returns JWT and user data.
6. Frontend stores `token` and `user` in `localStorage`.
7. User is redirected to `/dashboard`.

## Auth Persistence
1. `AuthProvider` mounts.
2. Reads `token` and `user` from `localStorage`.
3. Calls `/api/auth/verify`.
4. If valid, keeps user in state.
5. If invalid, clears local storage and unauthenticates.

## Admin Signup
1. User opens `/signup`.
2. `Signup.jsx` validates matching passwords.
3. Posts username/email/password to `/api/auth/signup`.
4. Backend hashes password and inserts an `admins` row.
5. Backend returns JWT and user.
6. Frontend stores auth state and redirects to dashboard.

## Dashboard Stats
1. `Dashboard.jsx` calls:
   - `studentsAPI.getAll({ status: 'pending', limit: 1 })`
   - `enrollmentsAPI.getAll({ status: 'enrolled', limit: 1 })`
2. It reads `pagination.total_items` from each response.
3. Shows totals in stat cards.

## Applicant Creation
1. User opens applicant modal from `Students.jsx`.
2. `ApplicantForm.jsx` loads courses.
3. On submit, it posts to `/api/students`.
4. Backend generates `enrollment_number`.
5. Row is inserted into `enrollments` with `status: pending`.
6. UI refreshes pending applicants.

## Applicant Enrollment Approval
1. User selects pending applicant.
2. `EnrollmentForm.jsx` or `EnrollmentAdminForm.jsx` gathers:
   - batch name
   - admission date
   - emergency contact
   - initial fee
   - total fee
   - discount
   - payment method
3. Frontend calls `PUT /api/enrollments/:id/enroll`.
4. Backend opens a transaction.
5. Backend updates enrollment status/details.
6. Backend inserts first fee row.
7. Backend commits and returns payment status and remaining fee.

## Additional Fee Payment
1. `Fees.jsx` or `StudentDetails.jsx` selects a student/enrollment.
2. User enters payment amount and method.
3. Frontend calls `POST /api/fees`.
4. Backend finds the first fee row to reuse total fee and discount.
5. Backend sums previous payments and calculates remaining fee.
6. Backend inserts another fee row and returns updated status.

## Enrollment Status Toggle
1. User triggers status action in enrollments/students UI.
2. Frontend calls `PUT /api/enrollments/:id/toggle-status`.
3. Backend cycles:
   - `enrolled` to `completed`
   - `completed` to `certificate_issued`
   - `certificate_issued` to `enrolled`
4. Warning: `certificate_issued` is not included in the initialized database enum.

## Certificate Generation
1. Enrollment must be `completed`.
2. `Certificates.jsx` lists eligible enrollments from `GET /api/certificates`.
3. User clicks Generate.
4. Frontend calls `POST /api/certificates/generate` with `enrollment_id`.
5. Backend verifies enrollment, checks no certificate exists, generates `CERT-*`, and inserts row.
6. Backend returns preview data and `download_url`.
7. Email sending is skipped with `TEMP DISABLED FOR DEVELOPMENT`.

## Certificate Download
1. Browser opens `/api/certificates/download/:fileName`.
2. Backend finds certificate data by certificate number.
3. Backend draws certificate fields on `backend/certificate template/certificate.jpeg`.
4. Backend generates QR code pointing to a verification URL.
5. Backend streams PDF response.
6. Backend updates certificate status to `downloaded`.

## Certificate Verification
Two verification paths exist:
- `GET /api/verify/:enrollmentNumber`: verifies student/enrollment status.
- `GET /api/certificates/register/:enrollment_number`: verifies generated certificate details.

## Theme and Branding
1. Academy config is read from `frontend/src/config/academy.json`.
2. `ThemeProvider` applies mode and theme CSS variable.
3. `AcademyMark` displays logo/name from config.
4. Sidebar uses the Tailwind `primary-900` color.
