# QueueLess — Product Backlog

> **Product**: QueueLess · Bengaluru Govt. Hospital OPD Token Dispatch  
> **Product Owner / Scrum Master**: Sheshadri S (`@Sheshadri4433`)  
> **Target Deadline**: 8 December 2026 (CIA-3)  
> **Estimation Scale**: Fibonacci Story Points (`1, 2, 3, 5, 8`) | **Prioritization**: MoSCoW (`Must Have`, `Should Have`, `Could Have`, `Won't Have`)

---

## Backlog Summary

| Sprint | Stories | Committed Points | Completed Points | Status |
| :--- | :--- | :---: | :---: | :--- |
| **Sprint 1** (Dec 5–6) | `US-01` – `US-06` | 29 | 29 | Done |
| **Sprint 2** (Dec 6–7) | `US-07` – `US-12` | 36 | 36 | Done |
| **Sprint 3** (Dec 7–8) | `US-13` – `US-17` | 21 | 18 | In Progress |
| **Future / Deferred** | `US-18` | 2 *(uncommitted)* | 0 | Deferred |
| **Total (Committed)** | **17 stories** | **86** | **83** | **96.5% Complete** |

---

## 1. Public & Waiting-Hall Visitor Stories

### `US-01` — Browse Bengaluru Hospitals Directory with Area Filters
- **Story**: As a **Public Visitor**, I want to search and filter Bengaluru government hospitals by neighbourhood (`KR Market`, `Shivajinagar`, `Majestic`, `Malleshwaram`, `Jayanagar`) and view live waiting counts, so that I can choose the least crowded OPD before leaving home.
- **Priority**: Must Have
- **Story Points**: 3
- **Sprint**: Sprint 1 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `GET /api/hospitals` returns all 5 seeded hospitals with embedded `departments` and `totalWaiting`.
  - [x] `/hospitals` renders area filter chips and search input matching hospital names and neighbourhoods.
  - [x] Each hospital card displays department wait summaries and deep-links to booking (`/patient` / `/hospitals`) and the TV board (`/board/:hospitalId`).

### `US-02` — Zero-Login Fullscreen TV Waiting-Hall Split-Flap Board
- **Story**: As a **Waiting-Hall Visitor**, I want a zero-login fullscreen split-flap departure board showing every department's currently serving token, waiting count, and counter status with an audible chime, so that elderly and walk-in patients can follow turns easily inside the OPD hall.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 1 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `GET /api/public/board/:hospitalId` works without authentication.
  - [x] `/board/:hospitalId` joins Socket.io room `hospital:<hospitalId>` and updates `FlapNumber` tiles live on `queue:update` and `token:called`.
  - [x] Synthesized two-tone Web Audio station chime plays on `token:called` when sound is enabled (gated cleanly on user gesture).
  - [x] Fullscreen toggle and hospital switcher work cleanly on desktop and large screens.

### `US-03` — Multilingual Interface (English / Kannada / Hindi)
- **Story**: As a **Public Visitor or Patient**, I want to toggle the interface between English, Kannada (`ಕನ್ನಡ`), and Hindi (`हिन्दी`), so that local patients across Bengaluru can read token labels, statuses, and alerts in their preferred language.
- **Priority**: Should Have
- **Story Points**: 3
- **Sprint**: Sprint 1 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `LanguageContext` persists language choice and exposes `t` dictionary across Navbar, Patient Desk, Staff Console, and TV Board.
  - [x] Hospital and department records render Kannada `nameKn` alongside English `name`.
  - [x] Switching languages updates all labels immediately without page reload.

---

## 2. Patient Stories

### `US-04` — Patient Registration, JWT Login & Demo Quick-Fill
- **Story**: As a **Patient**, I want to register a patient pass or sign in with email and password, so that my OPD token slips and consultation history stay linked to my account securely.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 1 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `POST /api/auth/register` creates `role: "patient"` accounts and returns `{ token, user }` (`201 Created`).
  - [x] `POST /api/auth/login` authenticates credentials and returns JWT (`200 OK`); `GET /api/auth/me` restores session on reload.
  - [x] `/login` includes one-click demo pass stamps (`patient@queueless.in`, `staff@queueless.in`, `admin@queueless.in` / `Demo@123`).
  - [x] `401 Unauthorized` clears invalid token and redirects to `/login`.

