# Academy Management System

A comprehensive student management system built with React and Node.js for managing students, courses, enrollments, and fee payments.

## 🚀 Features

### Student Management
- **Applicant Management**: Complete CRUD operations for student applications
- **Enrollment Process**: Streamlined enrollment workflow with course assignment
- **Student Profiles**: Detailed individual student profiles with enrollment and payment history
- **Status Management**: Track student status (pending, enrolled, active, completed, inactive)

### Course Management
- **Course CRUD**: Create, read, update, and delete courses
- **Fee Management**: Set and manage course fees
- **Course Assignment**: Assign courses to students during enrollment

### Fee Management
- **Payment Tracking**: Record and track all fee payments
- **Multiple Payment Methods**: Support for cash, bank transfer, credit card, check, and other methods
- **Remaining Balance Calculation**: Automatic calculation of remaining fees
- **Payment History**: Complete payment history for each student
- **Additional Payments**: Record additional payments for existing students

### Enrollment Management
- **Batch Management**: Create and manage student batches
- **Course Assignment**: Assign courses to students
- **Date Management**: Track starting dates, admission dates, and enrollment dates
- **Status Updates**: Update enrollment status throughout the student lifecycle

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern React with hooks
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first CSS framework
- **Poppins Font** - Modern, clean typography
- **Lucide React** - Beautiful, customizable icons
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **React Hot Toast** - Beautiful toast notifications

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MySQL** - Relational database
- **JWT** - JSON Web Tokens for authentication

## 📁 Project Structure

```
mangment/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Students.jsx          # Student/Applicant management
│   │   │   ├── StudentDetails.jsx    # Individual student profiles
│   │   │   ├── Courses.jsx           # Course management
│   │   │   ├── Fees.jsx              # Fee management
│   │   │   ├── Enrollments.jsx       # Enrollment management
│   │   │   ├── Dashboard.jsx         # Main dashboard
│   │   │   ├── Layout.jsx            # Application layout
│   │   │   └── ...
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx       # Authentication context
│   │   ├── lib/
│   │   │   └── api.js                # API configuration
│   │   ├── App.jsx                   # Main application component
│   │   └── main.jsx                  # Application entry point
│   ├── package.json
│   └── tailwind.config.js
├── backend/
│   ├── routes/
│   │   ├── students.js               # Student API routes
│   │   ├── courses.js                # Course API routes
│   │   ├── enrollments.js            # Enrollment API routes
│   │   ├── fees.js                   # Fee API routes
│   │   └── ...
│   ├── models/
│   └── server.js
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MySQL database
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd mangment
   ```

2. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

3. **Install Backend Dependencies**
   ```bash
   cd ../backend
   npm install
   ```

4. **Set up Environment Variables**
   Create `.env` files in both frontend and backend directories:
   
   **Frontend (.env)**
   ```
   VITE_API_URL=http://localhost:3000/api
   ```
   
   **Backend (.env)**
   ```
   PORT=5000
   DB_HOST=localhost
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=academy_management
   JWT_SECRET=your_jwt_secret
   ```

5. **Set up Database**
   - Create a MySQL database named `academy_management`
   - Run the database schema scripts (if available)

6. **Start the Application**
   
   **Start Backend Server**
   ```bash
   cd backend
   npm start
   ```
   
   **Start Frontend Development Server**
   ```bash
   cd frontend
   npm run dev
   ```

7. **Access the Application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000/api

## 📱 Usage

### Student Management
1. **View Applicants**: Navigate to the Students page to see all applicants
2. **Add New Applicant**: Click "Add Applicant" to create a new student record
3. **Enroll Student**: Click the graduation cap icon to enroll a pending applicant
4. **Manage Student**: Click the settings icon to manage student details, fees, and batch information
5. **View Profile**: Click the eye icon to view detailed student profile

### Fee Management
1. **Navigate to Fees**: Use the sidebar to go to the Fees page
2. **Add Payment**: Click "Add Payment" to record a new fee payment
3. **Edit Payment**: Click the edit icon to modify existing payments
- **Toast Notifications**: User-friendly success and error messages
- **Loading States**: Proper loading indicators for better UX

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Client and server-side validation
- **Error Handling**: Comprehensive error handling and user feedback
- **Protected Routes**: Route protection for authenticated users

## 📊 Database Schema

The system uses the following main tables:
- `students` - Student information
- `courses` - Course details and fees
- `enrollments` - Student course enrollments
- `fees` - Fee payment records

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support, email support@academy-management.com or create an issue in the repository.

## 🎯 Roadmap

- [ ] Email notifications
- [ ] SMS integration
- [ ] Advanced reporting
- [ ] Mobile app
- [ ] Multi-language support
- [ ] Advanced analytics dashboard

---

**Built with ❤️ for educational institutions**

# Mangment (Project) — Short Overview

This repository contains a simple enrollment and certificate management app with a Node/Express backend and a React/Vite frontend.

Quick map
- backend/
  - server.js — Express server entry
  - routes/certificates.js — endpoints for certificate generation, listing, download and courses-with-certificates
  - routes/enrollments.js — enrollments CRUD and filters
  - routes/courses.js — courses
  - config/database.js — DB connection
- frontend/
  - src/components/CertificateFilter.jsx — reusable filter UI (text/select fields)
  - src/components/GeneratedCertificates.jsx — list, search, preview & download generated certificates
  - src/components/Certificates.jsx — list completed enrollments to generate certificates
  - src/components/Students.jsx — applicants / students UI
  - lib/api.js — optional fetch wrapper

How filters work
- The CertificateFilter component is reusable. Pass `fields` (array), `values` (object), `onFilterChange` and `onClear`.
- Example fields:
  - { name: 'search', label: 'Search', type: 'text', placeholder: '...' }
  - { name: 'course_id', label: 'Course', type: 'select', options: coursesArray, placeholder: 'All' }

Generated certificates rules
- Backend route `/api/certificates/generated` returns only certificates where `certificates.status = 'generated'`.
- `/api/certificates/courses-with-certificates` returns courses which have certificates (used to populate the course dropdown in the generated list).
- Frontend uses these endpoints for the generated certificates UI and search.

Completed enrollments (for certificate generation)
- The Certificates component fetches enrollments filtered by `status=completed` (via `/api/enrollments?status=completed`).
- Use the same filter component to filter by course and search term.

Common fixes included
- Ensure `courses` state is fetched and defined in components that use it.
- Added missing filter handlers and clear functions to stop "clear filter is not defined" errors.
- Made CertificateFilter robust for different option shapes (value, id, title, label).

Run
- Backend:
  - copy `.env.example` to `.env` and set DB credentials
  - cd backend && npm install && npm run dev (or npm start)
- Frontend:
  - cd frontend && npm install && npm run dev

Notes
- Endpoints and exact JSON shapes depend on your backend. If a response uses different keys (e.g. `courses` vs `data`), adapt fetch handlers accordingly.
- Restart dev servers after applying code changes.

If you want, I can:
- Apply these patches directly to your workspace files (I prepared file paths above).
- Adjust fetch endpoint paths to your exact API base path (e.g. add /api prefix).
- Add unit tests for the endpoints.
