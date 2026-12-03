# Environment Configuration

Keep credentials in local environment files.

- Management API: backend/.env. Configure APP_KEY, APP_URL,
  database, mail and other Laravel settings.
- Dashboard: frontend/.env or .env.local.
  Set VITE_API_URL=http://localhost:8000/api and VITE_BYPASS_HOME_AUTH=false.
- Separately maintained website: configure its own local environment with
  NEXT_PUBLIC_API_URL=http://localhost:8000/api.

The website no longer uses NEXT_PUBLIC_FALLBACK_API_URL.
VITE_* and NEXT_PUBLIC_* variables are public browser configuration; keep
database passwords and private keys out of them.

The existing backend environment was preserved. Do not regenerate an existing
APP_KEY or replace an existing .env as part of routine startup.
