# Support Ticket Management System

A full-stack support ticket application with role-based access for customers and administrators. Users can create and manage their own open tickets; administrators can review every ticket and update its status.

## Technology choices

- **Frontend:** React, Vite, Tailwind CSS v4, React Router, Axios, and Lucide icons.
- **Backend:** Node.js, Express, JWT authentication, bcryptjs password hashing, and Zod validation.
- **Database:** SQLite with Prisma v5. The local database is stored in `backend/prisma/dev.db`; no external database service is required.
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

3. Create `backend/.env` from `backend/.env.example`. Replace the JWT secret placeholder with a random value of at least 32 characters, including for local use. One way to generate a value is `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. The SQLite URL can remain `file:./dev.db`.
4. Generate the Prisma client, create the local database schema, and load demo data:

   ```sh
   npx prisma generate
   npx prisma migrate dev
   npx prisma db seed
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

The SQLite database file is local and ignored by Git. Apply the checked-in migrations to a development database with:

```sh
npx prisma migrate dev
```

Seed (or re-seed) the demo accounts and sample tickets with:

```sh
npx prisma db seed
```

For quick schema prototyping without recording migration history, `npx prisma db push` applies the current Prisma schema directly.

## Automated tests

From `backend/`, run:

```sh
npm test
```

The test suite uses a separate test database and should not modify the local development database.

## Deploy on Render

The repository includes a Render Blueprint (`render.yaml`) that builds the React frontend and Node API into one web service. The API serves the frontend and stores SQLite data on a persistent disk.

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and connect this GitHub repository.
3. Review and apply the `support-ticket-system` service. Render generates the JWT secret. The persistent disk requires a paid web service; check Render's current pricing before applying.
4. Once the deploy finishes, open the service URL. Check `https://<your-service>.onrender.com/api/health` for `{"status":"ok"}`.

The production database starts empty. To add demo accounts, use Render's Shell for the service and run `cd backend && npm run db:seed`. The seed command creates the demo accounts documented above, so replace or remove them before sharing the live app with real users.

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
