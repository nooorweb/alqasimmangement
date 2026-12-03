# Academy Management System — Frontend Analysis & API Inventory

> **Analysis Scope**: Complete structural, workflow, and API inventory for the React 18 / Vite single-page application (`frontend/`).  
> **Target Frontend**: `management-system/frontend`  
> **Invariant**: Original `frontend/` directory is strictly read-only reference.

---

## 1. Architecture & Technology Stack

### 1.1 Core Libraries & Versions
| Package | Version | Purpose |
| :--- | :--- | :--- |
| **`react`** | `^18.2.0` | UI component library (hooks, context, portals) |
| **`react-dom`** | `^18.2.0` | DOM rendering & virtual DOM reconciliation |
| **`vite`** | `^7.2.2` | Fast ESM build tool and development server |
| **`react-router-dom`** | `^6.20.1` | Client-side routing, navigation, URL parameter binding |
| **`axios`** | `^1.6.2` | HTTP client with request/response interceptors |
| **`lucide-react`** | `^0.294.0` | Iconography across navigation, actions, cards, and tables |
| **`react-hot-toast`** | `^2.4.1` | Toast notification alerts (positioned `top-right`) |
| **`recharts`** | `^3.8.1` | Data visualization charts (Bar, Area, Pie) in Dashboard |
| **`framer-motion`** | `^12.23.25` | Fluid motion transitions on Login & Signup views |
| **`tailwindcss`** | `^3.3.6` | Utility-first styling with custom theme palette & dark mode |
| **`postcss` / `autoprefixer`**| `^8.4.32` / `^10.4.21` | CSS compilation and vendor prefixing |
| **`react-hook-form`** | `^7.48.2` | Form management and validation utilities |
| **`js-cookie`** | `^3.0.5` | Cookie manipulation helper |

### 1.2 Development & Build Configuration
- **Development Server (`vite.config.js`)**:
  - Port: `3000`
  - Host: `0.0.0.0`
  - Reverse Proxy: `/api` requests proxied to `http://localhost:5000` (`changeOrigin: true`)
- **Production Build**:
  - Output Directory: `dist`
  - Assets Directory: `assets`
- **Environment Configuration**:
  - `VITE_API_URL`: Backend API base URL. Fallback: `http://localhost:5000/api`. Normalized automatically in `src/lib/api.js` to strip trailing slashes and ensure `/api` suffix.
  - `VITE_BYPASS_HOME_AUTH`: If set to `'true'`, skips redirecting on 401 response in development.

---

## 2. Authentication & Authorization Workflow

### 2.1 State & Lifecycle Management (`src/contexts/AuthContext.jsx`)
1. **Token & User Persistence**:
   - `localStorage.getItem('token')`: Holds the JWT bearer string.
   - `localStorage.getItem('user')`: Holds the JSON serialized admin user object (`{ id, username, email, role }`).
2. **Mount Verification**:
   - On application initialisation (`useEffect` in `AuthProvider`), if both `token` and `user` are present in `localStorage`, the client dispatches a verification call:
     - `GET /api/auth/verify`
   - If verification succeeds, `loading` resolves to `false` and `isAuthenticated` becomes `true`.
   - If verification fails (e.g. expired or invalid token), `token` and `user` are purged from `localStorage`, state resets to `null`, and `loading` completes.
3. **Login Workflow (`login(credentials)`)**:
   - Invokes `POST /api/auth/login` with `{ username, password }`.
   - On `200 OK`:
     - Sets `token` in `localStorage`.
     - Serializes `user` in `localStorage`.
     - Updates `user` React state.
     - Returns `{ success: true }`.
   - On failure:
     - Returns `{ success: false, message: error.response?.data?.message || 'Login failed' }`.
4. **Signup Workflow (`signup(payload)`)**:
   - Invokes `POST /api/auth/signup` with `{ username, email, password }`.
   - Note: In the source Express backend, admin self-registration was disabled (returning 403 Forbidden).
5. **Logout Workflow (`logout()`)**:
   - Clears `token` and `user` from `localStorage`.
   - Resets state to `null`.
   - Redirects to `/login`.

