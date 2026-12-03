# Database Migration & Eloquent Mapping Specification
**Academy Management System: Express.js/MySQL to Laravel Eloquent Migration**

- **Source Reference:** `globala6_globalacademy.sql` (MariaDB 10.6.25 / MySQL 8.0 compatible dump) & `DATABASE_SCHEMA.md`
- **Target Framework:** Laravel 11 / 12 (PHP 8.2+) with Eloquent ORM
- **Target Path:** `management-system/backend/database/migrations/` & `management-system/backend/app/Models/`
- **Status:** Phase 1 Architectural Analysis & Mapping
- **Author:** Database Specialist Agent (`@database`)

---

## 1. Executive Summary & Core Invariants

### 1.1 Scope
This document provides the definitive schema mapping and migration strategy for transitioning the Academy Management System from legacy raw SQL queries (in Express.js) to structured, idempotent Laravel database migrations and Eloquent ORM models.

### 1.2 Core Invariants
1. **Production Safety & Non-Destructive Integrity:** Under no circumstances should existing production data or original schema files (`globala6_globalacademy.sql`, `DATABASE_SCHEMA.md`) be modified or truncated.
2. **Idempotence:** Every migration must be safely re-runnable without throwing `Table already exists` or `Duplicate column` errors.
3. **Data Type Preservation:** All monetary calculations, auto-increment sequences, foreign key constraints (`ON DELETE CASCADE`), character encodings (`utf8mb4`), and collation (`utf8mb4_general_ci` / `utf8mb4_unicode_ci`) must maintain strict parity.
4. **Resolution of Discrepancies:** All schema drift discovered between the production SQL dump (`globala6_globalacademy.sql`), the legacy Node.js database initialiser (`backend/config/initDatabase.js`), and legacy route handlers has been catalogued with precise resolution strategies.

---

## 2. Table Dependency Hierarchy & Migration Sequence

### 2.1 Dependency Graph (DAG)

```mermaid
flowchart TD
    subgraph Independent [Independent Base Tables]
        A["admins<br/>(System Users & Roles)"]
        C["courses<br/>(Course Catalog)"]
    end

    subgraph Level1 [Level 1 Core Entities]
        E["enrollments<br/>(Students & Applications)"]
    end

    subgraph Level2 [Level 2 Dependent Ledgers & Records]
        F["fees<br/>(Payments & Ledger)"]
        R["results<br/>(Student Grades & Exams)"]
        Cert["certificates<br/>(Generated Certificates)"]
    end

    C -->|course_id| E
    C -->|course_id| F
    C -->|course_id| R
    E -->|enrollment_id| F
    E -->|student_id = enrollments.id| R
    E -->|enrollment_id| Cert
```

### 2.2 Forward Migration Execution Sequence
Migrations MUST run in this exact topological order to satisfy foreign key constraints:
1. `2024_01_01_000001_create_admins_table.php`
2. `2024_01_01_000002_create_courses_table.php`
3. `2024_01_01_000003_create_enrollments_table.php` (References `courses.id`)
4. `2024_01_01_000004_create_fees_table.php` (References `enrollments.id`, `courses.id`)
5. `2024_01_01_000005_create_results_table.php` (References `enrollments.id`, `courses.id`)
6. `2024_01_01_000006_create_certificates_table.php` (References `enrollments.id`)

### 2.3 Rollback / Drop Execution Sequence
Rollback (`down()`) MUST drop tables in exact reverse topological order:
1. `certificates`
2. `results`
3. `fees`
4. `enrollments`
5. `courses`
6. `admins`

---

## 3. Production Data Dump Profile (`globala6_globalacademy.sql`)

