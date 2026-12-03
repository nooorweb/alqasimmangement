# Al Qasim Management System

The active management application uses a React/Vite dashboard and a Laravel API.

    management-system/
    |-- frontend/       Students, courses, enrollments, fees, receipts and certificates
    |-- backend/        Laravel API, models, services, migrations and tests
    '-- documentation/  Current guides and historical migration records

This repository contains only the Laravel management API and its React staff dashboard.
The public website and the original Express management project are maintained separately.

## Initial setup

Use Node.js 20+ compatible with the installed Vite version, PHP and Composer
compatible with backend/composer.lock, and the database configured for this app.

From the repository root:

    cd backend
    composer install

Only for a fresh installation with no existing .env:

    Copy-Item .env.example .env
    php artisan key:generate

Keep an existing .env and APP_KEY when using an existing installation.
Configure the database connection in backend/.env. Review and back up an existing
database before applying migrations; this reorganization did not run migrations.
For a fresh database, run php artisan migrate and provision the required data.

In another terminal, from the repository root:

    cd frontend
    npm install

Only if the frontend .env does not exist:

    Copy-Item env.example .env

The dashboard uses VITE_API_URL=http://localhost:8000/api.
The public website uses NEXT_PUBLIC_API_URL=http://localhost:8000/api.
There is no Express fallback.

## Daily development

From the repository root:

    npm run dev

Dashboard: http://localhost:3001. Laravel API: http://localhost:8000/api.
The website starts separately at http://localhost:3000. Ctrl+C stops both
management processes.

Alternatively, start these commands in separate terminals from the repository root:

    cd backend
    php artisan serve --host=127.0.0.1 --port=8000

    cd frontend
    npm run dev

## Build and check

From the repository root, npm run build builds the dashboard and npm run check:api
checks the running health and public course endpoints.

For isolated backend tests, from backend in PowerShell:

    $env:APP_ENV = 'testing'
    $env:DB_CONNECTION = 'sqlite'
    $env:DB_DATABASE = ':memory:'
    $env:DB_URL = ''
    php vendor/phpunit/phpunit/phpunit

Certificates use backend/storage/app/certificate_template/certificate.jpeg.
Local environment files, database files, dependency directories, generated files and
runtime storage are excluded from Git. Only the blank environment examples and
required certificate background asset are included.

See [documentation](documentation/README.md).

## Production checks

Before production, verify existing database records, certificate administrator
authentication and certificate QR destinations. Publishing this repository does
not deploy the app or perform database migration.
