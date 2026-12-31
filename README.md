# Al Qasim Management System

React/Vite staff dashboard and Laravel API for Al Qasim Institute, Bannu.

```
management-system/
|-- frontend/       Students, courses, enrollments, fees, receipts and certificates
|-- backend/        Laravel API, models, services, migrations and tests
|-- schema.sql      Fresh MySQL/cPanel import for alqasim_academy
|-- SERVER.md       Non-secret production deployment reference
`-- documentation/  Historical notes
```

The public website lives separately at `D:\qasimboth\alqasim`.

## Initial setup

Use Node.js 20+, PHP 8.4, Composer, and MySQL/MariaDB.

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
```

Set the database in `backend/.env` (`DB_DATABASE=alqasim_academy`). For a fresh database:

```powershell
php artisan migrate --seed
php artisan alqasim:admin --email=admin@alqasim.edu.pk --name="Al Qasim Administrator" --username=admin
```

`php artisan migrate --seed` loads the 8 official courses. It does not create an admin account.

In another terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Dashboard: http://localhost:3001  
Laravel API: http://localhost:8000  
Public website: http://localhost:3000

Website env:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Admin env:

```
VITE_API_URL=http://localhost:8000/api
VITE_WEBSITE_URL=http://localhost:3000
```

## Build

```powershell
cd frontend
npm run build
npm run build:laravel
```

`npm run build:laravel` writes the compiled admin into `backend/public/admin`.

## Tests

```powershell
cd backend
php artisan test
```

## Production

See [SERVER.md](SERVER.md). Do not store passwords, tokens, or `.env` values in the repository.
