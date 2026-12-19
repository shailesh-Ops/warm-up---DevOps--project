# Orbit Chat

A local-first, real-time chat application built with React, Vite, Node.js, Express, PostgreSQL, Redis and Socket.IO.

## 1. Requirements

- Node.js 22.x (20.19+ is the declared minimum) and npm 10+
- Docker Desktop with the WSL2 backend, or Docker Engine + the Compose plugin
- OpenSSL (for local Redis TLS certificates)
- 4 GB RAM minimum recommended for the complete local stack
- Ports available: `4000` (API), `8000` (web), `5433` (PostgreSQL host port), `6379` (Redis TLS host port), `8080` (pgAdmin)

## 2. Quick start: run the complete stack with Docker

Run these commands from the repository root (`orbit-chat/`).

### Step 1 — install application dependencies (for local development and tests)

```bash
npm ci
```

### Step 2 — create the API environment file

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Edit `apps/api/.env` before starting the stack:

- Replace `SESSION_SECRET` with a unique random value of at least 32 characters. Generate one with `openssl rand -base64 48`.
- Keep `DATABASE_URL` pointed at `postgres:5432` for Docker Compose.
- Keep `REDIS_URL` as `rediss://:redispass@redis:6379` unless you also change `REDIS_PASSWORD` to the same value.
- Keep `REDIS_TLS_CA_CERT_PATH=/certs/ca.crt` for the API container.
- For a local-only setup, change `PGADMIN_DEFAULT_EMAIL` and `PGADMIN_DEFAULT_PASSWORD` from their sample values.

The sample passwords are for a throw-away local development environment only. Do not use them in production.

### Step 3 — generate Redis TLS certificates

```bash
bash apps/api/scripts/gen-certs.sh
```

This creates `certs/` and `ca-private/`. The Redis server certificate includes `redis`, `localhost` and `127.0.0.1`. The CA private key stays in `ca-private/`; neither directory should be committed. These certificates are for local development, not production.

### Step 4 — build and start the stack

```bash
docker compose up --build -d
```

Check service status and logs:

```bash
docker compose ps
docker compose logs -f backend
```

Wait until PostgreSQL, Redis and the API are healthy. The API automatically applies numbered SQL migrations on startup (`AUTO_MIGRATE=1`).

### Step 5 — open the application

- Web app: <http://localhost:8000>
- API health: <http://localhost:4000/api/health>
- API index: <http://localhost:4000/api>
- pgAdmin: <http://localhost:8080>

Expected API health response:

```json
{"ok":true}
```

Register two separate users (for example, one in a normal browser and one in a private/incognito window) to test direct chat and real-time delivery.

## 3. Run the web app and API directly on your machine

Use this mode when you want Vite hot reload and Node watch mode. Keep PostgreSQL and Redis in Docker:

```bash
docker compose up -d postgres redis
```

Then edit `apps/api/.env` for host-run processes:

```dotenv
WEB_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://postgres:postgrespass@127.0.0.1:5433/orbit_chat
REDIS_URL=rediss://:redispass@127.0.0.1:6379
REDIS_TLS_CA_CERT_PATH=../../certs/ca.crt
```

The `REDIS_PASSWORD` value must match the password used by the Redis service. Run both app processes from the repo root:

```bash
npm run dev
```

- Vite frontend: <http://localhost:5173>
- API: <http://localhost:4000>

If you prefer a locally installed PostgreSQL/Redis instead of Docker, configure their connection URLs accordingly. Redis must either support TLS with a trusted certificate or use `redis://` with all Redis TLS certificate variables unset (development only).

## 4. Database migrations

The API applies migrations automatically by default. To apply them manually:

```bash
npm run db:migrate
```

To disable startup migrations, set `AUTO_MIGRATE=0` in `apps/api/.env` and run the migration command yourself after PostgreSQL is healthy.

## 5. Test and build commands

```bash
# API unit tests
npm test

# Frontend production build
npm run build

# Lint + API unit tests + frontend production build
npm run check

# Live API integration tests (requires API + PostgreSQL + Redis running)
npm run test:integration
```

Integration tests create disposable `@orbit.test` users and remove them afterward. Run them only against a dedicated development/test database, never production.

## 6. CI quality checks

Run the same core quality gates used by GitHub Actions:

```bash
npm ci
npm run lint
npm test
npm run build
npm audit --audit-level=high
```

Run live integration tests separately after starting the API, PostgreSQL and Redis:

```bash
npm run test:integration
```

The GitHub Actions workflow at `.github/workflows/ci.yml` runs lint, API unit tests, the frontend production build, dependency auditing, live API integration tests with PostgreSQL/Redis services, and both Docker image builds. It validates/builds images but does not publish or deploy them.

See [`docs/DEVOPS-CI-CD.md`](docs/DEVOPS-CI-CD.md) for workspace commands, CI/CD responsibilities, deployment handoff, secrets, release gates and operational limitations.

## 7. Stop and reset local services

Stop containers but preserve database data:

```bash
docker compose down
```

Delete all local database/cache/pgAdmin volumes (destructive; this removes local test data):

```bash
docker compose down -v
```

## 8. Repository structure

```text
orbit-chat/
├── apps/
│   ├── api/
│   │   ├── src/          # Express API, sessions, sockets, TLS and migrations
│   │   ├── sql/          # Versioned PostgreSQL migrations
│   │   ├── tests/        # Unit and live integration tests
│   │   └── Dockerfile
│   └── web/
│       ├── src/          # React UI and API client
│       └── Dockerfile
├── docs/                 # Architecture, API, QA and DevOps handoff\n├── .github/workflows/    # CI pipeline
├── docker-compose.yaml
└── package.json          # npm workspace scripts
```

## 9. Scope and limitations

- This is a single-API-instance application. Presence and Socket.IO fan-out are process-local; do not scale API replicas until shared presence, a Socket.IO Redis adapter and shared rate-limit storage are implemented.
- Messages are not end-to-end encrypted. Redis TLS protects the API-to-Redis connection; it does not provide end-to-end encryption.
- Email verification, password reset, account deletion, abuse reporting/moderation, formal retention policy, browser E2E automation, backups, monitoring and production deployment are not included in this local application handoff.
- The TLS certificates generated by the script are local development certificates only. Use certificates and secret-management practices appropriate to your production environment.

See `docs/ARCHITECTURE.md`, `docs/API.md` and `docs/QA-CHECKLIST.md` for implementation details and acceptance testing.