### 2.2 Axios Interceptors (`src/lib/api.js`)
- **Request Interceptor**:
  - Inspects `localStorage.getItem('token')`.
  - Injects header: `Authorization: Bearer <token>`.
- **Response Interceptor**:
  - Checks for HTTP status `401 Unauthorized`.
  - Clears `token` and `user` from `localStorage`.
  - If `VITE_BYPASS_HOME_AUTH !== 'true'`, forces browser location: `window.location.href = '/login'`.

### 2.3 Route Guarding (`src/components/ProtectedRoute.jsx`)
- Evaluates `loading` and `isAuthenticated`:
  - If `loading`: Renders a full-height centered spinner.
  - If `!isAuthenticated`: Emits `<Navigate to="/login" replace />`.
  - If authenticated: Renders children within `<Layout>`.

---

## 3. Client Routes & Layout Structure

### 3.1 Application Routes (`src/App.jsx`)
| Path | Component | Protection | Description |
| :--- | :--- | :--- | :--- |
| `/login` | `Login` | Public | Admin login card with Framer Motion entry |
| `/` | `Home` (inline) | Public | Redirects to `/dashboard` if authenticated, else `/login` |
| `/dashboard` | `Dashboard` | Protected | Multi-metric KPI cards, Recharts visualizations & recent admissions |
| `/students` | `Students` | Protected | Pending applicants management, filtering, edit/enroll modals |
| `/students/:cnic` | `StudentDetails`| Protected | Comprehensive student profile, all enrollments & fee installment history |
| `/courses` | `Courses` | Protected | Course catalog table, pagination, add/edit course modal |
| `/enrollments` | `Enrollments` | Protected | Active enrollments table, status cycling, view details modal |
| `/enrollments/:id/admin-enroll` | `EnrollmentAdminForm`| Protected | Dedicated admin admission form with fee & batch setup |
| `/fees` | `Fees` | Protected | Student fee summaries, expandable installment history, payment modals |
| `/certificates` | `Certificates` | Protected | Completed student enrollments eligible for certificate issuance |
| `/certificates/generated` | `GeneratedCertificates` | Protected | Table of issued certificates with instant preview & PDF download links |
| `/email-test` | `EmailTest` | Protected | UI stub for certificate email delivery testing (disabled in dev) |
| `*` | `Navigate` | Public | Catch-all redirecting to `/` |

### 3.2 Shell & Navigation Structure (`src/components/Layout.jsx`)
- **Sidebar**:
  - Collapsible desktop sidebar (20rem / 5rem width toggle) with local animation.
  - Off-canvas drawer for mobile breakpoints (< 768px).
  - Navigation grouped into distinct functional sections:
    - **Academy**: Dashboard, Students, Courses, Enrollments
    - **Finance**: Fees
    - **Reports**: Certificates, Generated Certificates
  - User identity badge with first-letter avatar and role indicator (`admin`).
  - Dark/Light theme mode toggle icon button.
  - Logout action button.
- **Top Header (Mobile)**:
  - Hamburger drawer toggle, Academy branding title, and theme switcher.
- **Page Container**:
  - Global `PageHeader` component with title, descriptive subtitle, and optional contextual action buttons.

---

## 4. Complete Frontend API Call Inventory

All API calls are defined in `src/lib/api.js` using a configured Axios instance (`baseURL: API_BASE_URL`, default headers `Content-Type: application/json`).

