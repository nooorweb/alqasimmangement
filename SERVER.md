# Production Server & Deployment Reference

Single reference for deploying, checking logs, and running migrations on the Al Qasim backend. **Do not store passwords, private keys, tokens, or `.env` values in this file.**

## Hosting & Paths

| Item | Value |
|---|---|
| Host | `69.162.99.10`, user `globala6`, port `22` |
| Server app path | `/home4/globala6/api.alqasiminstitute.com.pk/app` |
| Document root | `/home4/globala6/api.alqasiminstitute.com.pk/app/public` |
| Git branch on server | `backend-deploy` (published automatically from `main` via GitHub Actions) |
| PHP CLI / Handler | `/opt/cpanel/ea-php84/root/usr/bin/php` (`ea-php84` with `fileinfo` enabled) |
| API URL | `https://api.alqasiminstitute.com.pk/api` |
| Admin frontend | `https://admin.alqasiminstitute.com.pk` (Vercel, proxies `/api/*` and `/media/*` to API) |
| Public website | `https://alqasiminstitute.com.pk` (Vercel) |
| Deploy log | `$HOME/alqasim-deploy.log` |
| Laravel log | `storage/logs/laravel.log` (relative to server app path) |
| PHP fatal log | `public/error_log` (relative to server app path) |
| DB backups | `$HOME/db_backups` (created by `backend/backup-db.sh`) |

Keep production `APP_URL`, `WEBSITE_URL`, and `CORS_ALLOWED_ORIGINS` in the server `.env` only. Point CORS at `https://alqasiminstitute.com.pk`, `https://www.alqasiminstitute.com.pk`, and `https://admin.alqasiminstitute.com.pk`.

## Access Constraint

- **SSH shell access is disabled** on this cPanel account (`Shell access is not enabled on your account!`).
- **SFTP works** using the local deploy key. Never echo or commit passphrases.
- Artisan/migration commands are executed on the server by cPanel's scheduled cron job (`backend/sync.sh` → `backend/deploy.sh`), not over interactive SSH.

## Standard Deployment & Migration Flow

1. **Always add schema changes as idempotent Laravel migrations** in `backend/database/migrations/`.
2. **Test locally first**:
   ```powershell
   cd backend; php artisan test
   cd ..\frontend; npm run build; npm run build:laravel
   ```
3. **Publish backend and frontend**:
   - Backend changes in `backend/` go to the `backend-deploy` branch used by the server checkout.
   - Frontend changes in `frontend/` rebuild the Vercel admin, which proxies `/api/*` to the API.
4. **cPanel cron (`*/5 * * * *`)** runs `sync.sh`, which fast-forwards `backend-deploy` and then runs `deploy.sh`.
   `backend/deploy.sh` checks `fileinfo`, installs production Composer deps, runs `backup-db.sh`, then runs `php artisan migrate --force` and `php artisan migrate:status`.
5. **Verify live endpoints**:
   - `GET {APP_URL}/api/health`
   - `GET {APP_URL}/api/courses`
   - Admin `/api/health` through the Vercel proxy

## Fresh database import

For a new cPanel database named `alqasim_academy`, import `schema.sql` in phpMyAdmin, then create the first administrator with `php artisan alqasim:admin`. The dump contains the 8 official courses and no student, payment, or admin password data.

## Known Server Pitfalls

- **Empty `500 Internal Server Error` (`content-length: 0`, `text/html`) with `Monolog\Logger` vs `PsrExt\Log\LoggerInterface`**:
  The PHP `psr` PECL extension on cPanel defines an incompatible PSR-3 v1 interface that crashes Monolog 3 whenever Laravel tries to log an error. **Fix**: disable the `psr` extension for PHP 8.4 in cPanel (Select PHP Version / hosting support).
- **`Class "finfo" not found` on image uploads**:
  Ensure the API domain handler uses `ea-php84` with `fileinfo` enabled (not `alt-php84`).
- **Database safety**:
  Never run `migrate:fresh`, rollback, or unverified `DELETE`/`TRUNCATE` commands on production. Back up first with `backup-db.sh` or phpMyAdmin Export.
- **Vercel proxy**:
  Point `frontend/vercel.json` `/api/:path*` and `/media/:path*` at the live API host. Do not commit production secrets.
