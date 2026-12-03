# Academy Management System — Express.js to Laravel API & Business Logic Mapping

> **Migration Context**: Complete technical specification and mapping inventory for migrating the Academy Management System from Node.js Express (`backend/`) to PHP Laravel 11/12 (`management-system/backend/`).
> **Invariant**: Original `backend/` directory remains strictly read-only reference. All implementation targets `management-system/backend/`.

---

## 1. Architecture & System Overview

### 1.1 Source Stack vs Target Stack
| Feature / Layer | Source Express Backend (`backend/`) | Target Laravel Backend (`management-system/backend/`) |
| :--- | :--- | :--- |
| **Framework** | Express.js 4.x + Node.js | Laravel 11.x / 12.x (PHP 8.3+) |
| **Database** | MySQL (via `mysql2` connection pool) | MySQL (via Laravel Eloquent ORM / Query Builder) |
| **Authentication** | Custom JWT (`jsonwebtoken` + `bcryptjs`) | Laravel Sanctum / Token Authentication |
| **Route Prefix** | `/api/*` | `/api/*` (defined in `routes/api.php`) |
| **PDF Generation** | PDFKit (A4 canvas overlay on template JPEG) | FPDI / FPDF / TCPDF or Intervention Image |
| **QR Code Generation** | `qrcode` (PNG buffer) | `simplesoftwareio/simple-qrcode` or `chillerlan/php-qrcode` |
| **Email Transporter** | Nodemailer (SMTP `mail.globalacademy.com.pk`) | Laravel Mailables / SMTP Driver |
| **Static Serving** | `express.static` (`uploads/certificates`, `certificate template`) | Laravel Storage (`storage/app/public` / `public/`) |

### 1.2 Database Tables & Relationships
1. **`admins`**: Administrative users with roles (`admin`, `super_admin`).
2. **`courses`**: Course catalog (title, slug, fee, original_fee, duration, level, category, schedule_type, status, published_at).
3. **`enrollments`**: Student records and course registrations. Links to `courses.id`. Tracks status: `pending`, `enrolled`, `completed`, `cancelled`, `certificate_issued`.
4. **`fees`**: Installment records for course fees. Links to `enrollments.id` and `courses.id`. Tracks `amount_paid`, `total_fee`, `discount`, `remaining_fee`, `payment_status`.
5. **`results`**: Exam/evaluation scores. Links to `enrollments.id` (as student_id) and `courses.id`.
6. **`certificates`**: Issued certificates. Links to `enrollments.id`. Tracks `certificate_number`, `issued_date`, `status` (`generated`, `downloaded`), `remarks`.

---

## 2. Comprehensive Route & Endpoint Inventory

### Summary Table

