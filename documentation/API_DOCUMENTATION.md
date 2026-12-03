# API Documentation

Base URL:
- Local backend: `http://localhost:5000/api`
- Frontend default API URL: `VITE_API_URL` or `http://localhost:5000/api`

Most endpoints return JSON with either data or `{ "message": "..." }`. Pagination responses usually include:
```json
{
  "pagination": {
    "current_page": 1,
    "total_pages": 1,
    "total_items": 0,
    "items_per_page": 10
  }
}
```

## Authentication
### `POST /auth/login`
Request:
```json
{ "username": "admin", "password": "admin123" }
```
Success:
```json
{
  "message": "Login successful",
  "token": "jwt",
  "user": { "id": 1, "username": "admin", "role": "super_admin" }
}
```
Errors: `400` missing fields, `401` invalid credentials, `500`.

### `POST /auth/signup`
Request:
```json
{ "username": "newadmin", "email": "admin@example.com", "password": "secret" }
```
Success: `201` with token and user. Errors: `400`, `409` duplicate username/email, `500`.

### `GET /auth/verify`
Requires `Authorization: Bearer <token>`.
Success:
```json
{ "valid": true, "user": { "id": 1, "username": "admin", "role": "super_admin" } }
```

## Courses
### `GET /courses`
Query: `search`, `level`, `page`, `limit`.
Returns `{ courses, pagination }`.

### `GET /courses/:id`
Returns one course or `404`.

### `POST /courses`
Request:
```json
{
  "title": "English Basics",
  "slug": "english-basics",
  "description": "Full description",
  "short_description": "Short summary",
  "fee": 12000,
  "original_fee": 15000,
  "duration": "3 months",
  "level": "beginner",
  "instructor_name": "Instructor"
}
```
Required: `title`, `slug`, `description`, `fee`, `duration`, `level`.

### `PUT /courses/:id`
Updates the same fields used for create.

### `PATCH /courses/:id/publish`
Request:
```json
{ "published": true }
```
Sets or clears `published_at`.

### `DELETE /courses/:id`
Fails with `400` if enrollments exist for the course.

## Students / Applicants
These routes mostly operate on rows in the `enrollments` table.

### `GET /students`
Query: `search`, `status`, `course_id`, `page`, `limit`.
Returns `{ students, pagination }`.

### `GET /students/:cnic`
Returns student details and all enrollments matching `cnic_no`.

### `GET /students/:email/enrollments`
Returns enrollments for an email. Note: this route currently has a SQL trailing comma issue and may fail until fixed.

### `POST /students`
Creates an enrollment/applicant row, usually with `status: "pending"`.
Request:
```json
{
  "course_id": 1,
  "full_name": "Student Name",
  "father_name": "Father Name",
  "email": "student@example.com",
  "phone": "03000000000",
  "address": "Address",
  "cnic_no": "00000-0000000-0",
  "preferred_schedule": "morning",
  "preferred_start_date": "2026-05-12",
  "additional_requirements": "",
  "status": "pending"
}
```
Returns `enrollment_id` and generated `enrollment_number`.

### `PUT /students/:email`
Updates all enrollments matching email with `full_name`, `father_name`, `phone`, `address`.

### `PUT /students/:id`
Updates an enrollment by id with course, identity, schedule, batch, admission, and status fields.

### `DELETE /students/:email`
Deletes fee records and enrollments for the email.

### `GET /students/stats/overview`
Returns totals by enrollment status.

Important: In Express, `/students/:cnic` appears before `/students/stats/overview`, so `/students/stats/overview` can be shadowed by the `:cnic` route.

## Enrollments
### `POST /enrollments`
Public-style enrollment submission using camelCase fields.
Required: `firstName`, `lastName`, `email`, `phone`, `courseId`.

### `GET /enrollments`
Query: `course_id`, `status`, `batch_name`, `search`, `page`, `limit`.
Returns `{ enrollments, pagination }`.

### `GET /enrollments/:id`
Returns enrollment with course details.

