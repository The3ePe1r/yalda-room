# اتاق یلدا

اتاق تعاملی شب یلدا با گرافیک پیکسلی، هدیه و نامه‌های زمان‌دار.

## اجرا

Use Node.js 24 and run `npm ci`, `npm test`, `npm run build`, then `npm run dev`.
Local development uses an isolated SQLite database in preview.db.

## Hosting

Vercel serves dist/client. The API rewrite in vercel.json forwards requests to
the existing Yalda Worker on Sites so rooms and letters remain in one D1 database.
Keep that origin running. Changing worker.js here only affects the local server
until the Worker is published separately. Never commit room data or private links.