| Category | Method | Endpoint URL | Auth Requirement | Controller Target | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/api/health` | Public | `HealthController@check` | Service health check |
| **Auth** | `POST` | `/api/auth/login` | Public | `AuthController@login` | Admin authentication & token generation |
| **Auth** | `POST` | `/api/auth/signup` | Public | `AuthController@signup` | Admin registration (disabled -> 403) |
| **Auth** | `GET` | `/api/auth/verify` | Authenticated | `AuthController@verify` | Token validation check |
| **Students** | `GET` | `/api/students` | Admin / Dev Public | `StudentController@index` | List applicants & students with pagination & filters |
| **Students** | `GET` | `/api/students/stats/overview`| Admin / Dev Public | `StudentController@stats` | Student count & status summary |
| **Students** | `GET` | `/api/students/{cnic}` | Admin / Dev Public | `StudentController@showByCnic` | Single student profile with all course enrollments |
| **Students** | `GET` | `/api/students/{email}/enrollments` | Admin / Dev Public | `StudentController@enrollmentsByEmail` | All enrollments for a specific email |
| **Students** | `POST` | `/api/students` | Public / Admin | `StudentController@store` | Create applicant enrollment record |
| **Students** | `PUT` | `/api/students/{email}` | Admin / Dev Public | `StudentController@updateByEmail` | Update personal details for all student enrollments |
| **Students** | `PUT` | `/api/students/{id}` | Admin / Dev Public | `StudentController@updateById` | Update single enrollment by ID |
| **Students** | `DELETE` | `/api/students/{email}` | Admin / Dev Public | `StudentController@destroyByEmail` | Delete student and cascade associated fees |
| **Courses** | `GET` | `/api/courses` | Public | `CourseController@index` | List courses with search, level, and pagination |
| **Courses** | `GET` | `/api/courses/{id}` | Public | `CourseController@show` | Get single course details |
| **Courses** | `POST` | `/api/courses` | Admin | `CourseController@store` | Create a new course |
| **Courses** | `PUT` | `/api/courses/{id}` | Admin | `CourseController@update` | Update course details |
| **Courses** | `PATCH` | `/api/courses/{id}/publish` | Admin | `CourseController@togglePublish`| Publish or unpublish a course |
| **Courses** | `DELETE` | `/api/courses/{id}` | Admin | `CourseController@destroy` | Delete course (blocks if enrollments exist) |
| **Enrollments** | `GET` | `/api/enrollments` | Admin / Dev Public | `EnrollmentController@index` | List enrollments with filters & pagination |
| **Enrollments** | `GET` | `/api/enrollments/stats/overview` | Admin / Dev Public | `EnrollmentController@stats` | Enrollment counts by status |
| **Enrollments** | `GET` | `/api/enrollments/{id}` | Admin / Dev Public | `EnrollmentController@show` | Single enrollment details with course info |
| **Enrollments** | `POST` | `/api/enrollments` | Public | `EnrollmentController@store` | Public applicant registration (`status: pending`) |
| **Enrollments** | `PUT` | `/api/enrollments/{id}` | Admin | `EnrollmentController@update` | Update enrollment metadata |
| **Enrollments** | `PUT` | `/api/enrollments/{id}/enroll` | Admin | `EnrollmentController@enroll` | Atomic admission & initial fee record |
| **Enrollments** | `PUT` | `/api/enrollments/{id}/toggle-status` | Admin | `EnrollmentController@toggleStatus` | Cycle status: enrolled -> completed -> cert_issued |
| **Enrollments** | `DELETE` | `/api/enrollments/{id}` | Admin | `EnrollmentController@destroy` | Delete enrollment and associated fee records |
| **Fees** | `GET` | `/api/fees` | Admin / Dev Public | `FeeController@index` | List fee payment records with pagination |
| **Fees** | `GET` | `/api/fees/enrollment/{enrollment_id}` | Admin / Dev Public | `FeeController@byEnrollment` | Fee payment history for single enrollment |
| **Fees** | `POST` | `/api/fees` | Admin | `FeeController@store` | Record additional fee installment payment |
| **Fees** | `PUT` | `/api/fees/{id}` | Admin | `FeeController@update` | Update fee record & recalculate status |
| **Fees** | `DELETE` | `/api/fees/{id}` | Admin | `FeeController@destroy` | Delete fee installment record |
| **Results** | `GET` | `/api/results` | Admin / Dev Public | `ResultController@index` | List exam results with student & course details |
| **Results** | `GET` | `/api/results/{id}` | Admin / Dev Public | `ResultController@show` | Single exam result details |
| **Results** | `POST` | `/api/results` | Admin | `ResultController@store` | Add student exam marks & grade |
| **Results** | `PUT` | `/api/results/{id}` | Admin | `ResultController@update` | Update exam marks & grade |
| **Results** | `DELETE` | `/api/results/{id}` | Admin | `ResultController@destroy` | Delete exam result |
| **Certificates** | `GET` | `/api/certificates` | Admin / Dev Public | `CertificateController@index` | List completed enrollments eligible for certificates |
| **Certificates** | `GET` | `/api/certificates/generated` | Admin / Dev Public | `CertificateController@generated` | List previously generated certificates |
| **Certificates** | `POST` | `/api/certificates/generate` | Admin | `CertificateController@generate` | Generate certificate record for completed student |
| **Certificates** | `GET` | `/api/certificates/download/{fileName}` | Public | `CertificateController@download` | Dynamic PDF generation & stream download |
| **Certificates** | `GET` | `/api/certificates/register/{enrollment_number}` | Public | `CertificateController@verifyCertificate` | QR scan verification for certificate |
| **Certificates** | `POST` | `/api/certificates` | Admin | `CertificateController@store` | Legacy certificate create |
| **Certificates** | `PUT` | `/api/certificates/{id}` | Admin | `CertificateController@update` | Legacy certificate update |
| **Certificates** | `DELETE` | `/api/certificates/{id}` | Admin | `CertificateController@destroy` | Delete certificate |
| **Verification** | `GET` | `/api/verify/{enrollmentNumber}` | Public | `VerificationController@verifyStudent` | Public student verification portal |
| **Dashboard** | `GET` | `/api/dashboard/stats` | Admin / Dev Public | `DashboardController@stats` | Comprehensive 9-metric analytics payload |
| **Email** | `POST` | `/api/email/test` | Admin | `EmailController@sendTest` | Test email sending endpoint (mock/disabled in dev) |

---

## 3. Detailed Endpoint Specifications

### 3.1 Authentication

#### `POST /api/auth/login`
- **Auth**: Public
- **Request Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "username": "admin",
    "password": "password123"
  }
  ```
- **Validation**:
  - `username`: Required, string
  - `password`: Required, string
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "role": "super_admin"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: `{"message": "Username and password are required"}`
  - `401 Unauthorized`: `{"message": "Invalid credentials"}`
  - `500 Server Error`: `{"message": "Internal server error"}`

#### `POST /api/auth/signup`
- **Auth**: Public
- **Behavior**: Registration is administratively disabled.
- **Response (403 Forbidden)**:
  ```json
  { "message": "Registration is disabled" }
  ```

#### `GET /api/auth/verify`
- **Auth**: Bearer Token (`Authorization: Bearer <token>`)
- **Success Response (200 OK)**:
  ```json
  {
    "valid": true,
    "user": {
      "id": 1,
      "username": "admin",
      "role": "super_admin"
    }
  }
  ```
- **Error Responses**:
  - `401 Unauthorized`: `{"message": "Access token required"}`
  - `403 Forbidden`: `{"message": "Invalid or expired token"}`

---

### 3.2 Students & Applicants

#### `GET /api/students`
- **Auth**: Public in dev / Admin in production
- **Query Parameters**:
  - `search` (optional string): Substring match against `full_name`, `email`, or `phone`.
  - `status` (optional string): Filter by enrollment status (`pending`, `enrolled`, `completed`, `cancelled`).
  - `course_id` (optional integer): Filter by associated course.
  - `page` (optional integer, default: `1`): Pagination page.
  - `limit` (optional integer, default: `10`): Items per page.
- **Success Response (200 OK)**:
  ```json
  {
    "students": [
      {
        "id": 1,
        "enrollment_number": "ENR-20261115-1234",
        "course_id": 3,
        "course_title": "Full Stack Web Development",
        "first_name": "Ahmad",
        "last_name": "Khan",
        "full_name": "Ahmad Khan",
        "father_name": "Tariq Khan",
        "cnic_no": "12101-1234567-1",
        "email": "ahmad@example.com",
        "phone": "03001234567",
        "address": "Bannu, KP",
        "preferred_schedule": "morning",
        "preferred_start_date": "2026-12-01",
        "additional_requirements": "Fast track",
        "batch_name": "Batch-45",
        "starting_date": "2026-12-01",
        "emergency_contact": "03009876543",
        "admission_date": "2026-11-15",
        "status": "pending",
        "created_at": "2026-11-15T12:00:00.000Z",
        "updated_at": "2026-11-15T12:00:00.000Z",
        "course_fee": 15000.00,
        "course_duration": "3 Months",
        "course_level": "intermediate"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 5,
      "total_items": 45,
      "items_per_page": 10
    }
  }
  ```

