# Student Verification System - Setup Guide

## Overview
A complete student verification system that allows users to verify enrolled students by scanning a QR code or manually entering an enrollment number.

## Features
- ✅ Public verification page (no authentication required)
- ✅ QR Code support - Direct URL with enrollment number
- ✅ Manual enrollment number search
- ✅ Real-time API verification against database
- ✅ Beautiful, responsive UI
- ✅ Shows student details, course information, and verification status

## Backend Implementation

### 1. New Route File: `backend/routes/verification.js`
Created a new verification route that:
- Accepts enrollment number as URL parameter
- Queries the database for student enrollment details
- Returns student information if verified (status: enrolled, completed, or certificate_issued)
- Excludes pending enrollments from verification
- Joins with courses table to get complete course information

**API Endpoint:** `GET /api/verify/:enrollmentNumber`

**Response Format:**
```json
{
  "success": true,
  "verified": true,
  "data": {
    "name": "Student Full Name",
    "father": "Father's Name",
    "enrollmentNumber": "ENR-20241125-1234",
    "course": "Course Title",
    "status": "Verified",
    "admissionDate": "2024-11-25",
    "batchName": "Batch Name",
    "courseDuration": "3 months",
    "courseLevel": "beginner"
  }
}
```

### 2. Server Configuration: `backend/server.js`
- Imported verification routes
- Registered route at `/api/verify`

## Frontend Implementation

### 1. API Integration: `frontend/src/lib/api.js`
Added verification API endpoint:
```javascript
export const verificationAPI = {
  verifyStudent: (enrollmentNumber) =>
    axios.get(`${API_BASE_URL}/verify/${enrollmentNumber}`),
};
```
Note: This uses direct axios instead of the authenticated api instance since verification is public.

### 2. Component: `frontend/src/components/StudentVerification.jsx`
Features:
- Manual enrollment number input with search button
- URL parameter support for QR code scanning
- Auto-verification when enrollment number is in URL
- Loading states and error handling
- Beautiful verification badge
- Detailed student and course information display
- Help section for users
- "Verify Another Student" functionality

### 3. Routing: `frontend/src/App.jsx`
Added two routes:
- `/verify` - Main verification page (manual entry)
- `/verify/:enrollmentNumber` - Direct verification via QR code

## QR Code Integration

### How It Works
1. Generate QR codes that contain the URL:
   ```
   https://admin.globalacademy.com.pk/verify/ENR-20241125-1234
   ```
   or for local testing:
   ```
   http://localhost:3000/verify/ENR-20241125-1234
   ```

2. When a user scans the QR code:
   - They're redirected to the verification page
   - The enrollment number is automatically extracted from the URL
   - Verification happens automatically via `useEffect`
   - Results are displayed without manual input

### Generating QR Codes
You can generate QR codes in several ways:

**Option 1: Online QR Code Generators**
- Visit: https://www.qr-code-generator.com/
- Enter URL: `https://admin.globalacademy.com.pk/verify/ENR-20241125-1234`
- Download and print

**Option 2: Programmatic Generation (Future Enhancement)**
You could add a feature in your admin panel to automatically generate QR codes for each enrollment:
```javascript
// Using a library like qrcode.react
import QRCode from "qrcode.react";

<QRCode
  value={`https://admin.globalacademy.com.pk/verify/${enrollmentNumber}`}
  size={256}
  level="H"
/>
```

**Option 3: Backend Generation for Certificates**
Generate QR codes on certificates during generation using a library like `qrcode` in Node.js.

## Testing

### Manual Testing
1. Start backend: `cd backend && npm start`
2. Start frontend: `cd frontend && npm run dev`
3. Visit: `http://localhost:3000/verify`
4. Enter an enrollment number (e.g., `ENR-20241125-1234`)
5. Click "Verify"

### QR Code Testing
1. Create a test URL: `http://localhost:3000/verify/ENR-20241125-1234`
2. Generate QR code with this URL
3. Scan with phone camera
4. Should open verification page with results

### API Testing
Using curl or Postman:
```bash
curl http://localhost:5000/api/verify/ENR-20241125-1234
```

## Database Requirements
The verification system uses existing tables:
- `enrollments` - Contains student enrollment records
- `courses` - Contains course information

**Required Fields in enrollments:**
- enrollment_number
- full_name
- father_name
- status (enrolled, completed, certificate_issued, or pending)
- course_id (foreign key to courses)
- admission_date
- batch_name

**Required Fields in courses:**
- id
- title
- duration
- level

## Security Considerations
1. ✅ Public endpoint (no authentication required)
2. ✅ Only shows verified enrollments (excludes 'pending' status)
3. ✅ No sensitive information exposed (no CNIC, phone, email, etc.)
4. ✅ SQL injection protected via parameterized queries
5. ⚠️ Consider rate limiting to prevent abuse

## Future Enhancements
1. **QR Code Auto-Generation**
   - Add QR code generation in admin panel
   - Include QR codes on certificates automatically

2. **Enhanced Verification**
   - Add certificate download link if status is "certificate_issued"
   - Show course completion date
   - Display grades/results if available

3. **Analytics**
   - Track verification requests
   - Log who verified when (optional)

4. **Multi-language Support**
   - Add Urdu language option
   - Translation support

5. **PDF Export**
   - Allow users to download verification proof as PDF

## URLs and Access Points

### Production
- Verification Page: `https://admin.globalacademy.com.pk/verify`
- Direct Verification (QR): `https://admin.globalacademy.com.pk/verify/{enrollmentNumber}`
- API Endpoint: `https://portal.globalacademy.com.pk/api/verify/{enrollmentNumber}`

### Development
- Verification Page: `http://localhost:3000/verify`
- Direct Verification (QR): `http://localhost:3000/verify/{enrollmentNumber}`
- API Endpoint: `http://localhost:5000/api/verify/{enrollmentNumber}`

## Files Modified/Created

### Backend
- ✅ Created: `backend/routes/verification.js` (New route handler)
- ✅ Modified: `backend/server.js` (Added route registration)

### Frontend
- ✅ Created: `frontend/src/components/StudentVerification.jsx` (New component)
- ✅ Modified: `frontend/src/lib/api.js` (Added verification API)
- ✅ Modified: `frontend/src/App.jsx` (Added routes)

## Troubleshooting

### Issue: "Student not found"
- Ensure enrollment_number exists in database
- Check that status is not 'pending'
- Verify database connection

### Issue: CORS errors
- Check `FRONTEND_URL` in backend `.env`
- Ensure CORS is properly configured in `server.js`

### Issue: QR code doesn't work
- Verify the URL format is correct
- Ensure frontend is accessible from the device scanning QR
- Check that enrollment number in QR matches database

### Issue: Auto-verification not working
- Check browser console for errors
- Verify `useParams()` is extracting enrollment number
- Ensure route pattern matches `/verify/:enrollmentNumber`

## Support
For issues or questions, check:
1. Backend logs: `backend/` console
2. Frontend console: Browser DevTools
3. Network tab: Check API responses
4. Database: Verify data exists and is correct format
