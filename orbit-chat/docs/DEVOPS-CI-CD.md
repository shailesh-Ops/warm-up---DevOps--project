# DevOps Engineering & CI/CD Handoff

## 1. Purpose and ownership

This document defines the engineering quality gates and the operational handoff for Orbit Chat.

| Area | Primary owner | Expected evidence |
|---|---|---|
| Application features and business logic | Developer | Reviewed source changes and passing tests |
| API validation and authorization | Developer | Unit and integration test results |
| Frontend production compilation | Developer | Successful Vite production build |
| Automated quality pipeline | DevOps + Developer | Successful GitHub Actions run |
| Dependency vulnerability monitoring | DevOps | `npm audit` report and remediation |
| Container build and runtime configuration | DevOps | Successful image builds and health checks |
| Environment variables and secrets | DevOps | Secure environment configuration |
| Production infrastructure and release | DevOps | Deployment record and rollback plan |
| Backups, monitoring and incident response | DevOps | Verified operational runbooks |

A green pipeline is evidence that the configured automated checks passed. It is not proof that every browser, business workflow, security property or production environment has been manually validated.

## 2. Repository and npm workspaces

This repository is an npm workspaces monorepo:

- Root workspace: `orbit-chat`
- API workspace: `@orbit/api` at `apps/api`
- Web workspace: `@orbit/web` at `apps/web`

Run workspace-aware commands from the repository root. Do not run `npm install` independently inside each workspace in CI. Commit `package-lock.json` and use `npm ci` for reproducible installs.

| Command | Scope |
|---|---|
| `npm ci` | Installs the complete lockfile-defined monorepo |
| `npm run lint` | Syntax-checks JavaScript source files in both workspaces |
| `npm test` | API unit tests |
| `npm run test:integration` | Live API integration tests |
| `npm run build` | Web production build |
| `npm run check` | API unit tests and web production build |
| `npm run audit` | Dependency audit; fails on high or critical findings |
| `npm run test:all` | Lint, API unit tests and web production build |

Workspace-specific examples:

```bash
npm run test --workspace=@orbit/api
npm run test:integration --workspace=@orbit/api
npm run build --workspace=@orbit/web
npm run lint --workspace=@orbit/api
```

The frontend currently has no dedicated component-test runner or browser E2E suite. Vite's production build parses and compiles its JSX; the root lint command currently performs JavaScript syntax checks, not full ESLint rules or JSX style analysis. Do not describe it as ESLint.

## 3. CI pipeline

Workflow: `.github/workflows/ci.yml`

Triggers:
- Pull requests
- Pushes to `main` and `master`
- Manual `workflow_dispatch`

### Quality job

1. Checks out source.
2. Sets up Node.js 22 and npm cache.
3. Runs `npm ci`.
4. Runs `npm run lint`.
5. Runs API unit tests.
6. Builds the frontend for production.
7. Runs `npm audit --audit-level=high`.
8. Starts PostgreSQL and Redis service containers.
9. Starts the API; startup migrations apply to the isolated CI database.
10. Waits for `/api/health`.
11. Runs live API integration tests.
12. Prints API logs if the job fails.

### Docker job

Builds both images without publishing them:
- `orbit-chat-api:ci`
- `orbit-chat-web:ci`

A successful image build validates the Docker build context and Dockerfiles. It does not publish or deploy images.

### Merge/release gate

Do not merge a pull request when a required CI job fails. Configure GitHub branch protection to require the `Lint, tests, build and dependency audit` and `Build container images` checks.

## 4. Local developer verification

Run from `orbit-chat/`:

```bash
npm ci
npm run lint
npm test
npm run build
npm audit --audit-level=high
```

Run integration tests only after the API, PostgreSQL and Redis are running and configured with a dedicated disposable test database:

```bash
npm run test:integration
```

The integration suite creates temporary `@orbit.test` accounts and removes test records. Never point it at production data.

For a single local full-stack verification, follow the setup in the root README and `docs/QA-CHECKLIST.md`.

## 5. Environment and secrets

The API requires:

- `DATABASE_URL`
- `REDIS_URL`
- `SESSION_SECRET` (at least 32 characters)
- `WEB_ORIGIN`
- `NODE_ENV`

Other optional/runtime settings are documented in `docs/ARCHITECTURE.md` and `apps/api/REDIS-TLS.md`.

Operational rules:

- Store production values in the deployment platform's secret manager or protected CI/CD environment.
- Never commit `.env` files, database credentials, Redis passwords, private keys or production certificates.
- Never put secrets in `VITE_*` variables; Vite values are embedded in public browser assets.
- Use HTTPS for public traffic and TLS for Redis/database connections where supported.
- Use separate credentials and databases for development, test and production.
- Rotate secrets using a planned procedure; changing a session secret invalidates existing sessions.
- Set `TRUST_PROXY=1` only when the API is behind a trusted proxy that correctly sets forwarded headers.