#### `GET /api/students/stats/overview`
- **Auth**: Public in dev / Admin in production
- **Success Response (200 OK)**:
  ```json
  {
    "total_students": 120,
    "total_enrollments": 145,
    "active_enrollments": 85,
    "completed_enrollments": 40,
    "pending_enrollments": 20
  }
  ```

#### `GET /api/students/{cnic}`
- **Auth**: Public in dev / Admin in production
- **Route Param**: `cnic` (e.g. `12101-1234567-1`)
- **Success Response (200 OK)**:
  ```json
  {
    "full_name": "Ahmad Khan",
    "father_name": "Tariq Khan",
    "cnic_no": "12101-1234567-1",
    "email": "ahmad@example.com",
    "phone": "03001234567",
    "address": "Bannu, KP",
    "created_at": "2026-11-15T12:00:00.000Z",
    "enrollments": [
      {
        "id": 1,
        "enrollment_number": "ENR-20261115-1234",
        "course_id": 3,
        "course_title": "Full Stack Web Development",
        "course_fee": 15000.00,
        "course_duration": "3 Months",
        "status": "enrolled",
        "batch_name": "Batch-45"
      }
    ]
  }
  ```
- **Error Response (404 Not Found)**: `{"message": "Student not found"}`

#### `GET /api/students/{email}/enrollments`
- **Auth**: Public in dev / Admin in production
- **Route Param**: `email`
- **Success Response (200 OK)**:
  ```json
  {
    "enrollments": [
      {
        "id": 1,
        "enrollment_number": "ENR-20261115-1234",
        "course_id": 3,
        "course_title": "Full Stack Web Development",
        "course_fee": 15000.00,
        "course_duration": "3 Months",
        "course_level": "intermediate",
        "status": "enrolled"
      }
    ]
  }
  ```

#### `POST /api/students`
- **Auth**: Public / Admin (Applicant Creation)
- **Request Body**:
  ```json
  {
    "course_id": 3,
    "full_name": "Ahmad Khan",
    "father_name": "Tariq Khan",
    "email": "ahmad@example.com",
    "phone": "03001234567",
    "address": "Bannu, KP",
    "cnic_no": "12101-1234567-1",
    "preferred_schedule": "morning",
    "preferred_start_date": "2026-12-01",
    "additional_requirements": "None",
    "status": "pending"
  }
  ```
- **Auto-generated Fields**:
  - `enrollment_number`: `ENR-YYYYMMDD-XXXX` (where XXXX is last 4 digits of timestamp)
  - `course_title`: queried dynamically from `courses` table by `course_id`.
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Enrollment created successfully",
    "enrollment_id": 15,
    "enrollment_number": "ENR-20261115-4321"
  }
  ```

#### `PUT /api/students/{email}`
- **Auth**: Admin / Dev Public
- **Route Param**: `email`
- **Request Body**:
  ```json
  {
    "full_name": "Ahmad Khan Updated",
    "father_name": "Tariq Khan",
    "phone": "03009999999",
    "address": "Islamabad, Pakistan"
  }
  ```
- **Behavior**: Updates profile information across all enrollment records associated with that email.
- **Success Response (200 OK)**:
  ```json
  { "message": "Student updated successfully" }
  ```
- **Error Response (404 Not Found)**: `{"message": "Student not found"}`

#### `PUT /api/students/{id}`
- **Auth**: Admin / Dev Public
- **Route Param**: `id` (integer enrollment ID)
- **Request Body**: Complete or partial enrollment update payload.
- **Success Response (200 OK)**:
  ```json
  { "message": "Enrollment updated successfully" }
  ```

#### `DELETE /api/students/{email}`
- **Auth**: Admin / Dev Public
- **Route Param**: `email`
- **Behavior**:
  1. Deletes all records in `fees` associated with any enrollment belonging to `email`.
  2. Deletes all `enrollments` for `email`.
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Student deleted successfully. Removed 2 fee record(s) and 1 enrollment record(s)."
  }
  ```
- **Error Response (404 Not Found)**: `{"message": "Student not found"}`

---

### 3.3 Courses

#### `GET /api/courses`
- **Auth**: Public
- **Query Parameters**:
  - `search` (optional string): Filters title, description, or short_description.
  - `level` (optional enum: `beginner`, `intermediate`, `advanced`, `expert`).
  - `page` (optional integer, default: `1`).
  - `limit` (optional integer, default: `20`).
- **Success Response (200 OK)**:
  ```json
  {
    "courses": [
      {
        "id": 1,
        "title": "Graphic Design Masterclass",
        "slug": "graphic-design-masterclass",
        "description": "Comprehensive graphic design training...",
        "short_description": "Learn Photoshop, Illustrator...",
        "fee": 12000.00,
        "original_fee": 15000.00,
        "duration": "2 Months",
        "level": "beginner",
        "category": "design",
        "schedule_type": "morning",
        "status": "active",
        "featured": 1,
        "instructor_name": "Sir Rashid",
        "created_at": "2026-01-10T00:00:00.000Z",
        "published_at": "2026-01-10T00:00:00.000Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 2,
      "total_items": 25,
      "items_per_page": 20
    }
  }
  ```

#### `GET /api/courses/{id}`
- **Auth**: Public
- **Success Response (200 OK)**: Course object.
- **Error Response (404 Not Found)**: `{"message": "Course not found"}`

