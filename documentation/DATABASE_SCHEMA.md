# Database Schema

Database engine: MySQL.

Schema is initialized in `backend/config/initDatabase.js` when the backend starts.

## Tables

## `admins`
Admin users for login.

| Field | Type | Notes |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | Primary key |
| `username` | VARCHAR(100) UNIQUE | Login username |
| `email` | VARCHAR(255) UNIQUE | Admin email |
| `password` | VARCHAR(255) | Bcrypt hash |
| `role` | ENUM('admin','super_admin') | Defaults to `admin` |
| `created_at` | TIMESTAMP | Auto |
| `updated_at` | TIMESTAMP | Auto update |

Default seeded admin:
- Username: `admin`
- Password: `admin123`
- Role: `super_admin`

## `courses`
Course catalog.

| Field | Type | Notes |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | Primary key |
| `title` | VARCHAR(255) | Required |
| `slug` | VARCHAR(255) UNIQUE | Required |
| `description` | TEXT | Required |
| `short_description` | VARCHAR(500) | Optional |
| `fee` | DECIMAL(10,2) | Required |
| `original_fee` | DECIMAL(10,2) | Optional |
| `duration` | VARCHAR(100) | Required |
| `level` | ENUM('beginner','intermediate','advanced','expert') | Required |
| `category` | VARCHAR(100) | Required by schema, but some create routes do not provide it |
| `schedule_type` | ENUM('morning','evening','weekend','flexible') | Required by schema, but some create routes do not provide it |
| `status` | ENUM('active','inactive','draft') | Defaults to `draft` |
| `featured` | BOOLEAN | Defaults false |
| `instructor_name` | VARCHAR(255) | Optional |
| `instructor_id` | INT | Optional |
| `published_at` | TIMESTAMP NULL | Set by publish route |

Indexes: slug, category, level, status, featured, instructor.

## `enrollments`
Represents both pending applicants and enrolled students.

| Field | Type | Notes |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | Primary key |
| `enrollment_number` | VARCHAR(20) UNIQUE | Generated like `ENR-YYYYMMDD-1234` |
| `course_id` | INT FK | References `courses(id)` |
| `course_title` | VARCHAR(255) | Denormalized course title |
| `first_name`, `last_name` | VARCHAR(100) | Used by public enrollment route |
| `full_name` | VARCHAR(200) | Used by admin UI |
| `father_name` | VARCHAR(200) | Student guardian/father |
| `cnic_no` | VARCHAR(20) | Student identity |
| `email` | VARCHAR(255) | Required |
| `phone` | VARCHAR(20) | Required |
| `address` | TEXT | Optional |
| `preferred_schedule` | ENUM('morning','second','evening','weekend') | Optional |
| `preferred_start_date` | DATE | Optional |
| `additional_requirements` | TEXT | Optional |
| `batch_name` | VARCHAR(100) | Filled on enrollment |
| `starting_date` | DATE | Optional |
| `emergency_contact` | VARCHAR(20) | Optional |
| `admission_date` | DATE | Defaults current date |
| `status` | ENUM('pending','enrolled','completed','cancelled') | Defaults `pending` |

Relationships:
- `course_id -> courses.id`
- Referenced by `fees`, `results`, and `certificates`.

Important mismatch:
- Code references `certificate_issued`, but the schema enum does not include it.

## `fees`
Fee payment ledger.

| Field | Type | Notes |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | Primary key |
| `enrollment_id` | INT FK | References `enrollments(id)` |
| `course_id` | INT FK | References `courses(id)` |
| `amount_paid` | DECIMAL(10,2) | Payment amount |
| `payment_date` | DATE | Defaults current date |
| `payment_method` | ENUM('cash','card','bank_transfer','easypaisa','jazzcash') | Defaults `cash` |
| `notes` | TEXT | Optional |
| `total_fee` | DECIMAL(10,2) | Stored total at time of payment |
| `remaining_fee` | DECIMAL(10,2) | Calculated remaining amount |
| `discount` | DECIMAL(10,2) | Defaults 0 |
| `payment_status` | ENUM('pending','partial','paid') | Payment state |
| `created_at` | TIMESTAMP | Auto |

## `results`
Student result records.

| Field | Type | Notes |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | Primary key |
| `student_id` | INT FK | References `enrollments(id)` |
| `course_id` | INT FK | References `courses(id)` |
| `marks_obtained` | DECIMAL(5,2) | Optional |
| `total_marks` | DECIMAL(5,2) | Optional |
| `grade` | VARCHAR(5) | Optional |
| `remarks` | TEXT | Optional |
| `exam_date` | DATE | Optional |

## `certificates`
Generated certificates.

| Field | Type | Notes |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | Primary key |
| `enrollment_id` | INT FK | References `enrollments(id)` |
| `certificate_number` | VARCHAR(100) UNIQUE | Generated like `CERT-YYYYMMDD-1234` |
| `issued_date` | TIMESTAMP | Defaults current timestamp |
| `status` | ENUM('generated','downloaded') | Download route updates to `downloaded` |
| `remarks` | TEXT | Optional |
| `created_at` | TIMESTAMP | Auto |

Important mismatch:
- Legacy certificate routes reference `student_id`, `course_id`, `certificate_status`, and `download_link`, which are not in this schema.

## Relationship Summary
```text
courses 1 -> many enrollments
courses 1 -> many fees
courses 1 -> many results
enrollments 1 -> many fees
enrollments 1 -> many results
enrollments 1 -> many certificates
admins independent
```
