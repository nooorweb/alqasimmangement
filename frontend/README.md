# Al Qasim Management Dashboard

React/Vite staff interface for the Laravel management API.

From this directory, run npm install, then npm run dev.
The dashboard runs at http://localhost:3001. The strict port prevents it from
silently moving onto the public website's port.

Set VITE_API_URL=http://localhost:8000/api in the local .env file.
Keep VITE_BYPASS_HOME_AUTH=false for normal authentication.

npm run build produces dist/. See [management setup](../README.md).