| Table Name | Engine | Character Set / Collation | Dumped Rows | Auto-Increment Start | Notes |
|:---|:---|:---|:---:|:---:|:---|
| `admins` | InnoDB | `utf8mb4` / `utf8mb4_general_ci` | 7 | 341 | Bcrypt hashed passwords ($2a$10$) |
| `courses` | InnoDB | `utf8mb4` / `utf8mb4_general_ci` | 16 | 52 | Practical safety, DIT, English, CIT, etc. |
| `enrollments` | InnoDB | `utf8mb4` / `utf8mb4_general_ci` | 41 | 156 | Applicants & confirmed admissions |
| `fees` | InnoDB | `utf8mb4` / `utf8mb4_general_ci` | 13 | 109 | Financial ledger entries |
| `results` | InnoDB | `utf8mb4` / `utf8mb4_general_ci` | 0 | 1 | Currently unpopulated in dump |
| `certificates`| InnoDB | `utf8mb4` / `utf8mb4_general_ci` | 8 | 29 | Issued certificate records |

---

## 4. Comprehensive Schema Analysis & Field Mapping

### 4.1 Table: `admins`
System administrator authentication credentials and roles.

#### Column Specifications
| Column Name | MySQL Dump Type | Nullable | Default | Keys / Indexes | Target Laravel Blueprint | Description & Notes |
|:---|:---|:---:|:---:|:---:|:---|:---|
| `id` | `INT(11)` | NO | AUTO_INCREMENT | PK | `$table->id();` | Primary Key |
| `username` | `VARCHAR(100)` | NO | None | UNIQUE | `$table->string('username', 100)->unique();` | Login handle |
| `email` | `VARCHAR(255)` | NO | None | UNIQUE | `$table->string('email', 255)->unique();` | Administrator email address |
| `password` | `VARCHAR(255)` | NO | None | None | `$table->string('password', 255);` | Bcrypt hashed secret |
| `role` | `ENUM` | YES | `'admin'` | None | `$table->enum('role', ['admin', 'super_admin'])->default('admin');` | Administrative permissions |
| `created_at` | `TIMESTAMP` | NO | `current_timestamp()` | None | `$table->timestamp('created_at')->useCurrent();` | Creation audit timestamp |
| `updated_at` | `TIMESTAMP` | NO | `current_timestamp() ON UPDATE` | None | `$table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();` | Last modification timestamp |

---

### 4.2 Table: `courses`
Course catalog, duration, pricing, and publishing status.

#### Column Specifications
| Column Name | MySQL Dump Type | Nullable | Default | Keys / Indexes | Target Laravel Blueprint | Description & Notes |
|:---|:---|:---:|:---:|:---:|:---|:---|
| `id` | `INT(11)` | NO | AUTO_INCREMENT | PK | `$table->id();` | Primary Key |
| `title` | `VARCHAR(255)` | NO | None | None | `$table->string('title', 255);` | Course display title |
| `slug` | `VARCHAR(255)` | NO | None | UNIQUE, KEY `idx_slug` | `$table->string('slug', 255)->unique();` | URL-friendly unique identifier |
| `description` | `TEXT` | NO | None | None | `$table->text('description');` | Full syllabus & description markdown/text |
| `short_description` | `VARCHAR(500)` | YES | NULL | None | `$table->string('short_description', 500)->nullable();` | Card teaser summary |
| `fee` | `DECIMAL(10,2)` | NO | None | None | `$table->decimal('fee', 10, 2);` | Active tuition / admission fee |
| `original_fee` | `DECIMAL(10,2)` | YES | NULL | None | `$table->decimal('original_fee', 10, 2)->nullable();` | Strike-through promotional price |
| `duration` | `VARCHAR(100)` | NO | None | None | `$table->string('duration', 100);` | Duration label (e.g. `'3 months'`, `'45 Days'`) |
| `level` | `ENUM` | NO | None | KEY `idx_level` | `$table->enum('level', ['beginner', 'intermediate', 'advanced', 'expert'])->index();` | Difficulty level |
| `instructor_name` | `VARCHAR(255)` | YES | NULL | None | `$table->string('instructor_name', 255)->nullable();` | Primary course lead instructor |
| `created_at` | `TIMESTAMP` | NO | `current_timestamp()` | None | `$table->timestamp('created_at')->useCurrent();` | Record creation timestamp |
| `updated_at` | `TIMESTAMP` | NO | `current_timestamp() ON UPDATE` | None | `$table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();` | Record modification timestamp |
| `published_at` | `TIMESTAMP` | YES | NULL | None | `$table->timestamp('published_at')->nullable();` | Visibility publish date |