#### `POST /api/courses`
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "title": "Flutter Mobile App Development",
    "slug": "flutter-mobile-app-development",
    "description": "Build cross-platform mobile apps for iOS and Android.",
    "short_description": "Cross-platform mobile apps with Dart & Flutter.",
    "fee": 18000.00,
    "original_fee": 22000.00,
    "duration": "3 Months",
    "level": "intermediate",
    "instructor_name": "Engr. Salman"
  }
  ```
- **Validation**: `title`, `slug`, `description`, `fee`, `duration`, `level` are required.
- **Success Response (201 Created)**:
  ```json
  {
    "message": "Course created successfully",
    "course_id": 6
  }
  ```

#### `PUT /api/courses/{id}`
- **Auth**: Admin
- **Request Body**: Same fields as POST.
- **Success Response (200 OK)**: `{"message": "Course updated successfully"}`

#### `PATCH /api/courses/{id}/publish`
- **Auth**: Admin
- **Request Body**: `{"published": true}` or `{"published": false}`
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Course published successfully",
    "published_at": "2026-11-15T12:00:00.000Z"
  }
  ```

#### `DELETE /api/courses/{id}`
- **Auth**: Admin
- **Behavior**: Queries `enrollments` for `course_id`. If `COUNT(*) > 0`, blocks deletion.
- **Error Response (400 Bad Request)**:
  ```json
  { "message": "Cannot delete course with existing enrollments" }
  ```
- **Success Response (200 OK)**:
  ```json
  { "message": "Course deleted successfully" }
  ```

---

### 3.4 Enrollments & Applicant Workflow

#### `POST /api/enrollments` (Public Applicant Registration)
- **Auth**: Public
- **Request Body** (CamelCase accepted from landing page):
  ```json
  {
    "firstName": "Zain",
    "lastName": "Abbas",
    "fatherName": "Ghulam Abbas",
    "email": "zain@example.com",
    "phone": "03331234567",
    "cnic": "12101-9876543-1",
    "address": "Bannu City",
    "preferredSchedule": "evening",
    "preferredStartDate": "2026-12-10",
    "additionalRequirements": "Weekend lab access",
    "courseId": 2,
    "courseTitle": "English Language Proficiency"
  }
  ```
- **Validation**: `firstName`, `lastName`, `email`, `phone`, `courseId` required.
- **Logic**:
  - Concatenates `fullName = firstName + " " + lastName`.
  - Generates `enrollment_number`: `ENR-YYYYMMDD-XXXX`.
  - Sets `status = 'pending'`.
- **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Enrollment submitted successfully",
    "data": {
      "id": 22,
      "enrollment_number": "ENR-20261115-9988",
      "status": "pending"
    }
  }
  ```

#### `GET /api/enrollments`
- **Auth**: Admin / Dev Public
- **Query Parameters**: `course_id`, `status`, `batch_name`, `search`, `page`, `limit`.
- **Success Response (200 OK)**:
  ```json
  {
    "enrollments": [
      {
        "id": 22,
        "enrollment_number": "ENR-20261115-9988",
        "course_id": 2,
        "course_title": "English Language Proficiency",
        "course_fee": 8000.00,
        "course_duration": "2 Months",
        "course_level": "beginner",
        "full_name": "Zain Abbas",
        "father_name": "Ghulam Abbas",
        "email": "zain@example.com",
        "phone": "03331234567",
        "cnic_no": "12101-9876543-1",
        "address": "Bannu City",
        "preferred_schedule": "evening",
        "status": "pending",
        "created_at": "2026-11-15T12:00:00.000Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 3,
      "total_items": 22,
      "items_per_page": 10
    }
  }
  ```

#### `GET /api/enrollments/{id}`
- **Auth**: Admin / Dev Public
- **Success Response (200 OK)**: Single enrollment object with course metadata.

#### `PUT /api/enrollments/{id}` (Admin Metadata Update)
- **Auth**: Admin
- **Request Body**: Can update `batch_name`, `starting_date`, `emergency_contact`, `admission_date`, `status`, `first_name`, `last_name`, `father_name`, `phone`, `address`.
- **Success Response (200 OK)**: `{"message": "Enrollment updated successfully"}`

#### `PUT /api/enrollments/{id}/enroll` (Atomic Enrollment + Initial Fee Payment)
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "batch_name": "Batch-English-2026",
    "emergency_contact": "03339998877",
    "admission_date": "2026-11-15",
    "status": "enrolled",
    "course_id": 2,
    "total_fee": 8000,
    "discount": 1000,
    "initial_fee": 3500,
    "payment_method": "cash",
    "notes": "First installment paid at counter"
  }
  ```
- **Business Logic & Invariants**:
  1. Executes inside a database transaction (`DB::transaction`).
  2. If `course_id` is missing, retrieves it from the enrollment.
  3. If `total_fee` is missing, retrieves `courses.fee`.
  4. Validates: `discount >= 0` and `discount <= total_fee`.
  5. Calculates `net_total = total_fee - discount`.
  6. Calculates `remaining_fee = max(0, total_fee - discount - initial_fee)`.
  7. Evaluates `payment_status`:
     - If `remaining_fee <= 0` -> `'paid'`
     - Else if `initial_fee > 0` -> `'partial'`
     - Else -> `'pending'`
  8. Updates enrollment: `batch_name`, `emergency_contact`, `admission_date`, `status = 'enrolled'`.
  9. Inserts record into `fees` table with initial payment, total_fee, discount, remaining_fee, and payment_status.
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Applicant enrolled successfully",
    "payment_status": "partial",
    "discount": 1000,
    "remaining_fee": 3500,
    "total_fee": 8000
  }
  ```

#### `PUT /api/enrollments/{id}/toggle-status` (Status Progression)
- **Auth**: Admin
- **Behavior**: Cyclically advances student lifecycle state:
  - If current status is `'enrolled'` -> changes to `'completed'`
  - If current status is `'completed'` -> changes to `'certificate_issued'`
  - If current status is `'certificate_issued'` -> resets to `'enrolled'`
  - Fallback -> `'enrolled'`
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Enrollment status changed from enrolled to completed",
    "status": "completed",
    "affectedRows": 1
  }
  ```

