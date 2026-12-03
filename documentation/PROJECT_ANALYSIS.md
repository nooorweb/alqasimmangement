# Academy Management System — Comprehensive System Analysis & Migration Specification (Phase 1 Master Deliverable)

**Project:** Academy Management System Migration (Express.js/MySQL -> Laravel 11/MySQL & React 18/Vite)  
**Deliverable Path:** `management-system/documentation/PROJECT_ANALYSIS.md`  
**Synthesized By:** Swarm Verifier and Documentation Lead (`@verifier`)  
**Contributors:** `@database`, `@backend`, `@frontend`  
**Status:** Completed & Verified  
**Date:** November 15, 2026  

---

## 1. Executive Summary & Verification of Invariants

### 1.1 Invariant Verification Status
- **Strict Read-Only Reference:** Zero modifications have been made to the original reference directories (`backend/`, `frontend/`) or root SQL dumps/markdown files (`globala6_globalacademy.sql`, `DATABASE_SCHEMA.md`, etc.). All verification checks passed cleanly.
- **Target Workspace Isolation:** All new architectural analysis and code migration targets exclusively reside within `management-system/` (`management-system/backend`, `management-system/frontend`, `management-system/documentation`).
- **Completeness & Cross-Verification:** The analyses from `@database` (`DATABASE_MIGRATION_MAPPING.md`), `@backend` (`API_MAPPING.md`), and `@frontend` (`FRONTEND_ANALYSIS.md`) have been audited against the actual source code and database dumps. All findings and edge cases have been reconciled in this master document.

---

## 2. Existing System Architecture

### 2.1 Current Architecture Overview (Express.js + React 18)
The existing Academy Management System operates as a decoupled Single-Page Application (SPA) communicating with a Node.js Express REST API backed by MySQL.

```mermaid
flowchart TD
    Client["Client Browser (React 18 / Vite / Tailwind)"]
    API_Layer["Axios API Client (src/lib/api.js)"]
    Express_Server["Express.js Server (backend/server.js)"]
    
    subgraph Express_Backend [Express.js Backend Modules]
        Auth_MW["JWT Middleware (backend/middleware/auth.js)"]
        Router["Express Router (backend/routes/*)"]
        PDF_Engine["PDFKit Engine (Certificate PDF + QR)"]
    end
    
    subgraph Database_Layer [MySQL Database]
        MySQL_Pool["mysql2 Connection Pool (backend/config/database.js)"]
        Tables[("MySQL Tables (admins, courses, enrollments, fees, results, certificates)")]
    end

    Client -->|User Interactions| API_Layer
    API_Layer -->|HTTP JSON / Bearer Token| Express_Server
    Express_Server --> Router
    Router --> Auth_MW
    Router --> PDF_Engine
    Router --> MySQL_Pool
    MySQL_Pool --> Tables
```

### 2.2 Target Architecture Overview (Laravel 11+ & React 18)
The migrated target architecture re-engineers the backend into modern PHP Laravel while maintaining complete API contract parity with the React 18 frontend.

```mermaid
flowchart TD
    Client["Client Browser (React 18 / Vite in management-system/frontend)"]
    API_Layer["Axios API Client (management-system/frontend/src/lib/api.js)"]
    
    subgraph Laravel_Backend [Laravel 11+ Backend in management-system/backend]
        Sanctum["Laravel Sanctum / Token Guard"]
        APIRoutes["routes/api.php"]
        Controllers["App/Http/Controllers/*"]
        Services["App/Services (FeeCalculation, CertificatePDF, StudentLifecycle)"]
        Eloquent["Eloquent ORM Models (Admin, Course, Enrollment, Fee, Result, Certificate)"]
    end
    
    subgraph Target_Database [MySQL Database]
        Migrations["Idempotent Migrations (database/migrations/*)"]
        MySQL_DB[("MySQL Database")]
    end

    Client --> API_Layer
    API_Layer -->|HTTP JSON / Bearer Token| APIRoutes
    APIRoutes --> Sanctum
    Sanctum --> Controllers
    Controllers --> Services
    Services --> Eloquent
    Eloquent --> MySQL_DB
    Migrations --> MySQL_DB
```

---

## 3. Module Inventory

The system consists of 9 core functional modules:

| # | Module | Scope & Responsibilities | Key Controllers & Handlers | Database Entities |
|---|---|---|---|---|
| 1 | **Authentication & Security** | Administrator login, token verification, route protection, disabled public signup. | `auth.js` / `AuthController` | `admins` |
| 2 | **Course Management** | Course catalog, pricing, duration, levels, publishing status, slug generation. | `courses.js` / `CourseController` | `courses` |
| 3 | **Applicants & Students** | Public application submissions, applicant review, profile editing, student filtering. | `students.js` / `StudentController` | `enrollments`, `courses` |
| 4 | **Enrollment Lifecycle** | Transitioning applicants to enrolled students, assigning batches, tracking start dates. | `enrollments.js` / `EnrollmentController` | `enrollments`, `courses`, `fees` |
| 5 | **Fee & Payment Ledger** | Initial payment recording, installment payments, discounts, balance calculations. | `fees.js` / `FeeController` | `fees`, `enrollments`, `courses` |
| 6 | **Certificates Engine** | Eligibility verification for completed students, unique certificate generation, PDF template rendering with dynamic QR code. | `certificates.js` / `CertificateController` | `certificates`, `enrollments`, `courses` |
| 7 | **Public Verification** | Public student and certificate authenticity verification portal via enrollment number. | `verification.js` / `VerificationController` | `enrollments`, `courses` |
| 8 | **Analytics & Dashboard** | Aggregated KPI metrics: applicant counts, enrolled totals, revenue, fees collected, pending balances. | `dashboard.js` / `DashboardController` | `enrollments`, `fees`, `courses` |
| 9 | **Results & Grading** | Student exam marks, grades, remarks, and transcript tracking. | `results.js` / `ResultController` | `results`, `enrollments`, `courses` |

---

## 4. API Endpoint Inventory

The Express backend exposes 33 distinct routes across 10 functional groups. All endpoints must be preserved with exact HTTP method, route signature, payload, and response format parity:

### 4.1 Route Inventory Matrix