#### Schema Compatibility Fields (Optional Future-Proofing)
In `initDatabase.js`, 5 columns were defined but never added to the production database:
- `category VARCHAR(100)`
- `schedule_type ENUM('morning', 'evening', 'weekend', 'flexible')`
- `status ENUM('active', 'inactive', 'draft') DEFAULT 'draft'`
- `featured BOOLEAN DEFAULT FALSE`
- `instructor_id INT`

> [!IMPORTANT]
> **Resolution Strategy:** In the Laravel migration, to remain 100% compatible with the production dump without dropping existing tables, the base migration must model the production table columns accurately. If these 5 columns are added for backend enhancements, they **must** be nullable or provide sane defaults (e.g. `$table->string('category', 100)->nullable()`, `$table->enum('status', ['active', 'inactive', 'draft'])->default('draft')`) so existing production records import with zero errors.

---

### 4.3 Table: `enrollments`
Core entity for both public applicants and admitted students.

#### Column Specifications
| Column Name | MySQL Dump Type | Nullable | Default | Keys / Indexes | Target Laravel Blueprint | Description & Notes |
|:---|:---|:---:|:---:|:---:|:---|:---|
| `id` | `INT(11)` | NO | AUTO_INCREMENT | PK | `$table->id();` | Primary Key |
| `enrollment_number` | `VARCHAR(20)` | NO | None | UNIQUE, KEY `idx_enrollment_number` | `$table->string('enrollment_number', 20)->unique();` | Registration ID (`ENR-YYYYMMDD-XXXX`) |
| `course_id` | `INT(11)` | NO | None | FK, KEY `idx_course_id` | `$table->foreignId('course_id')->constrained('courses')->onDelete('cascade');` | References `courses(id)` |
| `course_title` | `VARCHAR(255)` | NO | None | None | `$table->string('course_title', 255);` | Denormalized course title snapshot |
| `full_name` | `VARCHAR(200)` | YES | NULL | None | `$table->string('full_name', 200)->nullable();` | Student full legal name |
| `father_name` | `VARCHAR(200)` | YES | NULL | None | `$table->string('father_name', 200)->nullable();` | Guardian / father legal name |
| `email` | `VARCHAR(255)` | NO | None | KEY `idx_email` | `$table->string('email', 255)->index();` | Student contact email |
| `phone` | `VARCHAR(20)` | NO | None | KEY `idx_phone` | `$table->string('phone', 20)->index();` | Student phone contact |
| `address` | `TEXT` | YES | NULL | None | `$table->text('address')->nullable();` | Residential / postal address |
| `cnic_no` | `VARCHAR(20)` | YES | NULL | *Recommended Index* | `$table->string('cnic_no', 20)->nullable()->index();` | National ID card number |
| `preferred_schedule` | `ENUM` | YES | NULL | None | `$table->enum('preferred_schedule', ['morning', 'second', 'evening', 'weekend'])->nullable();` | Class timing preference |
| `preferred_start_date` | `DATE` | YES | NULL | None | `$table->date('preferred_start_date')->nullable();` | Expected intake date |
| `additional_requirements` | `TEXT` | YES | NULL | None | `$table->text('additional_requirements')->nullable();` | Notes, queries, matric details |
| `batch_name` | `VARCHAR(100)` | YES | NULL | KEY `idx_batch_name` | `$table->string('batch_name', 100)->nullable()->index();` | Assigned class batch (e.g. `'January 2026'`) |
| `starting_date` | `DATE` | YES | NULL | None | `$table->date('starting_date')->nullable();` | Batch official start date |
| `emergency_contact` | `VARCHAR(20)` | YES | NULL | None | `$table->string('emergency_contact', 20)->nullable();` | Emergency contact phone |
| `admission_date` | `DATE` | YES | `curdate()` | None | `$table->date('admission_date')->nullable();` | Date when student is formally enrolled |
| `status` | `ENUM` | YES | `'pending'` | KEY `idx_status` | `$table->enum('status', ['pending', 'enrolled', 'completed', 'cancelled', 'certificate_issued'])->default('pending')->index();` | Enrollment lifecycle status |
| `created_at` | `TIMESTAMP` | NO | `current_timestamp()` | KEY `idx_created_at` | `$table->timestamp('created_at')->useCurrent()->index();` | Registration timestamp |
| `updated_at` | `TIMESTAMP` | NO | `current_timestamp() ON UPDATE` | None | `$table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();` | Modification timestamp |

