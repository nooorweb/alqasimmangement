# Academy Management System

A full-stack student enrollment and academic management application.

## Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios
**Backend:** Node.js, Express.js, MySQL, JWT, PDFKit
**Database:** MySQL

## Project Structure

```
mangment/
├── frontend/                    # React frontend
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── contexts/           # Auth context
│   │   ├── lib/                # API client
│   │   └── App.jsx             # Main router
│   └── package.json
├── backend/                     # Express API server
│   ├── routes/                 # API endpoints
│   ├── config/                 # Database config
│   ├── middleware/             # JWT auth middleware
│   ├── certificate template/   # PDF templates
│   ├── certificate generated/  # Generated PDFs
│   └── server.js
└── README.md
```

## Database Tables

### courses
- id, title, slug, description, fee, duration
- level (beginner/intermediate/advanced/expert)
- schedule_type, status, instructor info

### enrollments
- id, enrollment_number (unique)
- course_id, full_name, father_name, email, phone, cnic_no, address
- preferred_schedule, preferred_start_date
- status (pending/enrolled/completed/cancelled)
- admission_date, created_at

### fees
- id, enrollment_id, course_id
- amount_paid, payment_date, payment_method, notes
- total_fee, remaining_fee, discount
- payment_status (pending/partial/paid)

### results
- id, student_id, course_id
- marks_obtained, total_marks, grade, remarks, exam_date

### certificates
- id, enrollment_id, certificate_number
- status (generated/downloaded), issued_date

### admins
- id, username, email, password (hashed), role

## Key Features

1. **Student Management** - CRUD for applicants, status tracking
2. **Course Management** - Manage courses with fees, durations, levels
3. **Enrollment Management** - Process applications, generate enrollment numbers
4. **Fee Management** - Track payments, calculate remaining balance, apply discounts
5. **Certificate Generation** - Generate PDFs for completed students

## API Routes

- `/api/auth` - Login, verify token
- `/api/students` - Student CRUD
- `/api/courses` - Course CRUD
- `/api/enrollments` - Enrollment management
- `/api/fees` - Fee payments
- `/api/certificates` - Certificate generation

## Workflow

1. Student applies (pending status)
2. Admin reviews and enrolls student
3. Admin records fee payments (with optional discount)
4. Student completes course
5. Generate certificate

## Running the Project

```bash
# Backend
cd backend && npm install && npm start

# Frontend
cd frontend && npm install && npm run dev
```

Default admin: `admin` / `admin123`
