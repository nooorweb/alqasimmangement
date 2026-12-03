# Frontend Components

## Application Shell
### `App.jsx`
- Defines all frontend routes.
- Wraps the app with `AuthProvider`, `ThemeProvider`, `BrowserRouter`, and `Toaster`.
- Protected dashboard routes are wrapped with `ProtectedRoute` and `Layout`.

### `Layout.jsx`
- Main authenticated shell.
- Responsibilities:
  - Sidebar navigation.
  - Desktop collapse/expand.
  - Mobile drawer.
  - Theme toggle.
  - Logout.
- Uses `useAuth`, `useTheme`, `AcademyMark`, and `react-router-dom`.

### `ProtectedRoute.jsx`
- Reads `isAuthenticated` and `loading` from `AuthContext`.
- Shows spinner while auth initializes.
- Redirects unauthenticated users to `/login`.

## Contexts
### `AuthContext.jsx`
- Stores `user` and `loading`.
- Reads/writes `token` and `user` from `localStorage`.
- Exposes `login(credentials)`, `signup(payload)`, `logout()`, and `isAuthenticated`.
- Verifies existing token on mount through `authAPI.verify()`.

### `ThemeContext.jsx`
- Stores `mode` and academy theme state.
- Applies `dark` class to `document.documentElement`.
- Sets CSS variable `--academy-theme-color`.
- Sets document title from academy config.

## Shared UI
### `ui/AcademyMark.jsx`
Props:
- `collapsed?: boolean`
- `iconClassName?: string`
- `textClassName?: string`

Displays academy logo if configured, otherwise a Lucide icon. Reads from `activeAcademy`.

### `ui/PageHeader.jsx`
Props:
- `title`
- `description?`
- `actions?`

Reusable page heading with optional action area.

## Auth Screens
### `Login.jsx`
- Local state: `username`, `password`, `loading`.
- Calls `login(credentials)` from `AuthContext`.
- Redirects authenticated users to `/dashboard`.

### `Signup.jsx`
- Local state: `username`, `email`, `password`, `confirmPassword`, `loading`.
- Validates password confirmation.
- Calls `signup(payload)` from `AuthContext`.

## Dashboard
### `Dashboard.jsx`
- Fetches applicant and enrollment counts.
- Uses `studentsAPI.getAll({ status: 'pending', limit: 1 })`.
- Uses `enrollmentsAPI.getAll({ status: 'enrolled', limit: 1 })`.
- Displays `StatCard` summary widgets.

## Students and Enrollment
### `Students.jsx`
- Lists pending applicants.
- Supports search/filter/pagination.
- Opens `ApplicantForm` for create/edit.
- Opens `EnrollmentForm` to enroll applicant.
- Navigates to `StudentDetails`.

### `forms/ApplicantForm.jsx`
Props:
- `showModal`
- `setShowModal`
- `editingApplicant`
- `setEditingApplicant`
- `onSuccess`

Creates or updates applicant records through `studentsAPI`. Fetches courses for course dropdown.

### `forms/EnrollmentForm.jsx`
Props:
- `showModal`
- `setShowModal`
- `selectedApplicant`
- `setSelectedApplicant`
- `onSuccess`

Enrolls a selected applicant and captures initial payment data. Uses `enrollmentsAPI.enroll`.

### `EnrollmentAdminForm.jsx`
- Route-driven page for `/enrollments/:id/admin-enroll`.
- Loads enrollment and course data.
- Submits enrollment approval and initial fee payload.

### `Enrollments.jsx`
- Lists enrollments.
- Supports filters and pagination.
- Can toggle enrollment status.
- Can show `StudentDetails`.

### `StudentDetails.jsx`
Props:
- `cnic?: string`

Can read CNIC from route params or prop. Displays student profile, enrollments, and fee history. Includes fee payment modal.

## Courses
### `Courses.jsx`
- Course list and CRUD UI.
- Uses `coursesAPI`.
- Supports search, pagination, and course forms inside the component.

## Fees
### `Fees.jsx`
- Large feature component for fee management.
- Fetches enrollment/payment summaries.
- Creates additional payments.
- Edits and deletes fee records.

## Certificates
### `Certificates.jsx`
- Lists completed enrollments eligible for certificates.
- Uses `CertificateFilter`.
- Calls `certificatesAPI.generate`.
- Shows `CertificatePreview`.
- Uses `API_BASE_URL` for downloads.

### `GeneratedCertificates.jsx`
- Lists previously generated certificates.
- Supports preview and download.
- Uses `CertificateFilter` and `CertificatePreview`.

### `CertificateFilter.jsx`
Props:
- `fields?: Array<{ name, label, type, placeholder, options? }>`
- `values?: object`
- `onFilterChange(fieldName, value)`
- `onClear()`
- `showCourses?: boolean`

Reusable filter panel. Fetches courses automatically when `showCourses` is true and renders `course_id` specially.

### `certificate-preview.jsx`
Props:
- `data`

Displays a browser preview over the certificate template image.

## Email
### `EmailTest.jsx`
- UI remains, but email sending is disabled for development.
- Submitting only shows a toast; it does not call the backend email API.

## Reusability Notes
- API calls should go through `src/lib/api.js`.
- Page-level headings should use `PageHeader`.
- Academy branding should come from `src/config/academy.json`.
- Use shared classes from `index.css`: `btn-primary`, `btn-secondary`, `input-field`, `card`, `badge`, `table-*`.