### 4.1 Authentication Endpoints
#### 1. `POST /api/auth/login`
- **Method**: `POST`
- **Calling Site**: `AuthContext.jsx` -> `authAPI.login(credentials)` via `Login.jsx`
- **Headers**: `Content-Type: application/json`
- **Payload**:
  ```json
  {
    "username": "admin",
    "password": "secretpassword"
  }
  ```
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": 1,
      "username": "admin",
      "email": "admin@globalacademy.com.pk",
      "role": "admin"
    }
  }
  ```
- **Error Response**: `400` / `401` with `{ "message": "Invalid credentials" }`

#### 2. `POST /api/auth/signup`
- **Method**: `POST`
- **Calling Site**: `AuthContext.jsx` -> `authAPI.signup(payload)` via `Signup.jsx`
- **Headers**: `Content-Type: application/json`
- **Payload**:
  ```json
  {
    "username": "newadmin",
    "email": "newadmin@academy.com",
    "password": "Password123!"
  }
  ```
- **Expected Response (`201 Created` / `200 OK`)**:
  ```json
  {
    "success": true,
    "token": "...",
    "user": { "id": 2, "username": "newadmin", "email": "newadmin@academy.com", "role": "admin" }
  }
  ```
- **Note**: In the Express backend, this endpoint responds with `403 Forbidden` (`{ "message": "Admin registration is currently disabled" }`).

#### 3. `GET /api/auth/verify`
- **Method**: `GET`
- **Calling Site**: `AuthContext.jsx` -> `authAPI.verify()`
- **Headers**: `Authorization: Bearer <token>`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "user": { "id": 1, "username": "admin", "email": "admin@globalacademy.com.pk", "role": "admin" }
  }
  ```
- **Error Response (`401 Unauthorized`)**: Handled by interceptor; wipes local storage.

---

### 4.2 Students & Applicants Endpoints
#### 4. `GET /api/students`
- **Method**: `GET`
- **Calling Site**: `Students.jsx` -> `studentsAPI.getAll(params)`, `Enrollments.jsx` -> `studentsAPI.getAll({ limit: 100 })`
- **Query Parameters**:
  - `page`: Page number (e.g. `1`)
  - `limit`: Records per page (e.g. `10` or `100`)
  - `search`: Case-insensitive search across name, email, phone
  - `course_id`: Numerical course identifier filter
  - `status`: Student status filter (e.g. `pending` for applicants table)
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "students": [
      {
        "id": 101,
        "enrollment_number": "GA-2026-0101",
        "full_name": "Muhammad Bilal",
        "father_name": "Tariq Mahmood",
        "email": "bilal@example.com",
        "phone": "03001234567",
        "cnic_no": "42101-1234567-1",
        "address": "Street 12, Gulshan, Karachi",
        "course_id": 3,
        "course_title": "Web Development",
        "status": "pending",
        "created_at": "2026-05-10T12:00:00Z"
      }
    ],
    "pagination": {
      "total_records": 45,
      "total_pages": 5,
      "current_page": 1,
      "limit": 10
    }
  }
  ```

#### 5. `GET /api/students/:cnic`
- **Method**: `GET`
- **Calling Site**: `StudentDetails.jsx` -> `studentsAPI.getByCnic(studentCnic)`
- **Route Parameter**: `cnic` (e.g. `42101-1234567-1` or `4210112345671`)
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "id": 101,
    "full_name": "Muhammad Bilal",
    "father_name": "Tariq Mahmood",
    "email": "bilal@example.com",
    "phone": "03001234567",
    "cnic_no": "42101-1234567-1",
    "address": "Street 12, Gulshan, Karachi",
    "enrollments": [
      {
        "id": 55,
        "enrollment_number": "GA-2026-0055",
        "course_id": 3,
        "course_title": "Web Development",
        "course_fee": 15000,
        "status": "enrolled",
        "enrollment_date": "2026-05-12",
        "batch_name": "Batch-24"
      }
    ]
  }
  ```

#### 6. `POST /api/students`
- **Method**: `POST`
- **Calling Site**: `ApplicantForm.jsx` -> `studentsAPI.create(data)`
- **Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload**:
  ```json
  {
    "course_id": 3,
    "full_name": "Muhammad Bilal",
    "father_name": "Tariq Mahmood",
    "email": "bilal@example.com",
    "phone": "03001234567",
    "address": "Street 12, Gulshan, Karachi",
    "cnic_no": "42101-1234567-1",
    "preferred_schedule": "evening",
    "preferred_start_date": "2026-06-01",
    "additional_requirements": "Fast track weekend option",
    "status": "pending"
  }
  ```
