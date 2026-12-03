# Architecture

    Public Next.js website (port 3000) --+
                                        +--> Laravel API (port 8000) --> database
    Staff React dashboard (port 3001) --+

The separately maintained public website uses this API for courses, registration
and verification. Its source code is not included here.

The dashboard uses frontend/src/lib/api.js and frontend/src/App.jsx.
Laravel routes are in backend/routes/; handlers, models and services are in
backend/app/. Certificates use CertificatePdfService and the background image
in backend/storage/app/certificate_template/.

The Express backend is retired. Neither frontend should fall back to port 5000.
Authentication coverage is defined by the route files. Certificate, fee and receipt
administration routes still need an authentication review before production.
Certificate QR destinations and existing record migration also require verification.