### `US-05` — 3-Step OPD Token Booking, Live Wait Ring & "Leave Home Now" Alert
- **Story**: As a **Patient**, I want to book an OPD token in 3 steps, watch my live `peopleAhead` and `etaMinutes` update in real time, receive a "Leave Home Now" alert matched to my commute slider, and cancel or inspect past slips, so that I only travel to the hospital when my turn is near.
- **Priority**: Must Have
- **Story Points**: 8
- **Sprint**: Sprint 1 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] Patient selects hospital → open department → confirms and prints perforated token slip (`<PREFIX>-<000>`).
  - [x] Active slip displays `FlapNumber`, circular `LiveWaitRing` (pulses marigold + triggers vibration when `<= 3` ahead), and commute slider (`5–90 mins`) showing `"Leave Home Now"` when `etaMinutes <= travelMins`.
  - [x] `PATCH /api/tokens/:id/cancel` cancels an active waiting token and broadcasts `queue:update`.
  - [x] Past `done`, `skipped`, and `cancelled` tokens appear in the stamped history tab (`GET /api/tokens/me`).

### `US-09` — Atomic Token Numbering & One Active Token per Department Rule
- **Story**: As a **Patient**, I want the backend to guarantee unique sequential token numbers even under simultaneous clicks and prevent accidental duplicate bookings in the same department, so that queue fairness is preserved.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 2 | **Owner**: Shakeer S (`@smshakeer2007`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `POST /api/tokens` uses MongoDB atomic `findOneAndUpdate` with `$inc: { lastIssuedToken: 1 }` and rejects `closed` departments (`400`).
  - [x] Booking a second active (`waiting` or `serving`) token in the same department returns `409 Conflict` (enforced in code + MongoDB partial unique index).
  - [x] Patients can hold active tokens in *different* departments simultaneously.

---

## 3. Hospital Staff Stories

### `US-07` — Hospital-Scoped Staff Authentication & Queue Snapshot
- **Story**: As **Hospital Staff**, I want to log into the OPD Counter Console (`/staff`) and only see and control departments belonging to my assigned hospital, so that I cannot accidentally disrupt queues at another hospital.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 2 | **Owner**: Shakeer S (`@smshakeer2007`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `POST /api/auth/login` returns populated `user.hospital` summary for `role: "staff"`.
  - [x] `GET /api/queue/:departmentId` returns `department`, `hospital`, `currentServing`, `waitingQueue`, `skippedQueue`, and `stats`.
  - [x] `assertStaffHospitalScope` returns `403 Forbidden` if a staff user queries or mutates a department outside their assigned `hospital._id`.

### `US-08` — Counter Operations: Call Next (`Space`), Skip, Recall & Pause/Resume
- **Story**: As **Hospital Staff**, I want one-keystroke counter controls (**Call Next** via `Space`, **Skip**, **Recall**, and **Pause / Resume / Close**), so that I can move OPD queues rapidly without mouse friction.
- **Priority**: Must Have
- **Story Points**: 8
- **Sprint**: Sprint 2 | **Owner**: Shakeer S (`@smshakeer2007`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `POST /api/queue/:departmentId/next` completes current `serving` token (`done`), promotes lowest-number `waiting` token, updates `servedToday`, and rejects `paused`/`closed` counters (`400`).
  - [x] `POST /api/queue/:departmentId/skip` marks current `serving` token `skipped`, increments `skippedToday`, and promotes next waiting token.
  - [x] `POST /api/queue/:departmentId/recall` restores the most recently skipped token to `serving` (or re-calls active `serving` token).
  - [x] `PATCH /api/queue/:departmentId/status` toggles `open | paused | closed` and emits `queue:update`.

---

## 4. Admin Stories

### `US-11` — Citywide Analytics Dashboard & Aggregation Metrics
- **Story**: As an **Admin**, I want to view citywide OPD totals and 3 live charts (*Tokens Issued vs. Served per Hour*, *Average Queue Wait by Hospital*, *Department Load*), so that I can identify bottlenecks across Bengaluru government hospitals.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 2 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) & Shakeer S (`@smshakeer2007`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `GET /api/admin/stats` (restricted to `role: "admin"`) computes `totals`, `tokensByHour` (IST `+05:30` aggregation), `avgWaitByHospital`, and `departmentLoad`.
  - [x] `/admin` Overview renders count-up KPI tiles and 3 responsive Recharts visualizations with custom slip tooltips.

### `US-12` — Hospitals CRUD, Departments CRUD & Staff Account Provisioning
- **Story**: As an **Admin**, I want to create, edit, and delete hospitals and OPD departments, provision hospital-scoped staff accounts, and manage users, so that the platform can onboard new government clinics and counter operators.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 2 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) & Shakeer S (`@smshakeer2007`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `/api/hospitals` `POST`/`PUT`/`DELETE` and `/api/hospitals/:hospitalId/departments` `POST`/`PUT`/`DELETE` enforce `admin` role and unique `(hospital, prefix)` (`409` on duplicate prefix).
  - [x] `POST /api/admin/staff` creates `role: "staff"` accounts bound to a valid `hospitalId`.
  - [x] `DELETE /api/admin/users/:id` prevents an admin from deleting their own account (`400`).

---

## 5. System, Architecture, QA, Scrum & Delivery Stories

### `US-06` — API Contract, Design System & Frontend Mock Adapter
- **Story**: As a **Developer on the Team**, I want a complete `docs/API_CONTRACT.md` and a 1:1 frontend mock adapter (`VITE_USE_MOCK=true`), so that frontend and backend work can progress in parallel without blocking each other.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 1 | **Owner**: Nithin Kumar (`@Nithinkumaru777`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `docs/API_CONTRACT.md` documents every endpoint, payload, status code, ETA formula, and Socket.io event.
  - [x] `client/src/services/api.js` and `socket.js` support seamless switching between `VITE_USE_MOCK=true` and live Express/Socket.io.

### `US-10` — Real-Time Socket.io Room Engine & Rolling 10-Sample ETA
- **Story**: As a **System Architect**, I want Socket.io updates routed to scoped `hospital:<id>`, `dept:<id>`, and `user:<id>` rooms with deduplicated emissions and rolling 10-sample `avgServiceMins` recalculation, so that wait times stay accurate and browsers only receive relevant events.
- **Priority**: Must Have
- **Story Points**: 8
- **Sprint**: Sprint 2 | **Owner**: Shakeer S (`@smshakeer2007`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `server/src/sockets/index.js` validates `hospital:`, `dept:`, and `user:` room prefixes on `join`/`leave`.
  - [x] `emitQueueUpdate` and `emitTokenCalled` chain `.to()` calls to avoid duplicate deliveries to clients in both hospital and department rooms.
  - [x] `queueHelpers.js` updates `recentServiceDurations` (max 10 samples) and recomputes `avgServiceMins` on every `serving -> done` transition.

### `US-13` — Scrum Governance, Tracking Artifacts & GitHub Project Board
- **Story**: As the **Scrum Master**, I want structured backlog, sprint plans, daily worklogs (with an automated `scripts/worklog.sh`), standups, sprint reviews/retros, viva notes, and a GitHub Project board with milestones and labeled issues, so that team progress and accountability are transparent for CIA-3 evaluation.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 3 | **Owner**: Sheshadri S (`@Sheshadri4433`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `docs/scrum/` contains `PRODUCT_BACKLOG.md`, `SPRINT_PLAN.md`, `DAILY_WORKLOG.md`, `STANDUPS.md`, `SPRINT_REVIEW_AND_RETRO.md`, and `VIVA_NOTES.md`.
  - [x] `scripts/worklog.sh` regenerates per-member commit logs from `git log --author`.
  - [x] GitHub Project `"QueueLess Board"`, Milestones `Sprint 1–3`, and story issues created and synced with `dev`.

### `US-14` — Live 3-Minute Demo Script & Final Documentation Assembly
- **Story**: As the **Scrum Master**, I want a timed 3-minute `DEMO_SCRIPT.md` and a unified `docs/FINAL_DOCUMENTATION.md` indexing all team deliverables, so that the team delivers a cohesive CIA-3 presentation and submission.
- **Priority**: Must Have
- **Story Points**: 3
- **Sprint**: Sprint 3 | **Owner**: Sheshadri S (`@Sheshadri4433`) | **Status**: Done
- **Acceptance Criteria**:
  - [x] `docs/scrum/DEMO_SCRIPT.md` covers Public/TV Board, Patient, Staff, and Admin flows with live Socket.io updates in 3 minutes.
  - [x] `docs/FINAL_DOCUMENTATION.md` assembles abstract, problem statement, architecture, Scrum process, worklog, and clearly marked placeholders for pending Pre-Dev and QA/Deploy links.
  - [x] PR #23 from `docs/scrum-process` merged into `dev` and `main`.

### `US-15` — Pre-Dev System Architecture, ER Diagram & SRS
- **Story**: As the **Pre-Development Lead**, I want formal system architecture diagrams, ER diagram, data-flow diagrams, SRS, and wireframes in `docs/pre-dev/`, so that design decisions are documented before viva review.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 3 | **Owner**: `@PRAJWAL-GS77` | **Status**: Done
- **Acceptance Criteria**:
  - [x] Architecture, ER diagram, Sequence, DFD, RBAC, IEEE 830 SRS, Personas, Feasibility, and Market Research merged under `docs/pre-dev/` (`MARKET_RESEARCH.md`, `SRS.md`, `PERSONAS.md`, `SYSTEM_DESIGN.md`, `FEASIBILITY.md`, `VIVA_NOTES.md`).
  - [x] PR #25 from `docs/predev-analysis` merged into `dev`.

### `US-16` — Automated API Contract & End-to-End Test Suite
- **Story**: As the **QA & Testing Lead**, I want automated API tests in `/tests` and a test report in `docs/testing/`, so that every endpoint, RBAC guard, `409 Conflict` rule, and Socket.io event in `API_CONTRACT.md` is verified.
- **Priority**: Must Have
- **Story Points**: 5
- **Sprint**: Sprint 3 | **Owner**: `@prajwalart` | **Status**: Done
- **Acceptance Criteria**:
  - [x] Automated test suite (`server/tests/`, `client/src/tests/`, `tests/e2e/queueless.spec.js`) verifies Auth, Patient Token booking/cancel (`409`), Staff hospital scope (`403`), Admin CRUD, and live Socket.io updates (`49 / 49` passed, `90.32%` backend line coverage).
  - [x] Test execution summary (`docs/testing/TEST_REPORT.md`) and Playwright screenshots (`tests/e2e/screenshots/`) merged via PR #8 & PR #29.

### `US-17` — Cloud Deployment (Frontend, Backend & MongoDB Atlas)
- **Story**: As the **Tester / Deployer**, I want `/server` deployed with MongoDB Atlas and `/client` deployed with `VITE_USE_MOCK=false`, so that evaluators can access a live production URL during the demo.
- **Priority**: Should Have
- **Story Points**: 3
- **Sprint**: Sprint 3 | **Owner**: `@prajwalart` | **Status**: In Progress
- **Acceptance Criteria**:
  - [ ] Backend live URL responds `200 OK` on `/api/health` and serves seeded Bengaluru hospitals.
  - [x] Frontend live URL deployed on Vercel (`https://client-beta-snowy-64.vercel.app`, `9afed04`).
  - [ ] Full backend Render URL recorded in `docs/DEPLOYMENT.md` and `docs/FINAL_DOCUMENTATION.md`.

### `US-18` — SMS/WhatsApp Turn Alerts & Walk-in QR Kiosk Printout
- **Story**: As a **Patient without a Smartphone**, I want SMS/WhatsApp turn reminders and a walk-in QR slip printout at the hospital reception kiosk, so that non-smartphone patients receive the same wait visibility.
- **Priority**: Could Have *(Won't Have in Dec 8 release)*
- **Story Points**: 2
- **Sprint**: Backlog (Deferred) | **Owner**: Unassigned | **Status**: Deferred
- **Acceptance Criteria**:
  - [ ] Deferred beyond CIA-3 deadline (`8 Dec 2026`) to preserve core MERN + Socket.io stability.