| Group | Method | Endpoint URL | Auth | Query / URL Params | Request Body | Primary Response Format |
|---|---|---|---|---|---|---|
| **Health** | `GET` | `/api/health` | Public | None | None | `{ message, env, timestamp }` |
| **Auth** | `POST` | `/api/auth/login` | Public | None | `{ username, password }` | `{ message, token, user: { id, username, role } }` |
| **Auth** | `POST` | `/api/auth/signup` | Public | None | `{ username, email, password }` | 403 Forbidden: `{ message: "Registration is disabled" }` |
| **Auth** | `GET` | `/api/auth/verify` | Bearer | None | None | `{ valid: true, user: { id, username, role } }` |
| **Students** | `GET` | `/api/students` | Admin* | `search, status, course_id, page, limit` | None | `{ students: [...], pagination: { current_page, total_pages, total_items, items_per_page } }` |
| **Students** | `GET` | `/api/students/stats/overview` | Admin* | None | None | `{ success: true, data: { total_students, pending_students, enrolled_students, ... } }` |
| **Students** | `GET` | `/api/students/:cnic` | Admin* | `:cnic` | None | `{ success: true, student: { ...personal_info, enrollments: [...] } }` |
| **Students** | `GET` | `/api/students/:email/enrollments` | Admin* | `:email` | None | `{ success: true, enrollments: [...] }` |
| **Students** | `POST` | `/api/students` | Public | None | `{ course_id, full_name, email, phone, cnic_no, father_name, address, preferred_schedule, preferred_start_date, additional_requirements }` | `{ success: true, message, enrollment_number, student: {...} }` |
| **Students** | `PUT` | `/api/students/:email` | Admin* | `:email` | `{ full_name, father_name, phone, address, cnic_no }` | `{ success: true, message, affected_rows }` |
| **Students** | `PUT` | `/api/students/:id` | Admin* | `:id` | `{ full_name, father_name, phone, address, cnic_no, preferred_schedule }` | `{ success: true, message }` |
| **Students** | `DELETE` | `/api/students/:email` | Admin* | `:email` | None | `{ success: true, message }` |
| **Courses** | `GET` | `/api/courses` | Public | `search, level, page, limit` | None | `{ courses: [...], pagination: {...} }` |
| **Courses** | `GET` | `/api/courses/:id` | Public | `:id` | None | `{ ...course }` |
| **Courses** | `POST` | `/api/courses` | Admin | None | `{ title, description, short_description, fee, original_fee, duration, level, instructor_name }` | `{ message, course: {...} }` |
| **Courses** | `PUT` | `/api/courses/:id` | Admin | `:id` | `{ title, description, short_description, fee, original_fee, duration, level, instructor_name }` | `{ message, course: {...} }` |
| **Courses** | `PATCH`| `/api/courses/:id/publish` | Admin | `:id` | None | `{ message, course: {...} }` |
| **Courses** | `DELETE`| `/api/courses/:id` | Admin | `:id` | None | `{ message }` |
| **Enrollments** | `GET` | `/api/enrollments` | Admin* | `status, course_id, search, page, limit` | None | `{ enrollments: [...], pagination: {...} }` |
| **Enrollments** | `GET` | `/api/enrollments/stats/overview` | Admin* | None | None | `{ success: true, data: { total, pending, enrolled, completed, cancelled } }` |
| **Enrollments** | `GET` | `/api/enrollments/:id` | Admin* | `:id` | None | `{ ...enrollment, course: {...} }` |
| **Enrollments** | `POST`| `/api/enrollments` | Public | None | Applicant details (matches `/api/students`) | `{ success: true, message, enrollment: {...} }` |
| **Enrollments** | `PUT` | `/api/enrollments/:id` | Admin | `:id` | Metadata fields | `{ message, enrollment: {...} }` |
| **Enrollments** | `PUT` | `/api/enrollments/:id/enroll` | Admin | `:id` | `{ batch_name, admission_date, emergency_contact, initial_fee, total_fee, discount, payment_method }` | `{ message: "Student enrolled successfully", enrollment_id, payment_status, remaining_fee }` |
| **Enrollments** | `PUT` | `/api/enrollments/:id/toggle-status` | Admin | `:id` | None | `{ message, current_status, previous_status }` |
| **Enrollments** | `DELETE`| `/api/enrollments/:id` | Admin | `:id` | None | `{ message: "Enrollment deleted successfully" }` |
| **Fees** | `GET` | `/api/fees` | Admin* | `search, payment_status, payment_method, page, limit` | None | `{ fees: [...], pagination: {...} }` |
| **Fees** | `GET` | `/api/fees/enrollment/:enrollment_id`| Admin* | `:enrollment_id`| None | `{ success: true, fees: [...], summary: { total_fee, total_paid, remaining_fee, status } }` |
| **Fees** | `POST`| `/api/fees` | Admin | None | `{ enrollment_id, amount_paid, payment_method, notes, payment_date }` | `{ message: "Payment recorded successfully", fee_id, remaining_fee, payment_status }` |
| **Fees** | `PUT` | `/api/fees/:id` | Admin | `:id` | `{ amount_paid, payment_method, notes, payment_date }` | `{ message: "Fee updated successfully" }` |
| **Fees** | `DELETE`| `/api/fees/:id` | Admin | `:id` | None | `{ message: "Fee deleted successfully" }` |
| **Certificates** | `GET` | `/api/certificates` | Admin* | `search, course_id, page, limit` | None | `{ success: true, certificates: [...], pagination: {...} }` |
| **Certificates** | `GET` | `/api/certificates/generated` | Admin* | `search, page, limit` | None | `{ success: true, certificates: [...], pagination: {...} }` |
| **Certificates** | `POST`| `/api/certificates/generate` | Admin | None | `{ enrollment_id, remarks }` | `{ success: true, message, certificate: { certificate_number, download_url, ... } }` |
| **Certificates** | `GET` | `/api/certificates/download/:fileName` | Public | `:fileName` | None | Binary PDF stream (`Content-Type: application/pdf`) |
| **Certificates** | `GET` | `/api/certificates/register/:enrollment_number` | Public | `:enrollment_number` | None | Redirect or verification JSON |
| **Verification** | `GET` | `/api/verify/:enrollmentNumber` | Public | `:enrollmentNumber` | None | `{ success: true, student: { full_name, course_title, batch_name, admission_date, status, verified: true } }` |
| **Dashboard** | `GET` | `/api/dashboard/stats` | Admin* | None | None | `{ total_students, active_courses, monthly_revenue, pending_fees, completion_rate, recent_enrollments, chart_data }` |
| **Results** | `GET` | `/api/results` | Admin* | `student_id, course_id, page, limit` | None | `{ results: [...], pagination: {...} }` |
| **Results** | `POST`| `/api/results` | Admin | None | `{ student_id, course_id, marks_obtained, total_marks, grade, remarks, exam_date }` | `{ message: "Result created successfully", result_id }` |

*\* Note on Auth: In development, the Express backend commented out the `authenticateToken` middleware for convenience across several routes. In production and in the Laravel migration, all admin routes are secured via Sanctum.*

---

## 5. Database Table Inventory & Schema Drift Analysis