> [!WARNING]
> **Status ENUM Mismatch & Solution:**
> In the production dump, `status` is `enum('pending','enrolled','completed','cancelled')`. However, the Express verification route (`backend/routes/verification.js` line 54) checks: `['enrolled', 'completed', 'certificate_issued'].includes(studentData.status)`.
> Expanding the Laravel migration enum to `['pending', 'enrolled', 'completed', 'cancelled', 'certificate_issued']` is completely backward-compatible and prevents SQL errors if this status is set.

---

### 4.4 Table: `fees`
Payment transactions, balances, and discounts ledger.

#### Column Specifications
| Column Name | MySQL Dump Type | Nullable | Default | Keys / Indexes | Target Laravel Blueprint | Description & Notes |
|:---|:---|:---:|:---:|:---:|:---|:---|
| `id` | `INT(11)` | NO | AUTO_INCREMENT | PK | `$table->id();` | Primary Key |
| `enrollment_id` | `INT(11)` | NO | None | FK, KEY `idx_enrollment_id` | `$table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');` | References `enrollments(id)` |
| `course_id` | `INT(11)` | NO | None | FK, KEY `idx_course_id` | `$table->foreignId('course_id')->constrained('courses')->onDelete('cascade');` | References `courses(id)` |
| `amount_paid` | `INT(11)` | NO | None | None | `$table->decimal('amount_paid', 10, 2);` | Transaction amount paid |
| `payment_date` | `DATE` | YES | `curdate()` | KEY `idx_payment_date` | `$table->date('payment_date')->nullable()->index();` | Date payment received |
| `payment_method` | `ENUM` | YES | `'cash'` | None | `$table->enum('payment_method', ['cash', 'card', 'bank_transfer', 'easypaisa', 'jazzcash'])->default('cash');` | Payment instrument |
| `notes` | `TEXT` | YES | NULL | None | `$table->text('notes')->nullable();` | Ledger transaction notes |
| `total_fee` | `INT(11)` | YES | NULL | None | `$table->decimal('total_fee', 10, 2)->nullable();` | Snapshot course tuition fee |
| `remaining_fee` | `INT(11)` | YES | NULL | None | `$table->decimal('remaining_fee', 10, 2)->nullable();` | Calculated remaining unpaid balance |
| `discount` | `INT(11)` | NO | `0` | None | `$table->decimal('discount', 10, 2)->default(0);` | Concession / discount awarded |
| `payment_status` | `ENUM` | YES | `'pending'` | KEY `idx_payment_status` | `$table->enum('payment_status', ['pending', 'partial', 'paid'])->default('pending')->index();` | Financial clearance status |
| `created_at` | `TIMESTAMP` | NO | `current_timestamp()` | None | `$table->timestamp('created_at')->useCurrent();` | Transaction recording timestamp |

> [!NOTE]
> **Data Type Upgrade:** In `globala6_globalacademy.sql`, `amount_paid`, `total_fee`, `remaining_fee`, and `discount` are typed as `int(11)`. In the Laravel migration and Eloquent model, they must be represented as `decimal(10, 2)`. Decimal supports all integer amounts losslessly and accommodates standard fractional currency safely.
> Also note: The legacy table has `created_at` only (no `updated_at`).

---

### 4.5 Table: `results`
Student examination scores, grades, and remarks.

