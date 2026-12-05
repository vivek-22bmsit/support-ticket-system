# Support Ticket Management System

A full-stack support ticket application with role-based access for customers and administrators. Users can create and manage their own open tickets; administrators can review every ticket and update its status.

- **Source code:** [GitHub repository](https://github.com/vivek-22bmsit/support-ticket-system)
- **Live demo:** [Support Ticket System](https://support-ticket-system-0906.onrender.com/)

## Technology choices

- **Frontend:** React, Vite, Tailwind CSS v4, React Router, Axios, and Lucide icons.
- **Backend:** Node.js, Express, JWT authentication, bcryptjs password hashing, and Zod validation.
- **Database:** SQLite with Prisma v5 for local development and the assessment deployment.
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

The SQLite database file is local and ignored by Git. Use `npm run prisma:migrate` to apply schema changes during development. The checked-in migrations are also applied when the app starts on Render.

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

During submission checks, `npm test` stopped during Prisma migration setup with a SQLite `Schema engine error` before Jest ran. Frontend lint and production build pass; the backend integration suite still needs to be run successfully in a compatible environment.

## Free assessment deployment on Render

The Render Blueprint (`render.yaml`) builds and serves the frontend and API from one free web service. It uses SQLite and seeds the demo accounts and tickets each time the service starts, so you can try both customer and admin functionality without creating a separate database account.

1. In Render, choose New, then Blueprint, and connect this GitHub repository.
2. Apply the `support-ticket-system` service. Render generates the JWT secret automatically.
3. After deployment, open your Render service URL. The API health check is /api/health and should return status ok.

Render Free services sleep after 15 minutes without requests and may take about a minute to wake up. Their filesystem is temporary, so accounts and tickets you create can be cleared when the service sleeps or restarts. The startup seed restores the sample accounts and tickets for the next demo session. This setup is meant for an assessment demo, not long-term data storage. See [Render free service limits](https://render.com/docs/free).

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin - Arjun Sharma | `admin@example.com` | `Admin@123` |
| User — Vivek Kumar | `user1@example.com` | `User@123` |
| User — Rohan Kumar | `user2@example.com` | `User@123` |

These are public assessment-demo credentials. Use them only to demonstrate this project.

## Known limitations and future improvements

- The free assessment deployment uses temporary SQLite storage; do not use it for data that needs to persist.
- JWTs are bearer tokens, so production deployments should review token lifetime, storage, rotation, and revocation strategy.
- Useful next steps include pagination, audit history, password reset and email verification, rate limiting, and deployment-specific observability.

## AI assistance disclosure

Copilot AI assistance through Copilot SDK in VS Code was used to help scaffold the application and generate boilerplate. Frontend lint and production build were verified; see the automated tests section for the backend test-run limitation.