CI uses disposable credentials and isolated service containers. Those values are not production secrets.

## 6. Deployment procedure (CD handoff)

The repository currently contains CI validation and container image build jobs. It does **not** contain an automated production deployment because no hosting provider, registry, production environment, domain, or deployment credentials were supplied. Do not claim production CD is configured until a real target is connected.

Before enabling deployment:

1. Select the runtime platform and container registry.
2. Create separate staging and production environments.
3. Configure registry and deployment credentials as protected environment secrets.
4. Publish immutable images tagged with the commit SHA; avoid relying only on `latest`.
5. Configure production API environment variables and TLS certificates in the platform secret manager.
6. Provision PostgreSQL and Redis with persistent storage, network restrictions and TLS.
7. Restrict public access to the required web/API ports; keep database and Redis private.
8. Deploy to staging only after all CI checks pass.
9. Run migrations and staging smoke tests.
10. Promote the same image digest to production after approval.
11. Verify API health, frontend availability, login and real-time messaging.
12. Keep the previous known-good image available for rollback.

### Release acceptance checks

- [ ] Required GitHub Actions checks pass on the exact release commit.
- [ ] High/critical dependency audit findings are resolved or formally reviewed and accepted.
- [ ] Both container images build successfully.
- [ ] Production secrets are configured outside source control.
- [ ] Database migrations are reviewed and a backup exists before schema changes.
- [ ] Staging smoke tests pass.
- [ ] Production health endpoint returns HTTP 200 with `{"ok":true}`.
- [ ] Login, logout, chat send/receive and Socket.IO reconnect are verified.
- [ ] Logs and alerts are available to the on-call owner.
- [ ] Rollback image and database recovery procedure are known.

## 7. Testing strategy and coverage boundaries

| Layer | Current automation | Required environment |
|---|---|---|
| API unit tests | Node.js built-in test runner | Node.js |
| API integration tests | HTTP/API, auth, CORS, chat and real-time checks | Running API, PostgreSQL, Redis |
| Frontend compile/build | Vite production build | Node.js |
| JavaScript syntax | Root lint script | Node.js |
| Dependency audit | npm audit | npm registry access |
| Docker image build | GitHub Actions Docker job | Docker Buildx |
| Browser E2E | Not currently automated | Browser runner and test stack |
| Accessibility | Manual QA checklist | Browser and assistive technology |
| Load/performance | Not currently automated | Representative staging environment |
| Production recovery | Operational exercise required | Backups and production-like environment |

Recommended next quality improvements:
- Add ESLint with React and accessibility rules.
- Add frontend unit/component tests (for example, Vitest and React Testing Library).
- Add Playwright browser E2E tests for registration, login, direct/group messaging, message editing/deletion and logout.
- Add coverage reporting and agreed thresholds only after a baseline is measured.
- Add container vulnerability scanning and an SBOM.
- Add staging deployment, smoke tests and approval-gated production promotion once the hosting target is selected.

## 8. Important architecture / scaling constraints

The current application is designed for one API process. Presence and Socket.IO fan-out are process-local, and authentication rate-limit counters are in memory. Do not scale to multiple API replicas until shared presence, a Socket.IO Redis adapter and a shared rate-limit store are implemented and tested.

PostgreSQL and Redis are required runtime dependencies. The API health endpoint checks both. The API startup applies migrations automatically unless `AUTO_MIGRATE=0`.

## 9. Troubleshooting CI failures

| Failure | What to check |
|---|---|
| `npm ci` fails | Lockfile consistency, Node/npm version and registry availability |
| Lint fails | JavaScript syntax error shown with the affected file |
| Unit tests fail | Assertion output and recent API changes |
| Web build fails | Vite/React compile error and missing frontend dependencies |
| `npm audit` fails | Vulnerable dependency path; update/replace dependency and regenerate lockfile |
| API health never becomes ready | PostgreSQL/Redis service health, environment variables, migration logs |
| Integration tests fail | API logs, origin config, test database and session configuration |
| Docker build fails | Dockerfile paths, workspace manifests, lockfile and build context |

## 10. Definition of done

A change is ready for review when the relevant tests pass locally and the lockfile is committed for dependency changes.

A release candidate is ready for staging when all required CI checks and both image builds pass.

A production release is complete only after deployment, smoke tests, health verification, monitoring handoff and rollback readiness have been confirmed. CI success alone does not mean production deployment is complete.
