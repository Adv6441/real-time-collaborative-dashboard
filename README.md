# TeamBoard — Real-time collaborative dashboard
A local demonstration of a shared task board using React, Express, PostgreSQL, JWT and Socket.IO.

## Run
Install Docker Desktop. Copy `.env.example` to `.env`, replace the secret with a random value of at least 32 characters, then run `docker compose up --build`. Open http://localhost:3000. Register an account. Open a second browser and register another account; add a task and verify both windows update. Toggle and delete tasks to test synchronization. Stop with `docker compose down`.

## Architecture
React sends authenticated HTTP requests to Express. PostgreSQL persists users and tasks. Passwords are hashed with bcrypt. Socket.IO broadcasts a change notification after a database write; clients fetch fresh task state. All registered users share one board by design.

## Limitations
Local prototype, not production-ready: no workspace isolation, rate limiting, password reset, token revocation, or deployment security hardening. Docker dependencies require internet access. Test the full flow before publishing. Do not commit `.env`.

## Development note
This starter project was created with AI assistance. Review and test the code before extending it.