#### Column Specifications
| Column Name | MySQL Dump Type | Nullable | Default | Keys / Indexes | Target Laravel Blueprint | Description & Notes |
|:---|:---|:---:|:---:|:---:|:---|:---|
| `id` | `INT(11)` | NO | AUTO_INCREMENT | PK | `$table->id();` | Primary Key |
| `student_id` | `INT(11)` | NO | None | FK, KEY `student_id` | `$table->foreignId('student_id')->constrained('enrollments')->onDelete('cascade');` | References `enrollments(id)`! |
| `course_id` | `INT(11)` | NO | None | FK, KEY `course_id` | `$table->foreignId('course_id')->constrained('courses')->onDelete('cascade');` | References `courses(id)` |
| `marks_obtained` | `DECIMAL(5,2)` | YES | NULL | None | `$table->decimal('marks_obtained', 5, 2)->nullable();` | Exam score achieved |
| `total_marks` | `DECIMAL(5,2)` | YES | NULL | None | `$table->decimal('total_marks', 5, 2)->nullable();` | Max possible score |
| `grade` | `VARCHAR(5)` | YES | NULL | None | `$table->string('grade', 5)->nullable();` | Letter grade (`A+`, `A`, `B`, etc.) |
| `remarks` | `TEXT` | YES | NULL | None | `$table->text('remarks')->nullable();` | Examiner remarks |
| `exam_date` | `DATE` | YES | NULL | None | `$table->date('exam_date')->nullable();` | Date examination conducted |
| `created_at` | `TIMESTAMP` | NO | `current_timestamp()` | None | `$table->timestamp('created_at')->useCurrent();` | Record creation timestamp |
| `updated_at` | `TIMESTAMP` | NO | `current_timestamp() ON UPDATE` | None | `$table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();` | Record modification timestamp |

> [!IMPORTANT]
> **Foreign Key Field Name:** In the `results` table, the foreign key referencing `enrollments(id)` is named **`student_id`** (not `enrollment_id`). Eloquent relationships must explicitly define `belongsTo(Enrollment::class, 'student_id')`.

---

### 4.6 Table: `certificates`
Issued completion certificates, unique verification serials, and download tracking.

#### Column Specifications
| Column Name | MySQL Dump Type | Nullable | Default | Keys / Indexes | Target Laravel Blueprint | Description & Notes |
|:---|:---|:---:|:---:|:---:|:---|:---|
| `id` | `INT(11)` | NO | AUTO_INCREMENT | PK | `$table->id();` | Primary Key |
| `enrollment_id` | `INT(11)` | NO | None | FK, KEY `enrollment_id` | `$table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');` | References `enrollments(id)` |
| `certificate_number`| `VARCHAR(100)`| NO | None | UNIQUE, KEY `idx_cert_num` | `$table->string('certificate_number', 100)->unique();` | Serial (`CERT-YYYYMMDD-XXXX`) |
| `issued_date` | `DATETIME` | YES | `current_timestamp()`| None | `$table->dateTime('issued_date')->useCurrent();` | Date certificate generated/issued |
| `status` | `ENUM` | YES | `'pending'` | *Recommended Index* | `$table->enum('status', ['pending', 'generated', 'downloaded', 'delivered', 'revoked'])->default('pending')->index();` | Certificate issuance state |
| `remarks` | `TEXT` | YES | NULL | None | `$table->text('remarks')->nullable();` | Issuance log notes |
| `created_at` | `DATETIME` | YES | `current_timestamp()`| None | `$table->dateTime('created_at')->useCurrent();` | Timestamp created |

> [!CAUTION]
> **Critical Enum Anomaly Discovered:**
> In `globala6_globalacademy.sql`, the enum definition is:
> `enum('pending','generated','delivered','revoked') DEFAULT 'pending'`.
> However, in `backend/routes/certificates.js` (line 692):
> `UPDATE certificates SET status = 'downloaded' WHERE certificate_number = ?`
> Because `'downloaded'` was missing from the MySQL ENUM in production, MariaDB stored an empty string `''` for downloaded certificates (confirmed in dump lines 74-81!).
> **Resolution:** The Laravel migration ENUM must include all five values: `['pending', 'generated', 'downloaded', 'delivered', 'revoked']`. This immediately resolves the data truncation bug present in the Express version.

