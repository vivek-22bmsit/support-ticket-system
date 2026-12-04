# Support Ticket Management System

A full-stack support ticket application with role-based access for customers and administrators. Users can create and manage their own open tickets; administrators can review every ticket and update its status.

## Technology choices

- **Frontend:** React, Vite, Tailwind CSS v4, React Router, Axios, and Lucide icons.
- **Backend:** Node.js, Express, JWT authentication, bcryptjs password hashing, and Zod validation.
- **Database:** SQLite for local development and PostgreSQL for hosting, both with Prisma v5.
- **Tests:** Jest and Supertest integration tests for the backend API.

## Project structure

```text
backend/
  prisma/
    migrations/
    schema.prisma
    seed.js
  src/
    app.js
    auth.js
    middleware.js
    routes/
      auth.js
      tickets.js
    server.js
  tests/
frontend/
  src/
    context/
    lib/
```

## Local setup

Requirements: Node.js 20.19+ (or 22.12+) and npm.

1. Clone the repository and open its root directory.
2. Set up the backend:

   ```sh
   cd backend
   npm install
   ```

3. Create `backend/.env` from `backend/.env.example`. Replace the JWT secret placeholder with a random value of at least 32 characters. The local SQLite URL can remain `file:./dev.db`.
4. Generate the SQLite Prisma client, create the local database schema, and load demo data:

   ```sh
   npm run prisma:generate
   npm run prisma:migrate
   npm run db:seed
   ```

5. Start the API in a terminal:

   ```sh
   npm run dev
   ```

6. In a second terminal, set up and start the frontend:

   ```sh
   cd frontend
   npm install
   ```

   Create `frontend/.env` from `frontend/.env.example` if you need to change the API URL. The default is `http://localhost:4000/api`.

   ```sh
   npm run dev
   ```

7. Open the Vite URL printed in the terminal (typically `http://localhost:5173`).

## Database migrations and seed data

The local SQLite database file is ignored by Git. `npm run prisma:migrate` applies the local schema with `prisma db push`. Hosted PostgreSQL uses the checked-in migrations with `npm run prisma:deploy`.

Seed (or re-seed) the demo accounts and sample tickets with:

```sh
npm run db:seed
```

## Automated tests

From `backend/`, run:

```sh
npm test
```

The test suite uses a separate SQLite test database and should not modify the local development database.

## Free deployment on Render and Supabase

The Render Blueprint (`render.yaml`) builds and serves the frontend and API from one free web service. Supabase provides the hosted PostgreSQL database. No persistent Render disk is used, so app data stays in PostgreSQL across Render restarts.

1. Create a Supabase project on its Free plan.
2. In Supabase, open **Connect** and copy the PostgreSQL **Session pooler** connection string.
3. In Render, choose **New → Blueprint** and connect this GitHub repository. When prompted, set `DATABASE_URL` to the Supabase connection string. Render generates `JWT_SECRET` for you.
4. Apply the Blueprint. When deployment finishes, open the Render service URL. Check `https://<your-service>.onrender.com/api/health` for `{"status":"ok"}`.

Render Free services sleep after 15 minutes without requests; the first request after sleep can take about a minute to wake up. Supabase Free currently includes a 500 MB database and may pause a project after a week of low activity. A paused Supabase project can be restored from its dashboard. Free projects do not include downloadable database backups, so this setup is best for a demo or learning project, not data people depend on. See [Render's free service limits](https://render.com/docs/free) and [Supabase's free plan](https://supabase.com/pricing).

To use the admin dashboard on the live app, first register your own user account. Then open the Supabase SQL Editor and promote only your account:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```

Do not run the demo seed on a public deployment. It creates publicly documented demo credentials.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123` |
| User | `user1@example.com` | `User@123` |
| User | `user2@example.com` | `User@123` |

These public sample credentials are for local demonstration only. Do not use them in a deployed environment.

## Known limitations and future improvements

- This is a local SQLite-backed demonstration; production deployments should evaluate their hosting, backup, and database-concurrency requirements.
- JWTs are bearer tokens, so production deployments should review token lifetime, storage, rotation, and revocation strategy.
- Useful next steps include pagination, audit history, password reset and email verification, rate limiting, and deployment-specific observability.

## AI assistance disclosure

Copilot AI assistance through Copilot SDK in VS Code was used to help scaffold the application and generate boilerplate. The implementation was reviewed and validated with the available build and test commands.