- **Expected Response (`201 Created` / `200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Applicant created successfully",
    "enrollment_number": "GA-2026-0102",
    "id": 102
  }
  ```

#### 7. `PUT /api/students/:id` / `PUT /api/students/:email`
- **Method**: `PUT`
- **Calling Site**: `ApplicantForm.jsx` -> `studentsAPI.update(editingApplicant.email, formData)`
- **Route Parameter**: Email identifier (or numeric ID)
- **Payload**: Updated applicant profile fields
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Applicant updated successfully"
  }
  ```

#### 8. `DELETE /api/students/:id` / `DELETE /api/students/:email`
- **Method**: `DELETE`
- **Calling Site**: `Students.jsx` -> `studentsAPI.delete(applicant.email)`
- **Route Parameter**: Email identifier (or numeric ID)
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Applicant deleted successfully"
  }
  ```

#### 9. `GET /api/students/stats/overview`
- **Method**: `GET`
- **Calling Site**: `src/lib/api.js` -> `studentsAPI.getStats()`
- **Expected Response (`200 OK`)**: Summary KPI metrics for students/applicants.

---

### 4.3 Courses Endpoints
#### 10. `GET /api/courses`
- **Method**: `GET`
- **Calling Site**: `Courses.jsx`, `Students.jsx`, `Enrollments.jsx`, `CertificateFilter.jsx`, `ApplicantForm.jsx`, `EnrollmentForm.jsx`
- **Query Parameters**:
  - `page`: Page number (e.g. `1`)
  - `limit`: Number of items (e.g. `20` or `100`)
  - `search`: Keyword matching `title` or `description`
  - `level`: Level filter (`beginner`, `intermediate`, `advanced`, `expert`)
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "courses": [
      {
        "id": 1,
        "title": "Graphic Design Masterclass",
        "slug": "graphic-design-masterclass",
        "description": "Comprehensive design course covering Photoshop, Illustrator & InDesign.",
        "short_description": "Master Adobe Suite for creative visual design.",
        "fee": 12000,
        "original_fee": 15000,
        "duration": "3 Months",
        "level": "beginner",
        "instructor_name": "Sir Salman",
        "is_published": 1
      }
    ],
    "pagination": {
      "total_items": 12,
      "total_pages": 1,
      "current_page": 1,
      "limit": 20
    }
  }
  ```

#### 11. `GET /api/courses/:id`
- **Method**: `GET`
- **Calling Site**: `EnrollmentAdminForm.jsx` -> `coursesAPI.getById(courseId)`
- **Route Parameter**: Numeric `id`
- **Expected Response (`200 OK`)**: Single course object with full metadata.

#### 12. `POST /api/courses`
- **Method**: `POST`
- **Calling Site**: `Courses.jsx` -> `coursesAPI.create(courseData)`
- **Payload**:
  ```json
  {
    "title": "Full Stack Web Development",
    "slug": "full-stack-web-development",
    "description": "HTML, CSS, JS, React, PHP Laravel, and MySQL.",
    "short_description": "Become a full-stack developer in 6 months.",
    "fee": 25000,
    "original_fee": 30000,
    "duration": "6 Months",
    "level": "intermediate",
    "instructor_name": "Engr. Noor"
  }
  ```
- **Expected Response (`201 Created` / `200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Course created successfully",
    "course": { "id": 13, "title": "Full Stack Web Development" }
  }
  ```

#### 13. `PUT /api/courses/:id`
- **Method**: `PUT`
- **Calling Site**: `Courses.jsx` -> `coursesAPI.update(id, courseData)`
- **Route Parameter**: Numeric `id`
- **Payload**: Updated course fields
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Course updated successfully"
  }
  ```