#### `DELETE /api/enrollments/{id}`
- **Auth**: Admin
- **Behavior**: Deletes all fees associated with `id`, then deletes the enrollment row.
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Enrollment deleted successfully. Removed 2 fee record(s)."
  }
  ```

---

### 3.5 Fees & Payment Management

#### `GET /api/fees`
- **Auth**: Admin / Dev Public
- **Query Parameters**: `enrollment_id`, `course_id`, `payment_status`, `cnic_no`, `page`, `limit`.
- **Joins**: `enrollments e ON f.enrollment_id = e.id`, `courses c ON f.course_id = c.id`.
- **Success Response (200 OK)**:
  ```json
  {
    "fees": [
      {
        "id": 10,
        "enrollment_id": 22,
        "course_id": 2,
        "amount_paid": 3500.00,
        "payment_date": "2026-11-15",
        "payment_method": "cash",
        "notes": "First installment",
        "total_fee": 8000.00,
        "discount": 1000.00,
        "remaining_fee": 3500.00,
        "payment_status": "partial",
        "created_at": "2026-11-15T12:05:00.000Z",
        "enrollment_number": "ENR-20261115-9988",
        "student_name": "Zain Abbas",
        "student_email": "zain@example.com",
        "phone": "03331234567",
        "cnic_no": "12101-9876543-1",
        "course_title": "English Language Proficiency",
        "course_fee": 8000.00
      }
    ],
    "pagination": { ... }
  }
  ```

#### `GET /api/fees/enrollment/{enrollment_id}`
- **Auth**: Admin / Dev Public
- **Success Response (200 OK)**:
  ```json
  {
    "fees": [ ...payment installments ordered by created_at DESC... ]
  }
  ```

#### `POST /api/fees` (Record Additional Installment)
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "enrollment_id": 22,
    "amount_paid": 3500,
    "payment_method": "easypaisa",
    "payment_date": "2026-11-20",
    "notes": "Second & final installment"
  }
  ```
- **Calculation Logic**:
  1. Finds existing baseline from first fee record: `SELECT course_id, total_fee, discount FROM fees WHERE enrollment_id = ? ORDER BY id ASC LIMIT 1`.
  2. Computes existing total paid: `SELECT COALESCE(SUM(amount_paid), 0) FROM fees WHERE enrollment_id = ?`.
  3. `new_total_paid = existing_total_paid + amount_paid`.
  4. `calculated_remaining_fee = max(0, total_fee - discount - new_total_paid)`.
  5. Determines `payment_status`:
     - If `calculated_remaining_fee <= 0` -> `'paid'`
     - Else if `new_total_paid > 0` -> `'partial'`
     - Else -> `'pending'`
  6. Inserts new fee record with the updated `remaining_fee` and `payment_status`.
- **Success Response (201 Created)**:
  ```json
  {
    "message": "Fee payment recorded successfully",
    "fee_id": 11,
    "payment_status": "paid",
    "remaining_fee": 0,
    "discount": 1000
  }
  ```

#### `PUT /api/fees/{id}`
- **Auth**: Admin
- **Request Body**: `{ amount_paid, payment_method, notes, total_fee, remaining_fee }`
- **Logic**: Recalculates `payment_status = remaining_fee <= 0 ? 'paid' : (amount_paid > 0 ? 'partial' : 'pending')`.
- **Success Response (200 OK)**: `{"message": "Fee payment updated successfully", "payment_status": "...", "remaining_fee": ...}`

#### `DELETE /api/fees/{id}`
- **Auth**: Admin
- **Success Response (200 OK)**: `{"message": "Fee payment deleted successfully"}`

---

### 3.6 Exam Results

#### `GET /api/results`
- **Auth**: Admin / Dev Public
- **Query Parameters**: `student_id`, `course_id`, `page`, `limit`.
- **Success Response (200 OK)**: Results list joined with student enrollment details and course title.