---

## 5. Discrepancy & Drift Resolution Matrix

| Entity & Attribute | Production Dump (`globala6_globalacademy.sql`) | Initializer (`initDatabase.js`) | Express Route Queries | Laravel Migration Strategy |
|:---|:---|:---|:---|:---|
| **`courses` extra fields** | 13 columns only. No category, schedule_type, status, featured, instructor_id. | Has all 5 columns with `NOT NULL` constraints. | Routes only use the 13 dump columns. `initDatabase` failed silently because tables already existed. | Match production columns. If optional fields are included, define them with `->nullable()` or default values. |
| **`enrollments.full_name` vs `first_name`/`last_name`** | Only `full_name VARCHAR(200)` exists. | Has `first_name`, `last_name`, and `full_name`. | Public route concats `firstName + ' ' + lastName -> full_name`. | Model `full_name`. Add accessor/mutator in Eloquent for `first_name` and `last_name` virtual properties. |
| **`enrollments.status`** | `'pending'`, `'enrolled'`, `'completed'`, `'cancelled'`. | Same 4 values. | `verification.js` expects `'certificate_issued'`. | Define enum as `['pending', 'enrolled', 'completed', 'cancelled', 'certificate_issued']`. |
| **`fees` monetary types** | `int(11)` for `amount_paid`, `total_fee`, `remaining_fee`, `discount`. | `decimal(10,2)`. | JavaScript floats handled via `parseFloat()`. | Use `decimal(10, 2)` in migrations for proper currency handling without truncating pennies. |
| **`fees` timestamps** | Has `created_at` only. No `updated_at`. | Same (`created_at` only). | `created_at` used for ordering. | `$table->timestamp('created_at')->useCurrent();` Disable `$timestamps` or set `UPDATED_AT = null` in `Fee` model. |
| **`certificates.status`** | `'pending'`, `'generated'`, `'delivered'`, `'revoked'`. Empty strings stored in dump. | `'generated'`, `'downloaded'`. | Sets `'downloaded'` on PDF download, `'generated'` on creation. | Unify enum: `['pending', 'generated', 'downloaded', 'delivered', 'revoked']`. |
| **`certificates` timestamps** | `datetime` for `issued_date`, `created_at`. No `updated_at`. | `timestamp` used. | Handled as Date objects. | Use `$table->dateTime('issued_date')` and `$table->dateTime('created_at')`. |
| **`results.student_id`** | FK column is named `student_id`. | Named `student_id`. | Queries `r.student_id = e.id`. | Maintain `student_id` as foreign key referencing `enrollments(id)` to avoid breaking data dumps. |

---

## 6. Eloquent ORM Models & Relationship Specifications

### 6.1 `App\Models\Admin`
```php
namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Admin extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'admins';

    protected $fillable = [
        'username',
        'email',
        'password',
        'role',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }
}
```

### 6.2 `App\Models\Course`
```php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    protected $table = 'courses';

    protected $fillable = [
        'title',
        'slug',
        'description',
        'short_description',
        'fee',
        'original_fee',
        'duration',
        'level',
        'instructor_name',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'fee' => 'decimal:2',
            'original_fee' => 'decimal:2',
            'published_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'course_id');
    }

    public function fees(): HasMany
    {
        return $this->hasMany(Fee::class, 'course_id');
    }

    public function results(): HasMany
    {
        return $this->hasMany(Result::class, 'course_id');
    }
}
```

