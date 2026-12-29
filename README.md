# Event Management Portal

A runnable full-stack practical project:
- Node.js + Express + TypeScript API
- Prisma ORM + SQLite (zero external database setup; relational DB)
- React + Vite + TypeScript admin UI
- JWT authentication with one active session per user
- Socket.IO session-replaced notification (old browser is logged out immediately)
- Nested categories, multi-photo upload, scheduled publishing, soft/permanent deletion
- Event timestamps stored as UTC and displayed in each viewer's browser timezone

## Requirements
- Node.js 20.19+ (or 22.12+)
- npm 10+

## Run locally

Configure the root `.env` file before starting. Use `.env.example` as a template if needed:

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | SQLite connection string | `file:./dev.db` (relative to `server/prisma/schema.prisma`) |
| `JWT_SECRET` | Secret used to sign authentication tokens | Development fallback; set a long random value outside local development |
| `PORT` | API server port | `4000` |
| `CLIENT_ORIGIN` | Allowed browser origin for API requests | `http://localhost:5173` |
| `UPLOAD_DIR` | Directory for event image files | `uploads` (project root) |

```bash
npm install
npm run setup
npm run dev
```

Run the code-quality check with:

```bash
npm run lint
```

Open http://localhost:5173

Seeded accounts:
- Admin: `admin` / `Admin@12345`

`npm run setup` applies the Prisma schema and seeds the demo accounts and default categories. The seed command can be run again safely. Change the seeded credentials and set a strong `JWT_SECRET` before deploying; never use the demo accounts in a deployed environment.

## Production-style commands

```bash
npm run build
npm start
```

The API runs on http://localhost:4000 and serves the built React app from `client/dist`.
Check API availability at http://localhost:4000/api/health.

## API overview

All protected endpoints use `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API health check |
| POST | `/api/auth/login` | Public | Username/password login |
| POST | `/api/auth/logout` | User | Logout current session |
| GET | `/api/auth/me` | User | Current user |
| POST | `/api/events` | User | Create event; multipart fields: title, description, categoryId, publishAt, photos[] |
| GET | `/api/events` | Public | Published events only; optional `timezone=Asia/Kolkata` |
| DELETE | `/api/events/:id` | Owner/Admin | Soft delete event |
| GET | `/api/admin/events?status=published|waiting|deleted|all` | Admin | Events with user/media/category information |
| DELETE | `/api/admin/events/:id?permanent=true` | Admin | Permanently delete (otherwise soft delete) |
| GET | `/api/admin/categories` | Admin | Nested category tree |
| POST | `/api/admin/categories` | Admin | Create category (`name`, optional `parentId`) |
| DELETE | `/api/admin/categories/:id` | Admin | Delete category if it has no children/events |

## Scheduling and timezone rules

- Clients send `publishAt` as an ISO-8601 timestamp with an explicit offset, for example `2027-01-15T18:30:00+05:30`.
- The API converts it to a UTC instant before saving. It never stores a timezone-less local datetime.
- An event is public only when `publishAt <= now` and it has not been deleted.
- Admin status is calculated at request time: `published` if the publish instant has passed, otherwise `waiting`.
- The public API returns UTC ISO timestamps plus a formatted timestamp for the requested IANA timezone. The UI uses the browser's timezone with `Intl.DateTimeFormat`.
- Timezone is presentation, not a change to the actual publish instant. A user in another timezone sees the same moment at their local clock time.

## Single-login behavior

Every successful login creates a new `Session` and replaces the user's active session ID in the database. Existing sessions are invalidated. Socket.IO emits `session:replaced` to the previous session room, so the old browser is redirected to login immediately. The API also checks the session on every protected request, so it remains secure if the socket disconnects.

## Uploads and deletion

Images are stored in the directory configured by `UPLOAD_DIR` (default: project-root `uploads/`) and served from `/uploads`. Soft delete sets `deletedAt` and hides the event from public listing. Permanent deletion removes the database record and associated uploaded image files. The local SQLite database is `server/prisma/dev.db`.

## Validation and security

- Zod request validation
- bcrypt password hashing
- JWT authentication
- Helmet security headers
- CORS restricted to configured frontend origin
- Login rate limiting
- Multer image-only upload validation, 5 images maximum, 5 MB each
- Admin authorization middleware
- Prisma relational constraints

## Notes

This practical uses SQLite for easy evaluation. To use PostgreSQL, change the Prisma datasource provider to `postgresql`, set `DATABASE_URL` in `.env`, then run `npx prisma migrate dev --name init`. Uploaded files are local for the practical; use object storage (S3, Cloudinary, etc.) for multi-instance production deployments.


## Project structure

```text
server/src/
  config/          Environment settings
  controllers/     Request handling and validation
  lib/             Shared Prisma client
  middleware/      Authentication, uploads and error handling
  routes/          API route definitions
  services/        Reusable business logic (sessions)
  utils/           Shared date, file and async helpers
  app.ts           Express app and middleware setup
  index.ts         HTTP server startup
  socket.ts        Real-time single-login notifications
  seed.ts          Demo users and categories

client/src/
  lib/             Shared API and timezone helpers
  App.tsx          Admin dashboard screens
  style.css        Responsive dashboard styles
```

The backend keeps routes, controllers, middleware and business logic separate. Common operations such as authentication checks, async error handling, date formatting, file cleanup and API requests are kept in reusable helpers rather than repeated in each endpoint.
