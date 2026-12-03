# Folder Structure

The repository root contains frontend/, backend/ and documentation/.

    management-system/
    |-- frontend/
    |   |-- src/components/      Screens, forms and reusable UI
    |   |-- src/contexts/        Authentication and theme
    |   |-- src/config/          Academy branding
    |   |-- src/lib/api.js       Laravel API client
    |   |-- src/App.jsx          Dashboard routes
    |   '-- vite.config.js      Development port 3001
    |-- backend/
    |   |-- app/Http/Controllers/Api/  API handlers
    |   |-- app/Models/               Eloquent models
    |   |-- app/Services/             Auth, fee and PDF logic
    |   |-- routes/                   API and web routes
    |   |-- database/                 Migrations and seeders
    |   |-- storage/app/certificate_template/  Certificate background
    |   '-- tests/                    Backend tests
    '-- documentation/                Current guides and migration history

The public website and the original Express management app are separate projects.
Neither is included in this repository.