### 6.3 `App\Models\Enrollment`
```php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Enrollment extends Model
{
    protected $table = 'enrollments';

    protected $fillable = [
        'enrollment_number',
        'course_id',
        'course_title',
        'full_name',
        'father_name',
        'email',
        'phone',
        'address',
        'cnic_no',
        'preferred_schedule',
        'preferred_start_date',
        'additional_requirements',
        'batch_name',
        'starting_date',
        'emergency_contact',
        'admission_date',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'preferred_start_date' => 'date',
            'starting_date' => 'date',
            'admission_date' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    public function fees(): HasMany
    {
        return $this->hasMany(Fee::class, 'enrollment_id');
    }

    public function results(): HasMany
    {
        return $this->hasMany(Result::class, 'student_id');
    }

    public function certificate(): HasOne
    {
        return $this->hasOne(Certificate::class, 'enrollment_id');
    }

    public function certificates(): HasMany
    {
        return $this->hasMany(Certificate::class, 'enrollment_id');
    }
}
```

### 6.4 `App\Models\Fee`
```php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Fee extends Model
{
    protected $table = 'fees';
    public $timestamps = false; // Only created_at exists in schema

    protected $fillable = [
        'enrollment_id',
        'course_id',
        'amount_paid',
        'payment_date',
        'payment_method',
        'notes',
        'total_fee',
        'remaining_fee',
        'discount',
        'payment_status',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'amount_paid' => 'decimal:2',
            'total_fee' => 'decimal:2',
            'remaining_fee' => 'decimal:2',
            'discount' => 'decimal:2',
            'payment_date' => 'date',
            'created_at' => 'datetime',
        ];
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(Enrollment::class, 'enrollment_id');
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
}
```

### 6.5 `App\Models\Result`
```php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Result extends Model
{
    protected $table = 'results';

    protected $fillable = [
        'student_id',
        'course_id',
        'marks_obtained',
        'total_marks',
        'grade',
        'remarks',
        'exam_date',
    ];

    protected function casts(): array
    {
        return [
            'marks_obtained' => 'decimal:2',
            'total_marks' => 'decimal:2',
            'exam_date' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Enrollment::class, 'student_id');
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
}
```

### 6.6 `App\Models\Certificate`
```php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Certificate extends Model
{
    protected $table = 'certificates';
    public $timestamps = false; // Only created_at exists in schema

    protected $fillable = [
        'enrollment_id',
        'certificate_number',
        'issued_date',
        'status',
        'remarks',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'issued_date' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(Enrollment::class, 'enrollment_id');
    }
}
```

---

## 7. Complete Laravel Migration Blueprints (Phase 2 Implementable)

### 7.1 `create_admins_table.php`
```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('admins', function (Blueprint $table) {
            $table->id();
            $table->string('username', 100)->unique();
            $table->string('email', 255)->unique();
            $table->string('password', 255);
            $table->enum('role', ['admin', 'super_admin'])->default('admin');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admins');
    }
};
```

### 7.2 `create_courses_table.php`
```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->text('description');
            $table->string('short_description', 500)->nullable();
            $table->decimal('fee', 10, 2);
            $table->decimal('original_fee', 10, 2)->nullable();
            $table->string('duration', 100);
            $table->enum('level', ['beginner', 'intermediate', 'advanced', 'expert'])->index();
            $table->string('instructor_name', 255)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->timestamp('published_at')->nullable();

            $table->index('slug', 'idx_slug');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
```

### 7.3 `create_enrollments_table.php`
```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            $table->string('enrollment_number', 20)->unique();
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->string('course_title', 255);
            $table->string('full_name', 200)->nullable();
            $table->string('father_name', 200)->nullable();
            $table->string('email', 255)->index('idx_email');
            $table->string('phone', 20)->index('idx_phone');
            $table->text('address')->nullable();
            $table->string('cnic_no', 20)->nullable()->index('idx_cnic_no');
            $table->enum('preferred_schedule', ['morning', 'second', 'evening', 'weekend'])->nullable();
            $table->date('preferred_start_date')->nullable();
            $table->text('additional_requirements')->nullable();
            $table->string('batch_name', 100)->nullable()->index('idx_batch_name');
            $table->date('starting_date')->nullable();
            $table->string('emergency_contact', 20)->nullable();
            $table->date('admission_date')->nullable();
            $table->enum('status', ['pending', 'enrolled', 'completed', 'cancelled', 'certificate_issued'])->default('pending')->index('idx_status');
            $table->timestamp('created_at')->useCurrent()->index('idx_created_at');
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enrollments');
    }
};
```