#### `POST /api/results`
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "student_id": 22,
    "course_id": 2,
    "marks_obtained": 88.50,
    "total_marks": 100.00,
    "grade": "A",
    "remarks": "Excellent spoken and written skills",
    "exam_date": "2026-11-14"
  }
  ```
- **Validation**: `student_id`, `course_id`, `marks_obtained`, `total_marks` required.
- **Success Response (201 Created)**:
  ```json
  {
    "message": "Result created successfully",
    "result_id": 4
  }
  ```

#### `PUT /api/results/{id}`
- **Auth**: Admin
- **Request Body**: `{ marks_obtained, total_marks, grade, remarks, exam_date }`
- **Success Response (200 OK)**: `{"message": "Result updated successfully"}`

#### `DELETE /api/results/{id}`
- **Auth**: Admin
- **Success Response (200 OK)**: `{"message": "Result deleted successfully"}`

---

### 3.7 Certificate Generation & Verification

#### `GET /api/certificates` (Eligible Completed Enrollments)
- **Auth**: Admin / Dev Public
- **Query Parameters**: `student_id`, `course_id`, `search`, `cnic`, `page`, `limit`.
- **Filter**: Strictly queries `WHERE enrollments.status = 'completed'`.
- **Success Response (200 OK)**:
  ```json
  {
    "certificates": [
      {
        "enrollment_id": 22,
        "enrollment_number": "ENR-20261115-9988",
        "student_name": "Zain Abbas",
        "father_name": "Ghulam Abbas",
        "email": "zain@example.com",
        "phone": "03331234567",
        "cnic_no": "12101-9876543-1",
        "admission_date": "2026-11-15",
        "status": "completed",
        "enrollment_date": "2026-11-15T12:00:00.000Z",
        "course_id": 2,
        "course_title": "English Language Proficiency",
        "course_duration": "2 Months",
        "course_fee": 8000.00
      }
    ],
    "pagination": { ... }
  }
  ```

#### `GET /api/certificates/generated` (Issued Certificates Log)
- **Auth**: Admin / Dev Public
- **Query Parameters**: `student_name`, `course_title`, `course_id`, `search`, `cnic`, `page`, `limit`.
- **Success Response (200 OK)**:
  ```json
  {
    "certificates": [
      {
        "certificate_id": 5,
        "certificate_number": "CERT-20261115-7766",
        "issued_date": "2026-11-15T12:30:00.000Z",
        "status": "downloaded",
        "remarks": "Certificate created successfully",
        "student_name": "Zain Abbas",
        "father_name": "Ghulam Abbas",
        "enrollment_number": "ENR-20261115-9988",
        "cnic_no": "12101-9876543-1",
        "course_id": 2,
        "course_title": "English Language Proficiency"
      }
    ],
    "pagination": { ... }
  }
  ```

#### `POST /api/certificates/generate`
- **Auth**: Admin
- **Request Body**: `{"enrollment_id": 22}`
- **Validation**:
  - `enrollment_id` required.
  - Enrollment must have `status = 'completed'`. If not -> `400 Bad Request` (`{"message": "Enrollment not found or not completed"}`).
  - Certificate must not already exist for this `enrollment_id`. If exists -> `400 Bad Request` (`{"message": "Certificate already exists for this enrollment"}`).
- **Logic**:
  - Generates certificate number: `CERT-YYYYMMDD-XXXX`.
  - Inserts row into `certificates` table: `status = 'generated'`, `issued_date = NOW()`.
  - Constructs download URL: `${APP_URL}/api/certificates/download/CERT-YYYYMMDD-XXXX.pdf`.
- **Success Response (201 Created)**:
  ```json
  {
    "message": "Certificate generated successfully",
    "certificate_id": 5,
    "certificate_number": "CERT-20261115-7766",
    "student_name": "Zain Abbas",
    "father_name": "Ghulam Abbas",
    "course_title": "English Language Proficiency",
    "enrollment_number": "ENR-20261115-9988",
    "issued_date": "2026-11-15",
    "download_url": "http://localhost:5000/api/certificates/download/CERT-20261115-7766.pdf",
    "email": {
      "sent": false,
      "message": "TEMP DISABLED FOR DEVELOPMENT",
      "recipient": null
    }
  }
  ```

#### `GET /api/certificates/download/{fileName}` (PDF Streaming)
- **Auth**: Public
- **Route Param**: `fileName` (e.g. `CERT-20261115-7766.pdf` or `ENR-20261115-9988.pdf`)
- **Lookup Sequence**:
  1. Searches `certificates` table by `certificate_number = fileName (without .pdf)`.
  2. Fallback: If not found, searches `enrollments` table where `enrollment_number = fileName (without .pdf)` AND `status = 'completed'`. If found, automatically generates a new certificate record on-the-fly.
  3. If still not found -> `404 Not Found` (`{"message": "Certificate data not found. Please generate the certificate first."}`).
- **PDF Generation & Rendering Engine**:
  - Output page: A4 Portrait (`595.28 x 841.89 pt`).
  - Base Image: `certificate template/certificate.jpeg` (`2480 x 3508 px`).
  - Coordinate Mapping: Normalizes 2480 x 3508 pixel dimensions to PDF page coordinates:
    - `certificateNumber`: X: `1113 / 2480`, Width: `(1614 - 1113) / 2480`, Y: `1082 / 3508`, Font: Helvetica (7-9 pt), Left align.
    - `enrollmentNumber`: X: `1113 / 2480`, Width: `(1614 - 1113) / 2480`, Y: `1252 / 3508`, Font: Helvetica (7-9 pt), Left align.
    - `studentName`: X: `631 / 2480`, Width: `(1402 - 631) / 2480`, Y: `1677 / 3508`, Font: Helvetica-Bold (9-15 pt), Left align.
    - `fatherName`: X: `1628 / 2480`, Width: `(2411 - 1628) / 2480`, Y: `1677 / 3508`, Font: Helvetica-Bold (9-15 pt), Center align.
    - `courseTitle`: Text: `"{course_title} course"`, X: `725 / 2480`, Width: `(2411 - 725) / 2480`, Y: `1979 / 3508`, Font: Helvetica-Bold (11-20 pt), Center align.
    - `issueDate`: Format: `DD/MM/YYYY`, X: `1029 / 2480`, Width: `(1345 - 1029) / 2480`, Y: `2911 / 3508`, Font: Helvetica (8-11 pt), Left align.
    - `qrCode`: Target URL: `https://globalacademy.com.pk/verify/{enrollment_number}`, X: `1455 / 2480`, Y: `2925 / 3508`, Size: `250 / 2480` of page width.
  - Updates status in database: `UPDATE certificates SET status = 'downloaded' WHERE certificate_number = ?`.
  - HTTP Headers:
    - `Content-Type: application/pdf`
    - `Content-Disposition: attachment; filename="{fileName}"`

#### `GET /api/certificates/register/{enrollment_number}` (QR Code Scan Target)
- **Auth**: Public
- **Route Param**: `enrollment_number`
- **Success Response (200 OK)**:
  ```json
  {
    "message": "Certificate verified successfully",
    "valid": true,
    "certificate": {
      "certificate_number": "CERT-20261115-7766",
      "issued_date": "2026-11-15T12:30:00.000Z",
      "status": "downloaded",
      "student": {
        "enrollment_number": "ENR-20261115-9988",
        "full_name": "Zain Abbas",
        "father_name": "Ghulam Abbas",
        "email": "zain@example.com",
        "phone": "03331234567",
        "cnic_no": "12101-9876543-1"
      },
      "course": {
        "title": "English Language Proficiency",
        "duration": "2 Months"
      }
    }
  }
  ```
- **Error Response (404 Not Found)**:
  ```json
  {
    "message": "Certificate not found for this enrollment number",
    "valid": false
  }
  ```

---

### 3.8 Public Student Verification