### 5.1 Tables & Schema Topology

The database contains 6 relational tables in MySQL (InnoDB, `utf8mb4_general_ci`):

```mermaid
erDiagram
    admins {
        int id PK
        varchar username UK
        varchar email UK
        varchar password
        enum role
        timestamp created_at
        timestamp updated_at
    }

    courses {
        int id PK
        varchar title
        varchar slug UK
        text description
        varchar short_description
        decimal fee
        decimal original_fee
        varchar duration
        enum level
        varchar instructor_name
        timestamp created_at
        timestamp updated_at
        timestamp published_at
    }

    enrollments {
        int id PK
        varchar enrollment_number UK
        int course_id FK
        varchar course_title
        varchar full_name
        varchar father_name
        varchar email
        varchar phone
        text address
        varchar cnic_no
        enum preferred_schedule
        date preferred_start_date
        text additional_requirements
        varchar batch_name
        date starting_date
        varchar emergency_contact
        date admission_date
        enum status
        timestamp created_at
        timestamp updated_at
    }

    fees {
        int id PK
        int enrollment_id FK
        int course_id FK
        decimal amount_paid
        date payment_date
        enum payment_method
        text notes
        decimal total_fee
        decimal remaining_fee
        decimal discount
        enum payment_status
        timestamp created_at
    }

    results {
        int id PK
        int student_id FK
        int course_id FK
        decimal marks_obtained
        decimal total_marks
        varchar grade
        text remarks
        date exam_date
        timestamp created_at
        timestamp updated_at
    }

    certificates {
        int id PK
        int enrollment_id FK
        varchar certificate_number UK
        datetime issued_date
        enum status
        text remarks
        datetime created_at
    }

    courses ||--o{ enrollments : "has many"
    courses ||--o{ fees : "has many"
    courses ||--o{ results : "has many"
    enrollments ||--o{ fees : "has many"
    enrollments ||--o{ results : "has many (as student_id)"
    enrollments ||--o{ certificates : "has many"
```

### 5.2 Critical Schema Drift & Drift Resolutions

| Table | Production Dump (`globala6_globalacademy.sql`) | Node Initializer (`initDatabase.js`) | Express Route Queries | Root Cause & Laravel Resolution |
|---|---|---|---|---|
| **`courses`** | 13 columns. No `category`, `schedule_type`, `status`, `featured`, `instructor_id`. | Defined 5 extra columns with `NOT NULL`. | Never references the 5 extra columns. | `initDatabase.js` ran `CREATE TABLE IF NOT EXISTS` which silently skipped existing tables. **Resolution:** Match the 13 production columns; if adding extra columns, make them nullable with defaults. |
| **`enrollments.name`** | Uses `full_name VARCHAR(200)`. | Defined `first_name` and `last_name`. | Public route concats `firstName + ' ' + lastName -> full_name`. | **Resolution:** Store `full_name`. Provide Eloquent accessors `first_name` and `last_name` splitting on space for backward compatibility. |
| **`enrollments.status`** | Enum: `'pending'`, `'enrolled'`, `'completed'`, `'cancelled'`. | Enum: `'pending'`, `'enrolled'`, `'completed'`, `'cancelled'`. | `verification.js` and `toggleStatus` use `'certificate_issued'`. | **Resolution:** Expand Laravel migration enum to: `['pending', 'enrolled', 'completed', 'cancelled', 'certificate_issued']`. |
| **`fees` data types** | `amount_paid`, `total_fee`, `remaining_fee`, `discount` are `int(11)`. | Defined as `decimal(10,2)`. | JavaScript floats parsed via `parseFloat()`. | **Resolution:** Use `decimal(10, 2)` in Laravel migrations for proper financial precision. |
| **`fees` timestamps** | Only `created_at TIMESTAMP`. | Only `created_at TIMESTAMP`. | `created_at` used for ordering. | **Resolution:** Maintain single `created_at` timestamp in table; set `const UPDATED_AT = null;` in Eloquent `Fee` model. |
| **`certificates.status`**| Enum: `'pending'`, `'generated'`, `'delivered'`, `'revoked'`. | Enum: `'generated'`, `'downloaded'`. | Download route executes: `UPDATE certificates SET status = 'downloaded'`. | Production MySQL rejected `'downloaded'` and stored empty string `''`! **Resolution:** Unify enum to `['pending', 'generated', 'downloaded', 'delivered', 'revoked']`. |
| **`results.student_id`**| Foreign key named `student_id` (not `enrollment_id`). | Named `student_id`. | `JOIN enrollments e ON r.student_id = e.id`. | **Resolution:** Maintain `student_id` referencing `enrollments(id)` to prevent breaking foreign keys. |