#### 14. `DELETE /api/courses/:id`
- **Method**: `DELETE`
- **Calling Site**: `Courses.jsx` -> `coursesAPI.delete(id)`
- **Route Parameter**: Numeric `id`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Course deleted successfully"
  }
  ```

---

### 4.4 Enrollments Endpoints
#### 15. `GET /api/enrollments`
- **Method**: `GET`
- **Calling Site**: `Enrollments.jsx` -> `enrollmentsAPI.getAll(params)`, `Fees.jsx` -> `enrollmentsAPI.getAll()`
- **Query Parameters**:
  - `page`: Page number (e.g. `1`)
  - `limit`: Records per page (e.g. `10`)
  - `student_id`: Filter by student
  - `course_id`: Filter by course
  - `status`: `enrolled`, `in-progress`, `completed`, `dropped`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "enrollments": [
      {
        "id": 12,
        "enrollment_number": "GA-2026-0012",
        "student_id": 45,
        "full_name": "Hamza Ali",
        "cnic_no": "42201-9876543-1",
        "email": "hamza@example.com",
        "phone": "03123456789",
        "address": "Block 4, Clifton, Karachi",
        "course_id": 2,
        "course_title": "Python for Data Science",
        "course_fee": 18000,
        "status": "enrolled",
        "batch_name": "Batch-11",
        "admission_date": "2026-04-15"
      }
    ],
    "pagination": {
      "total_records": 80,
      "total_pages": 8,
      "current_page": 1,
      "limit": 10
    }
  }
  ```

#### 16. `GET /api/enrollments/:id`
- **Method**: `GET`
- **Calling Site**: `EnrollmentAdminForm.jsx` -> `enrollmentsAPI.getById(id)`
- **Route Parameter**: Numeric `id`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "id": 12,
    "course_id": 2,
    "course_title": "Python for Data Science",
    "batch_name": "Batch-11",
    "emergency_contact": "03001122334",
    "admission_date": "2026-04-15",
    "status": "enrolled"
  }
  ```

#### 17. `POST /api/enrollments`
- **Method**: `POST`
- **Calling Site**: `Enrollments.jsx` -> `enrollmentsAPI.create(formData)`
- **Payload**:
  ```json
  {
    "student_id": 45,
    "course_id": 2,
    "enrollment_date": "2026-05-15",
    "status": "enrolled"
  }
  ```
- **Expected Response (`201 Created` / `200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Enrollment created successfully",
    "enrollment_id": 81
  }
  ```

#### 18. `PUT /api/enrollments/:id`
- **Method**: `PUT`
- **Calling Site**: `Enrollments.jsx` -> `enrollmentsAPI.update(id, formData)`
- **Route Parameter**: Numeric `id`
- **Payload**: `{ student_id, course_id, enrollment_date, status }`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Enrollment updated successfully"
  }
  ```

#### 19. `PUT /api/enrollments/:id/enroll` (Atomic Admission)
- **Method**: `PUT`
- **Calling Site**: `EnrollmentForm.jsx` & `EnrollmentAdminForm.jsx` -> `enrollmentsAPI.enroll(id, payload)`
- **Route Parameter**: Enrollment / Applicant `id`
- **Payload**:
  ```json
  {
    "batch_name": "Batch-25",
    "emergency_contact": "03009988776",
    "admission_date": "2026-05-15",
    "status": "enrolled",
    "initial_fee": 6000,
    "total_fee": 18000,
    "discount": 2000,
    "course_id": 2,
    "payment_method": "cash",
    "notes": "First installment paid at counter"
  }
  ```
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Enrollment submitted successfully"
  }
  ```

#### 20. `PUT /api/enrollments/:id/toggle-status`
- **Method**: `PUT`
- **Calling Site**: `Enrollments.jsx` -> `enrollmentsAPI.toggleStatus(id)`
- **Route Parameter**: Enrollment `id`
- **Behavior**:
  - `enrolled` -> transitions to `completed`
  - `completed` -> transitions to `certificate_issued`
  - `certificate_issued` -> resets back to `enrolled`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Status updated successfully!",
    "status": "completed"
  }
  ```

