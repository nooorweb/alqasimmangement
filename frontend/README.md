# Al Qasim Management Dashboard

React/Vite staff interface for the Laravel management API.

From this directory, run npm install, then npm run dev.
The dashboard runs at http://localhost:3001. The strict port prevents it from
silently moving onto the public website's port.

Set VITE_API_URL=http://localhost:8000/api in the local .env file.
Keep VITE_BYPASS_HOME_AUTH=false for normal authentication.

npm run build produces dist/. See [management setup](../README.md).

## Client demo (JSON data, no backend)

Run `npm run dev:demo` for a local demo, or `npm run build:demo` to build it.
The demo opens directly into the dashboard, with no login, password or logout
controls. Visiting `/login` also takes the client straight to the dashboard.

The fictional records are in `src/lib/demo/data.json`: 6 courses, 24 applicants
and students, plus payments, receipts and certificates. The demo supports search,
filters, pagination, adding and editing records, enrollment, fee payments,
completion status and sample PDF downloads. Each visitor's changes stay in their
browser's local storage. **Reset demo data** restores the JSON sample records.
No API server, database or real email is used. The certificate preview and PDF use
the original academy artwork copied from the Laravel management system. Voucher
PDFs include student and office copies on A4 landscape, with discounts, net fees,
payments and remaining balances. Student and payment details remain fictional.

### Deploy the client preview on Vercel

Import the `management-system` Git repository and set **Root Directory** to
`frontend` (or `management-system/frontend` if importing its parent directory).
Select the **Vite** framework preset. The included `vercel.json` sets the build
command to `npm run build:demo`, the output directory to `dist`, and supports
refreshing nested dashboard routes. No backend environment variables are needed.
Remove any existing `VITE_DEMO_MODE=false` override from the Vercel project for
this preview; `.env.demo` enables demo mode during the demo build.

For the real application, use `npm run build`, set `VITE_DEMO_MODE=false` and
configure `VITE_API_URL` for the deployed Laravel API. Change the Vercel build
command to `npm run build` before using the deployment for real data.

Run `npm run test:demo` to check the demo workflow and local persistence.