---

## 6. Business Logic Inventory

### 6.1 Student Lifecycle & Status Workflow
```mermaid
stateDiagram-v2
    [*] --> Pending: Public Application (POST /api/students)
    Pending --> Enrolled: Admission Approval (PUT /api/enrollments/:id/enroll)
    Enrolled --> Completed: Course Finished (PUT /api/enrollments/:id/toggle-status)
    Completed --> Certificate_Issued: Certificate Generated (POST /api/certificates/generate)
    Certificate_Issued --> Enrolled: Status Reset Cycle (PUT /api/enrollments/:id/toggle-status)
    Pending --> Cancelled: Rejection / Cancellation
    Enrolled --> Cancelled: Withdrawal
```

1. **Applicant Submission:**
   - Public form generates unique enrollment number: `ENR-YYYYMMDD-XXXX` (where `XXXX` is a 4-digit random number).
   - Saved with `status = 'pending'`, `admission_date = NULL`.
2. **Formal Admission (`enroll`):**
   - Executed within an atomic database transaction.
   - Updates enrollment: `status = 'enrolled'`, `batch_name`, `starting_date`, `admission_date = NOW()`, `emergency_contact`.
   - Creates initial fee ledger entry in `fees`:
     - `amount_paid`: Initial installment.
     - `total_fee`: Agreed total tuition.
     - `discount`: Concession amount.
     - `remaining_fee`: `total_fee - discount - amount_paid`.
     - `payment_status`: `'paid'` if `remaining_fee <= 0`, `'partial'` if `amount_paid > 0`, else `'pending'`.
3. **Status Cycling (`toggle-status`):**
   - Allows administrators to quickly advance student state:
     - `enrolled` -> `completed`
     - `completed` -> `certificate_issued`
     - `certificate_issued` -> `enrolled`

### 6.2 Fee & Payment Ledger Calculations
Every subsequent payment (`POST /api/fees`):
1. Retrieves previous payments for the enrollment to extract historical `total_fee` and `discount`.
2. Computes:
   $$\text{Total Paid Previously} = \sum (\text{amount\_paid})$$
   $$\text{New Total Paid} = \text{Total Paid Previously} + \text{amount\_paid}_{\text{new}}$$
   $$\text{Net Fee Payable} = \text{total\_fee} - \text{discount}$$
   $$\text{Remaining Fee} = \max(0, \text{Net Fee Payable} - \text{New Total Paid})$$
3. Sets `payment_status`:
   - If `Remaining Fee <= 0` $\rightarrow$ `'paid'`
   - Else if `New Total Paid > 0` $\rightarrow$ `'partial'`
   - Else $\rightarrow$ `'pending'`
4. Inserts new record in `fees` preserving the financial ledger history.

### 6.3 Certificate Generation & PDF Pipeline
1. **Eligibility Check:**
   - Student enrollment `status` MUST be `'completed'` (or `'certificate_issued'`).
   - Checks that no certificate with `status != 'revoked'` already exists for the `enrollment_id`.
2. **Serial Generation:**
   - Format: `CERT-YYYYMMDD-XXXX`.
3. **PDF Generation Workflow:**
   - Reads template image: `backend/certificate template/certificate.jpeg` (landscape A4: 842 x 595 pt).
   - Generates QR code PNG buffer targeting: `{APP_URL}/verify/{enrollment_number}`.
   - Uses PDFKit to overlay student name, course title, completion date, certificate serial, and QR code onto the background template.
   - Saves PDF to disk cache (`uploads/certificates/{fileName}.pdf`) and streams directly to response (`application/pdf`).
   - Updates certificate record: `status = 'downloaded'`.

---

## 7. Frontend Architecture & Dependencies

### 7.1 Dependencies Matrix (`frontend/package.json`)
- **React & Runtime:** `react ^18.2.0`, `react-dom ^18.2.0`
- **Build Tool:** `vite ^7.2.2`, `@vitejs/plugin-react ^4.1.1`
- **Routing:** `react-router-dom ^6.20.1`
- **HTTP Client:** `axios ^1.6.2`
- **Icons & UI:** `lucide-react ^0.294.0`, `react-hot-toast ^2.4.1`, `framer-motion ^12.23.25`
- **Charts:** `recharts ^3.8.1` (Dashboard visualizations)
- **Styling:** `tailwindcss ^3.3.6`, `postcss ^8.4.32`, `autoprefixer ^10.4.21`
- **Form Utilities:** `react-hook-form ^7.48.2`, `js-cookie ^3.0.5`