#### `GET /api/verify/{enrollmentNumber}`
- **Auth**: Public
- **Route Param**: `enrollmentNumber`
- **Query Filter**: Enrollment must exist and `status != 'pending'`.
- **Status Classification**:
  - `isVerified = ['enrolled', 'completed', 'certificate_issued'].includes(studentData.status)`
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "verified": true,
    "data": {
      "name": "Zain Abbas",
      "father": "Ghulam Abbas",
      "enrollmentNumber": "ENR-20261115-9988",
      "course": "English Language Proficiency",
      "status": "Verified",
      "admissionDate": "2026-11-15",
      "batchName": "Batch-English-2026",
      "courseDuration": "2 Months",
      "courseLevel": "beginner"
    }
  }
  ```
- **Error Response (404 Not Found)**:
  ```json
  {
    "success": false,
    "message": "Student not found or enrollment is pending"
  }
  ```

---

### 3.9 Dashboard Analytics

#### `GET /api/dashboard/stats`
- **Auth**: Admin / Dev Public
- **Execution**: Computes 9 aggregated datasets in a single response payload:
  1. `enrollmentStatus`: Total applications, pending count, active enrolled count, completed count, cancelled count.
  2. `enrollmentsPerCourse`: Top 10 courses by enrollment volume, with status breakdown per course.
  3. `monthlyTrend`: Last 6 months of metrics (monthly applications, enrollments, completions).
  4. `feeStats`: Total fee collected, fully paid student count, partially paid count, unpaid count.
  5. `feePerCourse`: Top 8 courses with collected vs expected tuition revenue.
  6. `paymentMethods`: Payment channel breakdown (`cash`, `easypaisa`, `jazzcash`, `bank_transfer`, `card`) with counts and sum of amounts.
  7. `scheduleDistribution`: Applications categorized by preferred study shift (`morning`, `evening`, `weekend`, `second`, `flexible`).
  8. `certificateStats`: Total certificates generated vs downloaded.
  9. `recentAdmissions`: New student registrations within the trailing 30 days per course (top 6).
- **Success Response (200 OK)**:
  ```json
  {
    "enrollmentStatus": {
      "total": 145,
      "pending": 20,
      "enrolled": 85,
      "completed": 35,
      "cancelled": 5
    },
    "enrollmentsPerCourse": [
      {
        "course": "Full Stack Web Development",
        "total": 45,
        "pending": 5,
        "enrolled": 30,
        "completed": 10
      }
    ],
    "monthlyTrend": [
      {
        "month": "Jun 2026",
        "month_key": "2026-06",
        "applications": 22,
        "enrollments": 18,
        "completions": 5
      }
    ],
    "feeStats": {
      "total_collected": 450000.00,
      "fully_paid": 60,
      "partial": 20,
      "unpaid": 5
    },
    "feePerCourse": [
      {
        "course": "Full Stack Web Development",
        "collected": 220000.00,
        "expected": 300000.00
      }
    ],
    "paymentMethods": [
      {
        "payment_method": "cash",
        "count": 55,
        "total": 310000.00
      },
      {
        "payment_method": "easypaisa",
        "count": 25,
        "total": 140000.00
      }
    ],
    "scheduleDistribution": [
      {
        "schedule": "morning",
        "count": 65
      },
      {
        "schedule": "evening",
        "count": 55
      }
    ],
    "certificateStats": {
      "total_generated": 35,
      "downloaded": 28
    },
    "recentAdmissions": [
      {
        "course": "Full Stack Web Development",
        "count": 14
      }
    ]
  }
  ```

---

## 4. Key Business Logic Rules & Invariants

```mermaid
stateDiagram-v2
    [*] --> Pending : Public Applicant Form (POST /api/enrollments)
    Pending --> Enrolled : Admin Admits & Enrolls (PUT /api/enrollments/{id}/enroll)\n[Records Initial Fee]
    Enrolled --> Completed : Toggle Status (PUT /api/enrollments/{id}/toggle-status)
    Completed --> Certificate_Issued : Toggle Status (or Generate Certificate)
    Certificate_Issued --> Enrolled : Toggle Status (Cycle Reset)
    
    state Enrolled {
      [*] --> Partial : Paid < Total - Discount
      [*] --> Paid : Paid == Total - Discount
      Partial --> Paid : Successive Installments (POST /api/fees)
    }

    state Completed {
      [*] --> EligibleForCert : Status = 'completed'
      EligibleForCert --> Generated : POST /api/certificates/generate
      Generated --> Downloaded : GET /api/certificates/download/{file}
    }
```

### 4.1 Number Formatting & Sequence Generation
- **Enrollment Number Format**: `ENR-YYYYMMDD-XXXX`
  - Example: `ENR-20261115-4321` (where XXXX is the 4-digit slice of current timestamp).
- **Certificate Number Format**: `CERT-YYYYMMDD-XXXX`
  - Example: `CERT-20261115-7766`.
- **Uniqueness**: Both numbers are strictly unique across the system (`UNIQUE` indexes in MySQL).

### 4.2 Financial & Installment Rules
1. **Fee Record Inheritance**:
   - The first fee record created upon enrollment establishes the `course_id`, `total_fee`, and granted `discount`.
   - Subsequent installment payments look up this initial baseline to calculate remaining fees dynamically.
2. **Formula**:
   $$\text{Remaining Fee} = \max(0, \text{Total Fee} - \text{Discount} - \sum \text{Amount Paid})$$
3. **Status Transitions**:
   - `paid`: when $\text{Remaining Fee} \le 0$
   - `partial`: when $\text{Remaining Fee} > 0$ and $\sum \text{Amount Paid} > 0$
   - `pending`: when $\sum \text{Amount Paid} = 0$
4. **Validation Guardrails**:
   - $\text{Discount} \ge 0$
   - $\text{Discount} \le \text{Total Fee}$
   - $\text{Amount Paid} \le (\text{Total Fee} - \text{Discount})$

### 4.3 Certificate Issuance & Security
1. **Completion Check**:
   - Certificates cannot be generated for an applicant in `pending` or `enrolled` status; status must be `'completed'`.
2. **One-to-One Guarantee**:
   - Only one active certificate record per enrollment ID. Attempting duplicate generation returns `400 Bad Request`.
3. **Public QR Code Link**:
   - Embeds URL `https://globalacademy.com.pk/verify/{enrollment_number}` in a high-density error-corrected QR code on the certificate.