### `PUT /enrollments/:id`
Partial update for admin fields: `batch_name`, `starting_date`, `emergency_contact`, `admission_date`, `status`, `first_name`, `last_name`, `father_name`, `phone`, `address`.

### `DELETE /enrollments/:id`
Deletes fees for the enrollment, then deletes the enrollment.

### `GET /enrollments/stats/overview`
Returns status counts. Important: this route is declared after `/:id`, so it may be shadowed by `GET /enrollments/:id`.

### `PUT /enrollments/:id/enroll`
Approves/enrolls an applicant and records initial fee in a transaction.
Request:
```json
{
  "batch_name": "B-01",
  "emergency_contact": "03000000000",
  "admission_date": "2026-05-12",
  "status": "enrolled",
  "initial_fee": 5000,
  "total_fee": 12000,
  "discount": 0,
  "course_id": 1,
  "payment_method": "cash",
  "notes": "Initial payment"
}
```

### `PUT /enrollments/:id/toggle-status`
Cycles status: `enrolled -> completed -> certificate_issued -> enrolled`.
Warning: database schema currently lists `pending`, `enrolled`, `completed`, `cancelled`; `certificate_issued` is referenced in code but not in the init enum.

## Fees
### `GET /fees`
Query: `enrollment_id`, `course_id`, `payment_status`, `cnic_no`, `page`, `limit`.
Returns `{ fees, pagination }`.

### `GET /fees/enrollment/:enrollment_id`
Returns all fee records for an enrollment.

### `POST /fees`
Creates an additional payment. Requires an existing first fee row for the enrollment.
Request:
```json
{
  "enrollment_id": 1,
  "amount_paid": 1000,
  "payment_method": "cash",
  "payment_date": "2026-05-12",
  "notes": "Second payment"
}
```

### `PUT /fees/:id`
Updates payment fields and recalculates status from `remaining_fee`.

### `DELETE /fees/:id`
Deletes a fee payment.

## Results
### `GET /results`
Query: `student_id`, `course_id`, `page`, `limit`.

### `GET /results/:id`
Returns one result with student/course details.

### `POST /results`
Request:
```json
{
  "student_id": 1,
  "course_id": 1,
  "marks_obtained": 85,
  "total_marks": 100,
  "grade": "A",
  "remarks": "Good",
  "exam_date": "2026-05-12"
}
```

### `PUT /results/:id`
Updates marks, grade, remarks, and exam date.

### `DELETE /results/:id`
Deletes a result.

## Certificates
### `GET /certificates`
Query: `student_id`, `course_id`, `search`, `cnic`, `page`, `limit`.
Returns completed enrollments eligible for certificate generation.

### `GET /certificates/generated`
Query: `student_name`, `course_title`, `course_id`, `search`, `cnic`, `page`, `limit`.
Returns generated certificates.

### `POST /certificates/generate`
Request:
```json
{ "enrollment_id": 1 }
```
Creates a certificate if enrollment is completed and no certificate exists.
Email is currently disabled and returns:
```json
{ "email": { "sent": false, "message": "TEMP DISABLED FOR DEVELOPMENT" } }
```

### `GET /certificates/download/:fileName`
Downloads a generated PDF. `fileName` is usually `CERT-YYYYMMDD-1234.pdf`.

### `GET /certificates/register/:enrollment_number`
Verifies certificate by enrollment number and returns certificate/student/course data.

### Legacy certificate routes
`POST /certificates`, `PUT /certificates/:id`, `GET /certificates/:id` reference old fields such as `student_id`, `course_id`, `certificate_status`, and `download_link` that do not match the current `certificates` schema. Treat as legacy until reconciled.

## Verification
### `GET /verify/:enrollmentNumber`
Public verification endpoint. Returns student/course information for non-pending enrollments.

## Email
### `POST /email/test`
Currently disabled and returns `503`.

## Health
### `GET /health`
Mounted as `/api/health`. Returns environment and timestamp.
