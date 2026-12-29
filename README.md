# Event Management Portal

A full-stack event management application built with Node.js, Express, TypeScript, React, Prisma and SQLite.

## Features

- Node.js + Express + TypeScript backend API
- React + Vite + TypeScript frontend
- Prisma ORM with SQLite database
- JWT authentication with one active session per user
- Real-time session replacement using Socket.IO
- Nested event categories
- Multiple event image uploads
- Scheduled event publishing
- Soft and permanent event deletion
- UTC timestamp storage with browser timezone display
- Admin dashboard for managing events, users and media
- Request validation and security middleware

## Requirements

- Node.js 20.19+ (or 22.12+)
- npm 10+

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd event-management-portal
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root directory.

Copy the contents from `.env.example`:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="change-this-to-a-strong-random-secret"
PORT=4000
CLIENT_ORIGIN="http://localhost:5173"
UPLOAD_DIR="uploads"
```

**Note:** The `.env` file is not included in GitHub for security reasons. Create it manually before starting the application.

### 4. Initialize the database

Run the following commands from the project root:

```bash
npx prisma generate --schema=server/prisma/schema.prisma
npx prisma migrate dev --schema=server/prisma/schema.prisma
```

### 5. Start the application

```bash
npm run setup
npm run dev
```

Open the application:

Frontend: http://localhost:5173

Backend: http://localhost:4000

API Health Check: http://localhost:4000/api/health

## Demo Login Credentials

**Admin Account**

- Username: `admin`
- Password: `Admin@12345`

Change the demo credentials and configure a strong JWT secret before deploying.

## Available Commands

| Command | Description |
|---|---|
| `npm install` | Install project dependencies |
| `npm run setup` | Initialize database and seed demo data |
| `npm run dev` | Start frontend and backend |
| `npm run lint` | Run ESLint checks |
| `npm run build` | Build frontend and backend |
| `npm start` | Start production application |

## API Overview

All protected endpoints require:

`Authorization: Bearer <token>`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API health check |
| POST | `/api/auth/login` | Public | User login |
| POST | `/api/auth/logout` | User | Logout |
| GET | `/api/auth/me` | User | Get current user |
| POST | `/api/events` | User | Create event with images |
| GET | `/api/events` | Public | Get published events |
| DELETE | `/api/events/:id` | Owner/Admin | Soft delete event |
| GET | `/api/admin/events?status=published` | Admin | Get admin events |
| DELETE | `/api/admin/events/:id?permanent=true` | Admin | Permanently delete event |
| GET | `/api/admin/categories` | Admin | Get nested categories |
| POST | `/api/admin/categories` | Admin | Create category |
| DELETE | `/api/admin/categories/:id` | Admin | Delete category |

## Event Scheduling and Timezone Handling

- Event publishing dates are accepted as ISO-8601 timestamps with an explicit timezone offset.
- All event timestamps are stored in UTC.
- Events become publicly visible when their publishing time is reached.
- Admin users can view published and waiting events.
- The frontend displays event dates in the viewer's browser timezone.
- Timezone conversion does not change the actual publishing time.

## Single Login Session

- Each successful login creates a new active session.
- Logging in from another browser invalidates the previous session.
- Socket.IO notifies the previous browser that its session has been replaced.
- The previous browser is redirected to the login screen.
- Protected API requests also validate the active session.

## Image Upload and Deletion

- Event images are stored in the configured upload directory.
- Default upload directory: `uploads/`
- Maximum 5 images per event.
- Maximum image size: 5 MB per image.
- Soft deletion hides an event without permanently removing its database record.
- Permanent deletion removes the event and associated uploaded images.

## Security and Validation

- Zod request validation
- bcrypt password hashing
- JWT authentication
- Helmet security headers
- CORS configuration
- Login rate limiting
- Multer image upload validation
- Admin authorization middleware
- Prisma relational constraints

## Project Structure

```text
event-management-portal/
│
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── lib/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       ├── app.ts
│       ├── index.ts
│       ├── socket.ts
│       └── seed.ts
│
├── client/
│   └── src/
│       ├── lib/
│       ├── App.tsx
│       └── style.css
│
├── uploads/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Database

This project uses SQLite for easy local setup and evaluation.

Database location:

`server/prisma/dev.db`

The Prisma schema and migration files are maintained under `server/prisma/`.

For production deployments, PostgreSQL or another suitable managed database can be considered.

## Notes

- Do not commit `.env`, database credentials or other secrets to GitHub.
- Keep `.env.example` in the repository so developers can configure their local environment.
- The demo credentials are intended only for local evaluation.
- Uploaded files are stored locally. For production multi-instance deployments, consider cloud storage such as AWS S3 or Cloudinary.