4. **Auto-Download Progression**:
   - Triggering the PDF binary download changes the certificate's status from `'generated'` to `'downloaded'`.

---

## 5. Laravel 11/12 Implementation Plan

### 5.1 Route Mapping in `management-system/backend/routes/api.php`
```php
<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\EnrollmentController;
use App\Http\Controllers\FeeController;
use App\Http\Controllers\ResultController;
use App\Http\Controllers\CertificateController;
use App\Http\Controllers\VerificationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmailController;
use App\Http\Controllers\HealthController;

// Public Health Check
Route::get('/health', [HealthController::class, 'check']);

// Public & Student Verification
Route::get('/verify/{enrollmentNumber}', [VerificationController::class, 'verifyStudent']);

// Certificate Download & QR Verification
Route::get('/certificates/download/{fileName}', [CertificateController::class, 'download']);
Route::get('/certificates/register/{enrollment_number}', [CertificateController::class, 'verifyCertificate']);

// Public Course Catalog
Route::get('/courses', [CourseController::class, 'index']);
Route::get('/courses/{id}', [CourseController::class, 'show']);

// Public Enrollment / Applicant Submission
Route::post('/enrollments', [EnrollmentController::class, 'store']);
Route::post('/students', [StudentController::class, 'store']);

// Authentication Routes
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/signup', [AuthController::class, 'signup']);
    Route::get('/verify', [AuthController::class, 'verify'])->middleware('auth:sanctum');
});

// Admin Protected & Development Routes
// (Wrap in auth:sanctum in production, accessible in dev per React frontend expectations)
Route::group([], function () {
    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Students
    Route::get('/students/stats/overview', [StudentController::class, 'stats']);
    Route::get('/students', [StudentController::class, 'index']);
    Route::get('/students/{cnic}', [StudentController::class, 'showByCnic'])->where('cnic', '[0-9]{5}-[0-9]{7}-[0-9]{1}');
    Route::get('/students/{email}/enrollments', [StudentController::class, 'enrollmentsByEmail'])->where('email', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}');
    Route::put('/students/{email}', [StudentController::class, 'updateByEmail'])->where('email', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}');
    Route::put('/students/{id}', [StudentController::class, 'updateById'])->whereNumber('id');
    Route::delete('/students/{email}', [StudentController::class, 'destroyByEmail'])->where('email', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}');

    // Courses Admin
    Route::post('/courses', [CourseController::class, 'store']);
    Route::put('/courses/{id}', [CourseController::class, 'update']);
    Route::patch('/courses/{id}/publish', [CourseController::class, 'togglePublish']);
    Route::delete('/courses/{id}', [CourseController::class, 'destroy']);

    // Enrollments Admin
    Route::get('/enrollments/stats/overview', [EnrollmentController::class, 'stats']);
    Route::get('/enrollments', [EnrollmentController::class, 'index']);
    Route::get('/enrollments/{id}', [EnrollmentController::class, 'show']);
    Route::put('/enrollments/{id}', [EnrollmentController::class, 'update']);
    Route::put('/enrollments/{id}/enroll', [EnrollmentController::class, 'enroll']);
    Route::put('/enrollments/{id}/toggle-status', [EnrollmentController::class, 'toggleStatus']);
    Route::delete('/enrollments/{id}', [EnrollmentController::class, 'destroy']);

    // Fees Admin
    Route::get('/fees', [FeeController::class, 'index']);
    Route::get('/fees/enrollment/{enrollment_id}', [FeeController::class, 'byEnrollment']);
    Route::post('/fees', [FeeController::class, 'store']);
    Route::put('/fees/{id}', [FeeController::class, 'update']);
    Route::delete('/fees/{id}', [FeeController::class, 'destroy']);

    // Results Admin
    Route::get('/results', [ResultController::class, 'index']);
    Route::get('/results/{id}', [ResultController::class, 'show']);
    Route::post('/results', [ResultController::class, 'store']);
    Route::put('/results/{id}', [ResultController::class, 'update']);
    Route::delete('/results/{id}', [ResultController::class, 'destroy']);

    // Certificates Admin
    Route::get('/certificates', [CertificateController::class, 'index']);
    Route::get('/certificates/generated', [CertificateController::class, 'generated']);
    Route::post('/certificates/generate', [CertificateController::class, 'generate']);
    Route::post('/certificates', [CertificateController::class, 'store']);
    Route::put('/certificates/{id}', [CertificateController::class, 'update']);
    Route::delete('/certificates/{id}', [CertificateController::class, 'destroy']);
    Route::get('/certificates/{id}', [CertificateController::class, 'show']);

    // Email Test
    Route::post('/email/test', [EmailController::class, 'sendTest']);
});
```

### 5.2 Disambiguation of Express Routes in Laravel
In the Express application:
- `router.put('/:email', ...)` and `router.put('/:id', ...)` were defined sequentially on `/api/students`, causing possible route collision when an ID was submitted as a parameter.
- In Laravel, route constraints using regex `->where('email', '...')` and `->whereNumber('id')` cleanly decouple email-based updates from ID-based updates, ensuring 100% backward compatibility with both the frontend applicant forms and student detail management.

---

## 6. Verification Checklist for Parity

- [x] All 43 routes from Express backend fully inventoried.
- [x] Query parameters, request payloads, and status codes explicitly matched.
- [x] Student status progression lifecycle documented (`pending` -> `enrolled` -> `completed` -> `certificate_issued`).
- [x] Fee calculations and installment balancing formulas matched.
- [x] Certificate PDF layout proportions, fonts, coordinates, and QR generation fully documented.
- [x] Public verification endpoint (`/api/verify/{enrollmentNumber}`) specs documented.
- [x] Comprehensive 9-metric dashboard query structure mapped.
- [x] Target Laravel route blueprint designed with parameter constraints to prevent collision.