#### 21. `DELETE /api/enrollments/:id`
- **Method**: `DELETE`
- **Calling Site**: `Enrollments.jsx` -> `enrollmentsAPI.delete(id)`
- **Route Parameter**: Enrollment `id`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Enrollment deleted successfully"
  }
  ```

---

### 4.5 Fees & Installments Endpoints
#### 22. `GET /api/fees`
- **Method**: `GET`
- **Calling Site**: `Fees.jsx` -> `feesAPI.getAll(params)`, `StudentDetails.jsx` -> `feesAPI.getAll({ cnic_no })`
- **Query Parameters**:
  - `page`: Page number (e.g. `1`)
  - `limit`: Limit (e.g. `100` for client-side summary grouping)
  - `search`: Student name or enrollment number
  - `enrollment_id`: Filter by specific enrollment
  - `cnic_no`: Filter all fees for a student's CNIC
  - `payment_status`: Status filter (`paid`, `partial`, `pending`)
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "fees": [
      {
        "id": 201,
        "enrollment_id": 12,
        "student_id": 45,
        "student_name": "Hamza Ali",
        "student_email": "hamza@example.com",
        "enrollment_number": "GA-2026-0012",
        "course_id": 2,
        "course_title": "Python for Data Science",
        "course_fee": 18000,
        "total_fee": 18000,
        "amount_paid": 6000,
        "discount": 2000,
        "remaining_fee": 10000,
        "payment_date": "2026-05-15",
        "payment_method": "cash",
        "payment_status": "partial",
        "notes": "First installment"
      }
    ],
    "pagination": {
      "total_records": 150,
      "total_pages": 2,
      "current_page": 1,
      "limit": 100
    }
  }
  ```

#### 23. `GET /api/fees/enrollment/:enrollmentId`
- **Method**: `GET`
- **Calling Site**: `Fees.jsx` -> `feesAPI.getByEnrollment(enrollmentId)` (Payment history accordion)
- **Route Parameter**: `enrollmentId`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "fees": [
      {
        "id": 201,
        "enrollment_id": 12,
        "amount_paid": 6000,
        "payment_date": "2026-05-15",
        "payment_method": "cash",
        "notes": "First installment"
      },
      {
        "id": 215,
        "enrollment_id": 12,
        "amount_paid": 5000,
        "payment_date": "2026-06-10",
        "payment_method": "online_transfer",
        "notes": "Second installment"
      }
    ]
  }
  ```

#### 24. `POST /api/fees`
- **Method**: `POST`
- **Calling Site**: `Fees.jsx` & `StudentDetails.jsx` -> `feesAPI.create(payload)`
- **Payload**:
  ```json
  {
    "enrollment_id": 12,
    "course_id": 2,
    "amount_paid": 5000,
    "payment_date": "2026-06-10",
    "payment_method": "cash",
    "notes": "Second installment",
    "total_fee": 18000,
    "remaining_fee": 5000
  }
  ```
- **Expected Response (`201 Created` / `200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Fee payment recorded successfully",
    "fee_id": 215
  }
  ```

#### 25. `PUT /api/fees/:id`
- **Method**: `PUT`
- **Calling Site**: `Fees.jsx` -> `feesAPI.update(id, updatePayload)`
- **Route Parameter**: Fee record `id`
- **Payload**:
  ```json
  {
    "amount_paid": 7000,
    "payment_method": "bank_transfer",
    "payment_date": "2026-05-15",
    "notes": "Adjusted amount after verification",
    "total_fee": 18000,
    "remaining_fee": 9000
  }
  ```
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Fee payment updated successfully"
  }
  ```

#### 26. `DELETE /api/fees/:id`
- **Method**: `DELETE`
- **Calling Site**: `Fees.jsx` -> `feesAPI.delete(id)`
- **Route Parameter**: Fee record `id`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Fee payment deleted successfully"
  }
  ```

---

### 4.6 Certificates Endpoints
#### 27. `GET /api/certificates`
- **Method**: `GET`
- **Calling Site**: `Certificates.jsx` -> `certificatesAPI.getAll(filters)`
- **Query Parameters**:
  - `page`: Page number (e.g. `1`)
  - `limit`: Records per page (`10`)
  - `search`: Name or enrollment number
  - `cnic`: CNIC filter
  - `course_id`: Course filter
- **Description**: Returns completed enrollments ready to have certificates generated.
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "certificates": [
      {
        "enrollment_id": 34,
        "enrollment_number": "GA-2026-0034",
        "student_name": "Ayesha Siddiqui",
        "cnic_no": "42101-5544332-2",
        "course_title": "English Language & IELTS",
        "admission_date": "2026-01-10",
        "status": "completed"
      }
    ],
    "pagination": {
      "total_records": 18,
      "total_pages": 2,
      "current_page": 1,
      "limit": 10
    }
  }
  ```

