# LabKit — The Instrument Index

Responsive Next.js application with a local SQLite database.

## Features
- 12-item seeded equipment catalogue with search and category filters.
- Server API for equipment and borrow requests.
- Server-side validation for quantity, date range, duplicate active requests and active request limit.
- My Requests roll-number lookup and pending-only cancellation.
- Lab Desk approve/reject/return actions, stock checks and ₹10/day fine calculation.
- SQLite persistence in a local file for local development.

## Local setup
```bash
npm install
npm run dev
```
The SQLite file is created at `data/labkit.sqlite` (ignored by Git). Set `DATABASE_PATH` to choose another local file path.

## Vercel limitation
SQLite file storage is suitable for a single local Node.js server. It is **not persistent shared storage on Vercel serverless functions**; the current Vercel fallback uses ephemeral `/tmp` storage, isolated between instances. The hosted deployment is therefore a preview/demo, not production multi-user persistence. A hosted Postgres database (Supabase or Neon) is required before production.

## Security status
This assessment demo does not yet include student authentication or staff authorization. Student roll-number lookup is not identity verification, and Lab Desk API actions are not protected by staff roles. Do not enter real student records or real inventory data. Add authentication, authorization, audit logs and concurrency-safe transactional stock locking before real use.
