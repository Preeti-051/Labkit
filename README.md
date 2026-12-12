# LabKit — The Instrument Index

A responsive equipment-lending app built with Next.js route handlers and a SQLite data layer.

## Student workflow
- Browse a 12-item seeded equipment catalogue with name search, category filters and an available-only toggle.
- Submit a request with server-side validation for dates, quantity, duplicate active requests and the maximum of three active requests.
- Look up requests through the student endpoint using a roll number, and cancel pending requests.
- View request status and current/final fine.

## Lab desk workflow
- Review the request queue, filter by status, approve or reject pending requests, and mark approved loans returned.
- Approval checks stock inside a write-locked SQLite transaction; pending requests do not reserve stock.
- The demo date can be changed to test overdue status and ₹10/day fines. Returned fines are frozen.

## Local development
Requires Node.js 20–22.
```bash
npm install
npm run dev
```
The local SQLite file is created at `data/labkit.sqlite`. It persists across restarts on the same computer. Set `DATABASE_PATH` to choose another file.

## Database and deployment status
The current backend runs through Next.js API routes and SQLite. On a developer machine, SQLite is a persistent local file. On Vercel, the current SQLite fallback is stored under `/tmp`, which is temporary and isolated between serverless instances. **That is not a production database.**

A persistent hosted database must be connected before this can be considered a real shared deployment. The recommended Vercel Marketplace option is Neon Postgres. Once it is connected, the app's data layer must be migrated to the provisioned database and the resulting environment variables configured for Production and Preview. The project is intentionally not wired to Supabase.

## Demo / security notes
- This is an assessment demo using illustrative inventory.
- Roll-number lookup is not identity verification.
- The Lab Desk queue and staff actions are not protected by staff authentication yet.
- Do not enter real student records or real inventory data until authentication, staff authorization, audit history and production database persistence are configured.