#### 28. `GET /api/certificates/generated`
- **Method**: `GET`
- **Calling Site**: `GeneratedCertificates.jsx` -> `certificatesAPI.getGenerated(filters)`
- **Query Parameters**: `page`, `limit`, `search`, `cnic`, `course_id`
- **Description**: Lists all issued/generated certificates.
- **Expected Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "certificates": [
      {
        "certificate_id": 14,
        "certificate_number": "GA-2026-0014",
        "enrollment_id": 34,
        "student_name": "Ayesha Siddiqui",
        "father_name": "Muhammad Siddiqui",
        "cnic_no": "42101-5544332-2",
        "course_title": "English Language & IELTS",
        "issued_date": "2026-05-01",
        "status": "generated",
        "remarks": "Distinction grade achieved"
      }
    ],
    "pagination": {
      "total_records": 25,
      "total_pages": 3,
      "current_page": 1,
      "limit": 10
    }
  }
  ```

#### 29. `POST /api/certificates/generate`
- **Method**: `POST`
- **Calling Site**: `Certificates.jsx` -> `certificatesAPI.generate({ enrollment_id })`
- **Payload**:
  ```json
  {
    "enrollment_id": 34
  }
  ```
- **Expected Response (`201 Created` / `200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Certificate generated successfully!",
    "certificate_id": 14,
    "certificate_number": "GA-2026-0014",
    "student_name": "Ayesha Siddiqui",
    "father_name": "Muhammad Siddiqui",
    "course_title": "English Language & IELTS",
    "issued_date": "2026-05-01",
    "email": {
      "sent": false,
      "recipient": "ayesha@example.com"
    }
  }
  ```

#### 30. `GET /api/certificates/download/:certificateNumber.pdf`
- **Method**: `GET`
- **Calling Site**: Direct browser anchor / `window.open` in `Certificates.jsx` and `GeneratedCertificates.jsx`
- **Route Parameter**: Full file name with extension (e.g. `GA-2026-0014.pdf`)
- **Headers**: Binary response with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="GA-2026-0014.pdf"`
- **Response**: Binary PDF data stream.

#### 31. `GET /api/certificate-templates/certificate.png`
- **Method**: `GET`
- **Calling Site**: `certificate-preview.jsx` -> `<img src={certificateTemplateUrl} />`
- **Response**: Static PNG image template of the official certificate for browser preview.

---

### 4.7 Analytics Dashboard Endpoints
#### 32. `GET /api/dashboard/stats`
- **Method**: `GET`
- **Calling Site**: `Dashboard.jsx` -> `dashboardAPI.getStats()`
- **Expected Response (`200 OK`)**:
  ```json
  {
    "enrollmentStatus": {
      "total": 120,
      "enrolled": 78,
      "completed": 32,
      "pending": 10
    },
    "enrollmentsPerCourse": [
      { "course_name": "Web Development", "count": 42 },
      { "course_name": "Graphic Design", "count": 35 },
      { "course_name": "English & IELTS", "count": 28 },
      { "course_name": "Python Data Science", "count": 15 }
    ],
    "monthlyTrend": [
      { "month": "Jan", "count": 18 },
      { "month": "Feb", "count": 22 },
      { "month": "Mar", "count": 35 },
      { "month": "Apr", "count": 28 },
      { "month": "May", "count": 40 }
    ],
    "feeStats": {
      "total_collected": 1240000,
      "fully_paid": 65,
      "unpaid": 20,
      "partial": 25
    },
    "feePerCourse": [
      { "course_name": "Web Development", "collected": 450000, "expected": 550000 },
      { "course_name": "Graphic Design", "collected": 320000, "expected": 380000 }
    ],
    "certificateStats": {
      "total_generated": 25,
      "downloaded": 18
    },
    "recentAdmissions": [
      {
        "enrollment_id": 98,
        "student_name": "Usman Tariq",
        "course_name": "Web Development",
        "created_at": "2026-05-14T09:30:00Z",
        "status": "enrolled"
      }
    ]
  }
  ```

---

