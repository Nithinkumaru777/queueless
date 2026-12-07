# QueueLess — Testing, CI/CD & Deployment Viva Notes

## 1. Unit vs. Integration vs. End-to-End (E2E) Testing

| Dimension | Unit Testing | Integration Testing | End-to-End (E2E) Testing |
| :--- | :--- | :--- | :--- |
| **What is tested?** | Individual functions or UI components in isolation | Multiple modules working together (e.g., Express routes + middleware + Mongoose + MongoDB) | Complete user journeys across real browser, frontend, backend API, database, and WebSockets |
| **QueueLess Examples** | `FlapNumber.test.jsx`, `ProtectedRoute.test.jsx`, `LoginPage.test.jsx`, `TicketETA.test.jsx` | `auth.test.js`, `rbac.test.js`, `tokens.test.js`, `queue.test.js`, `admin.test.js` | `tests/e2e/queueless.spec.js` (Patient + Staff dual-browser Socket.io test, Admin CRUD, Public Board) |
| **Tools Used** | Vitest + React Testing Library + `jsdom` | Jest + Supertest + `mongodb-memory-server` | Playwright (Chromium) |
| **Speed & Cost** | Fastest (~3 seconds), zero network/DB | Fast (~5–10 seconds), in-memory DB | Slower (~20–40 seconds), boots full stack |

### Why `mongodb-memory-server`?
- Every Jest run spins up a clean, ephemeral MongoDB instance in memory.
- Tests never pollute production or local dev databases, and run identically on developer laptops and GitHub Actions CI runners without requiring a running `mongod` service.

---

## 2. Key Backend Behaviors Verified

1. **Atomic Token Issuing (`Promise.all` Concurrency Test):**
   - `Department.findOneAndUpdate({ _id, status: { $ne: 'closed' } }, { $inc: { lastIssuedToken: 1 } }, { new: true })` executes atomically at the MongoDB document level.
   - Our concurrency test fires 5 simultaneous `POST /api/tokens` requests and asserts all 5 patients receive unique sequential numbers (`1..5`) with zero duplicates.
2. **One Active Token Per Patient Per Department:**
   - Enforced at both the controller check and a MongoDB partial unique index (`status: { $in: ['waiting', 'serving'] }`), returning `409 Conflict` on duplicate booking.
3. **Hospital-Scoped RBAC (`staff`):**
   - `assertStaffHospitalScope(req.user, dept.hospital)` ensures Victoria Hospital staff (`staff@queueless.in`) get `200 OK` on Victoria queues and `403 Forbidden` on Bowring Hospital queues.
4. **ETA Math:**
   - `etaMinutes = peopleAhead * avgServiceMins`. Verified for `0`, `1`, and `2` patients ahead.

---

## 3. CI/CD Pipeline (`.github/workflows/ci.yml`)

- **Triggers:** Every `push` and `pull_request` targeting `dev` or `main`.
- **Jobs:**
  1. `backend-tests`: Installs `server/` dependencies (`npm ci`) and runs `npm test` (Jest + Supertest + `mongodb-memory-server`).
  2. `frontend-tests`: Installs `client/` dependencies (`npm ci`), runs `npm test` (Vitest + RTL), and runs `npm run build` (Vite production bundle check).
- **Benefit:** Broken PRs are blocked before merging into `dev` or `main`.

---

## 4. Free-Tier Production Deployment Architecture

```text
[ User Browser / TV Board ]
        │
        ├── HTTPS (Static SPA + /vercel.json rewrite) ──▶ Vercel (client/)
        │
        └── HTTPS REST (/api/*) + WSS (Socket.io) ─────▶ Render Free Web Service (server/)
                                                               │
                                                               └── TLS (mongodb+srv://) ──▶ MongoDB Atlas (M0 Free Tier)
```

- **CORS & WebSockets:** `server/src/app.js` and `server/src/sockets/index.js` both parse `CLIENT_URL` (supporting comma-separated origins) so the Vercel production domain can call `/api/*` and upgrade to WebSockets (`wss://`).
- **SPA Routing:** `client/vercel.json` rewrites all routes (`/(.*)`) to `/index.html` so refreshing `/patient`, `/staff`, `/admin`, or `/board/hosp_victoria` never returns a 404.
- **Cold-Start Mitigation:** Render's free tier spins down after 15 minutes of inactivity. A free **UptimeRobot** or **cron-job.org** HTTP monitor pinging `GET https://<render-url>/api/health` every 10–14 minutes keeps the server warm during live demos.