### 7.2 UI Workflow & View Hierarchy
- `/login`: Framer Motion animated authentication form.
- `/dashboard`: High-level metrics, enrollment trajectory chart, fee collection chart, recent admissions.
- `/students`: Manage applicants (pending) with modals to Enroll or Edit.
- `/students/:cnic`: Deep student view showing all courses enrolled by the person, complete fee timeline, and certificates.
- `/courses`: Course catalog management with add/edit drawer.
- `/enrollments`: Active and past enrollments with status badge toggle.
- `/fees`: Financial summary table, student fee drill-down, and installment collection modal.
- `/certificates`: Eligible students table with one-click certificate generation.
- `/certificates/generated`: Issued certificate list with direct PDF download and dynamic iframe preview modal.

---

## 8. Authentication & Authorization Workflow

### 8.1 JWT & Client Token Management
1. **Login:** User submits credentials to `POST /api/auth/login`. On success, backend returns signed JWT (24-hour expiration) and user details (`{ id, username, role }`).
2. **Storage:** Frontend persists `token` in `localStorage.getItem('token')` and serialized user in `localStorage.getItem('user')`.
3. **Session Verification:** On app mount (`AuthProvider`), `GET /api/auth/verify` validates the session token.
4. **Axios Interceptor:** Automatically injects `Authorization: Bearer <token>` into all outgoing API requests.
5. **Session Expiration:** If an API responds with `401 Unauthorized`, the interceptor clears `localStorage` and routes the user to `/login`.

---

## 9. Identified Risks & Migration Pitfalls

| # | Risk | Description & Severity | Mitigation Strategy in Laravel |
|---|---|---|---|
| 1 | **Certificate Status Truncation** | MySQL dump revealed empty string `''` in `certificates.status` because `'downloaded'` was missing from production ENUM. | Update Laravel migration ENUM to include `['pending', 'generated', 'downloaded', 'delivered', 'revoked']`. |
| 2 | **Express Route Shadowing** | In Express, `GET /api/enrollments/stats/overview` was placed after `GET /api/enrollments/:id`, causing `:id` to intercept `'stats'`. Similarly for `GET /api/students/stats/overview` vs `/:cnic`. | In `routes/api.php`, define explicit specific routes (`stats/overview`) strictly BEFORE parameter routes (`{id}`). |
| 3 | **Trailing Comma in SQL Query** | `students.js` line 410 contains a trailing comma before `FROM` in `SELECT ..., FROM enrollments`. | Eliminated completely by using Eloquent ORM relationships (`$student->enrollments`). |
| 4 | **Unreachable Email Transporter Code** | In Express `certificates.js`, email sending logic was dead code placed after an early return statement. | Re-architect email delivery into dedicated Laravel Mailable queue jobs triggered on certificate issuance. |
| 5 | **Missing Auto-Increment on Results** | Production dump showed `ALTER TABLE results MODIFY id int(11) NOT NULL AUTO_INCREMENT` without initial index if empty. | Ensure Laravel migration specifies `$table->id()` ensuring proper auto-incrementing primary key. |
| 6 | **CORS & Environment Base URL** | `normalizeApiBaseUrl()` in frontend handles both root domain and `/api` suffix. | Configure Laravel `cors.php` for `http://localhost:3000` and enforce standard `/api` route prefix. |

---

## 10. Unknown or Unverified Functionality

1. **Results Module UI Presence:**
   - An API for `results` exists (`routes/results.js` and `controllers/resultsController.js`), and a database table exists (`results`), but no frontend navigation link or dedicated component exists in `frontend/src/App.jsx`.
   - **Recommendation:** Implement backend API endpoints and Eloquent models for `Result` in Phase 3 so the data model is ready if the UI is extended.
2. **Email Server Credentials:**
   - Express backend contained hardcoded development SMTP credentials for `mail.globalacademy.com.pk`.
   - **Recommendation:** Isolate SMTP settings into `.env` (`MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`) with safe development fallback to `log`.

---

## 11. Conclusion & Phase 1 Sign-Off

The system analysis phase is complete. The architectural blueprints, API contracts, schema drift resolutions, and business logic calculations have been verified and reconciled across `@database`, `@backend`, and `@frontend`.

The swarm is now ready to proceed to **Phase 2: Database Migration & Schema Design**.