### 4.8 Public Verification & Diagnostic Endpoints
#### 33. `GET /api/verify/:enrollmentNumber`
- **Method**: `GET`
- **Calling Site**: `src/lib/api.js` -> `verificationAPI.verifyStudent(enrollmentNumber)`
- **Route Parameter**: Enrollment Number (e.g. `GA-2026-0014`)
- **Public**: No bearer token required.
- **Expected Response (`200 OK`)**: Verification details verifying student authenticity, course enrolled, and certificate status.

#### 34. `POST /api/email/test` (Disabled / Stubbed)
- **Method**: `POST`
- **Calling Site**: `src/lib/api.js` -> `emailAPI.sendTest()`
- **Status**: Intentionally rejected client-side with `"Email API is temporarily disabled for development"`.

---

## 5. UI Features, Design Tokens & Component Mapping

### 5.1 Design Tokens & Theming (`tailwind.config.js` & `src/index.css`)
- **Primary Color Palette**:
  - `primary-50`: `#f5f3ff`
  - `primary-100`: `#ede9fe`
  - `primary-500`: `#7c3aed`
  - `primary-600`: `#6d28d9` (Core Brand Purple)
  - `primary-700`: `#4c1d95`
  - `primary-900`: `#16131f`
- **Secondary (Slate/Stone) Palette**:
  - `secondary-50`: `#fafaf9`
  - `secondary-800`: `#292524`
  - `secondary-900`: `#1c1917` (Dark Mode Surface Background)
- **Status Semantics**:
  - `success`: `#00B894` (Completed / Paid)
  - `warning`: `#FDCB6E` (Pending / Partial)
  - `danger`: `#E17055` (Cancelled / Dropped / Overdue)
- **Dynamic CSS Variables**:
  - Root element variable `--academy-theme-color` configured via `academy.json` (`#6d28d9`).
- **Dark Mode Strategy**:
  - Class-based toggle (`<html class="dark">`).
  - Dark mode preference stored in `localStorage.getItem('themeMode')`.

### 5.2 Iconography Inventory (`lucide-react`)
| Category | Icons Used |
| :--- | :--- |
| **Navigation & App Shell** | `Home`, `Users`, `BookOpen`, `ClipboardList`, `Award`, `DollarSign`, `Menu`, `X`, `Moon`, `Sun`, `LogOut`, `PanelLeftClose`, `PanelLeftOpen`, `BarChart3` |
| **Table Actions & Forms** | `Plus`, `Search`, `Filter`, `Edit`, `Trash2`, `Eye`, `RotateCcw`, `CheckCircle`, `Clock`, `AlertCircle`, `Loader2`, `Calendar`, `ChevronDown`, `ChevronRight`, `History` |
| **Profile & Details** | `GraduationCap`, `User`, `Mail`, `Phone`, `MapPin`, `CreditCard`, `ArrowLeft` |

### 5.3 Certificate Preview & Overlay Logic (`certificate-preview.jsx`)
- Computes standard A4 ratio layout: `paddingBottom: calc(100% / 1.414)`.
- Renders background image from `${API_BASE_URL}/certificate-templates/certificate.png`.
- Overlays student credentials using absolute percentages:
  - **Student Full Name**: `top: 45%`, `left: 32%`, `fontSize: 1.5rem` (text-2xl), bold font.
  - **Father Name**: `top: 45%`, `left: 67%`, `fontSize: 1.25rem` (text-xl).
  - **Course Title**: `top: 53%`, `left: 67%`, `fontSize: 1.25rem` (text-xl).
  - **Certificate Number**: `top: 24%`, `right: 2%`, `fontSize: 0.8rem`.
  - **Issued Date**: `bottom: 19%`, `left: 13%`, `fontSize: 0.8rem`.

---

## 6. Verification Checklist & Invariants

- [x] Strict Invariant: No original files in `frontend/` have been altered or modified.
- [x] Complete inventory of all 34 client-side API endpoints, methods, parameters, and payloads.
- [x] Detailed mapping of authentication lifecycle, token handling, interceptors, and protected routes.
- [x] UI component taxonomy, Lucide iconography, Recharts visualizations, and theme token inventory.
- [x] PDF generation and certificate preview coordinate system verified.
