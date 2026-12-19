# QA and acceptance test checklist

**Do not mark these complete just because code exists.** A deployment candidate should be exercised with real PostgreSQL, Redis and browser sessions.

## Local setup

- [ ] Run `npm ci` from the repo root using Node 22.
- [ ] Copy `apps/api/.env.example` to `apps/api/.env`; generate a unique `SESSION_SECRET`.
- [ ] Generate local Redis TLS certificates with `bash apps/api/scripts/gen-certs.sh`.
- [ ] Start the complete local stack with `docker compose up --build -d`; the API applies migrations automatically.
- [ ] Alternatively, start only `postgres` and `redis` with Compose, set host-run database/Redis URLs, then run `npm run dev`.
- [ ] Check API `http://localhost:4000/api/health` returns `{ "ok": true }`.
- [ ] With the API running, `npm run test:integration` passes (register/login, CORS, chat, real-time).
- [ ] Open the web app from every address listed in `WEB_ORIGIN`; the browser console shows no CORS errors.
- [ ] Run `npm run check` (JavaScript syntax checks + API unit tests + Vite production build).

## Accounts

- [ ] Register Alice in normal Chrome session. Register Bob in incognito/private profile.
- [ ] Reject duplicate Alice email regardless of letter case; reject password under 10 chars.
- [ ] Sign in with valid password; reject invalid password without leaking user existence.
- [ ] Refresh a logged-in page and verify session persists; sign out and verify session ends.
- [ ] In another tab with same browser session, log out and confirm that session's socket disconnects.
- [ ] Edit display name, status and bio. Confirm data persists after refresh.

## Messaging

- [ ] Search Bob; start a direct conversation. Start the same conversation again: no duplicate created.
- [ ] Send 2 messages. See near-instant delivery in both browsers without page refresh.
- [ ] Group with Alice, Bob and a third account can send/receive messages.
- [ ] Check online badge/typing indicator; check disconnect/online status change.
- [ ] Edit own message; other user sees edit. Delete own message; other user sees tombstone.
- [ ] Add and remove ❤️/👍 reactions. User B cannot edit A's messages.
- [ ] Unread count increases on B while another chat is selected. Opening unread chat resets count.
- [ ] Read indicators update when B opens Alice's message.
- [ ] Load more than 40 messages; older pages load without duplicates or skipped rows.
- [ ] Disconnect B's internet briefly, send a message from A, reconnect B; latest messages resync.
- [ ] Group owner leaves and ownership passes to another member; group remains usable.
- [ ] Directly request messages from an unjoined conversation UUID; expect 404.

## UI

- [ ] Test at mobile widths 320, 375, 390, 430px and tablet widths 768, 1024px.
- [ ] Test desktop at 1280px and 1920px. No horizontal overflow, clipped menus or hidden send buttons.
- [ ] Enter sends; Shift+Enter inserts a line break; mobile keyboard sends via button.
- [ ] Modals close with Escape; interactive elements have discernible labels; focus visible.
- [ ] Validate long chat names, long messages, multiline messages, large groups and empty results.
- [ ] Test Chrome, Edge, Firefox and mobile browsers when available.

## Release considerations (not built into the app)

- [ ] Define origin + browser cookie topology, session secret rotation plan and secure runtime settings.
- [ ] Resolve account recovery/email verification, abuse controls, account deletion, retention and legal requirements.
- [ ] Run dependency, security, integration and accessibility scans.
- [ ] Decide whether to stay one API process or implement shared socket presence + adapter and rate limits before scaling.
- [ ] DevOps engineer separately provisions runtime/services, TLS, backups, monitoring and deployment path.

## Verification status

Do not treat this checklist as passed until it has been run against the current checkout. Lint, unit tests and a production frontend build can be run with `npm run check`. Integration tests require the API, PostgreSQL and Redis to be running and use `npm run test:integration`. Browser-level UI testing, cross-browser QA and the manual checklist above remain manual acceptance work.


## Automated CI quality gates

- [ ] `npm ci` installs the monorepo from the committed lockfile.
- [ ] `npm run lint` passes.
- [ ] `npm test` passes API unit tests.
- [ ] `npm run build` creates the frontend production bundle.
- [ ] `npm audit --audit-level=high` passes or findings are formally triaged.
- [ ] Live API integration tests pass against disposable PostgreSQL and Redis services.
- [ ] API and web Docker images build successfully.
- [ ] GitHub branch protection requires both CI jobs before merge.

See `docs/DEVOPS-CI-CD.md` for the exact workflow, scope of each check and deployment responsibilities.