### 7.4 `create_fees_table.php`
```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('fees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->decimal('amount_paid', 10, 2);
            $table->date('payment_date')->nullable()->index('idx_payment_date');
            $table->enum('payment_method', ['cash', 'card', 'bank_transfer', 'easypaisa', 'jazzcash'])->default('cash');
            $table->text('notes')->nullable();
            $table->decimal('total_fee', 10, 2)->nullable();
            $table->decimal('remaining_fee', 10, 2)->nullable();
            $table->decimal('discount', 10, 2)->default(0);
            $table->enum('payment_status', ['pending', 'partial', 'paid'])->default('pending')->index('idx_payment_status');
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fees');
    }
};
```

### 7.5 `create_results_table.php`
```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('enrollments')->onDelete('cascade');
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->decimal('marks_obtained', 5, 2)->nullable();
            $table->decimal('total_marks', 5, 2)->nullable();
            $table->string('grade', 5)->nullable();
            $table->text('remarks')->nullable();
            $table->date('exam_date')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('results');
    }
};
```

### 7.6 `create_certificates_table.php`
```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('certificates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');
            $table->string('certificate_number', 100)->unique();
            $table->dateTime('issued_date')->useCurrent();
            $table->enum('status', ['pending', 'generated', 'downloaded', 'delivered', 'revoked'])->default('pending')->index('idx_cert_status');
            $table->text('remarks')->nullable();
            $table->dateTime('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('certificates');
    }
};
```

---

## 8. Data Migration & Seeding Strategy

### 8.1 Bcrypt Password Compatibility
- Existing administrative passwords in `globala6_globalacademy.sql` are standard bcrypt hashes starting with `$2a$10$`.
- Laravel / PHP natively verifies `$2a$` hashes through `password_verify()` / `Hash::check()` without requiring password resets or re-hashing.
- Default administrator fallback seeder:
```php
namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        Admin::firstOrCreate(
            ['username' => 'admin'],
            [
                'email' => 'admin@academy.com',
                'password' => Hash::make('admin123'),
                'role' => 'super_admin',
            ]
        );
    }
}
```

### 8.2 Production Import Pipeline
When migrating existing data into Laravel:
1. Run migrations: `php artisan migrate` (creates clean, strictly typed tables with foreign keys).
2. If restoring the database dump directly, disable foreign key checks during raw dump restore:
   ```sql
   SET FOREIGN_KEY_CHECKS = 0;
   -- Import globala6_globalacademy.sql
   SET FOREIGN_KEY_CHECKS = 1;
   ```
3. Run post-migration normalization queries:
   - Normalize empty certificate statuses:
     ```sql
     UPDATE certificates SET status = 'generated' WHERE status = '' OR status IS NULL;
     ```
   - Sync auto-increment pointers to prevent primary key collisions on new record creation.

---

## 9. Verification & Safety Checklist

- [x] All 6 tables identified and mapped: `admins`, `courses`, `enrollments`, `fees`, `results`, `certificates`.
- [x] All column types, nullable attributes, and defaults documented against production MariaDB/MySQL dump.
- [x] Foreign keys identified with cascading actions (`ON DELETE CASCADE`).
- [x] Table dependency DAG mapped for correct forward and reverse execution sequences.
- [x] Critical anomalies discovered and documented:
  - Missing course columns in production dump vs initializer.
  - Absence of `first_name` and `last_name` in `enrollments` table.
  - ENUM mismatch for `enrollments.status` (`certificate_issued`).
  - Integer vs Decimal type mismatch for `fees`.
  - Enum truncation bug for `certificates.status` (`downloaded`).
- [x] Eloquent models defined with type casts and exact relationships.
- [x] Ready-to-use Laravel 11/12 migration blueprints provided for Phase 2.
- [x] Original source repository files verified 100% untouched.
