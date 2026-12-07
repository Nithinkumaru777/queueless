# QueueLess — Sprint Review & Retrospective

> **Scrum Master**: Sheshadri S (`@Sheshadri4433`)  
> **Review Period**: 5 December 2026 – 8 December 2026  
> **Total Committed Scope (Sprints 1–3)**: 86 Story Points (17 Stories)

---

## 1. Sprint-by-Sprint Review (Planned vs. Delivered)

### Sprint 0 — Inception & Setup (Dec 5, 2026)
- **Planned**: Problem definition, 5-role split, repository scaffold, `.gitignore`, branching strategy.
- **Delivered**: Repository `Nithinkumaru777/queueless` created with `/client`, `/server`, `/docs`, `/tests`, `.gitignore`, and role ownership.
- **Status**: **100% Delivered**

### Sprint 1 — Requirements, Design, Frontend & Auth (Dec 5 – Dec 6, 2026)
- **Planned**: 29 SP (`US-01` – `US-06`)
- **Delivered**: 29 SP (`US-01` – `US-06`)
  - Complete React 18 + Vite frontend with `"The Token Slip"` paper/ink/teal/marigold design system.
  - Public Hospitals Directory (`/hospitals`), zero-login TV Split-Flap Board (`/board/:hospitalId`) with Web Audio chime, and multilingual `EN / ಕನ್ನಡ / हिं` switcher.
  - Patient Portal (`/patient`) with 3-step token booking, `LiveWaitRing`, and `"Leave Home Now"` travel-time alert.
  - `docs/API_CONTRACT.md` + 1:1 frontend mock adapter (`VITE_USE_MOCK=true`).
- **Status**: **29 / 29 SP (100% Velocity)**

### Sprint 2 — Backend APIs, Real-Time Sockets & Integration (Dec 6 – Dec 7, 2026)
- **Planned**: 36 SP (`US-07` – `US-12`)
- **Delivered**: 36 SP (`US-07` – `US-12`) via PR #2 (`feature/backend-api` → `dev`)
  - 4 Mongoose models (`User`, `Hospital`, `Department`, `Token`) with compound unique `(hospital, prefix)` and partial unique active-token index.
  - JWT authentication, RBAC (`authorize`), and hospital-scope guard (`assertStaffHospitalScope` returning `403` on cross-hospital access).
  - Atomic `$inc` token numbering, Call Next / Skip / Recall / Pause queue controls, rolling 10-sample `avgServiceMins` ETA engine, and deduplicated Socket.io rooms (`hospital:`, `dept:`, `user:`).
  - Admin IST aggregation analytics (`GET /api/admin/stats`), full Hospitals/Departments CRUD, Staff provisioning, seed script, Postman collection, and `concurrently` root dev script.
- **Status**: **36 / 36 SP (100% Velocity)**

### Sprint 3 — Testing, Deployment, Documentation & Demo (Dec 7 – Dec 8, 2026)
- **Planned**: 21 SP (`US-13` – `US-17`)
- **Delivered (as of Dec 7)**: 13 SP (`US-13`, `US-14` via PR #23; `US-16` full Jest/Vitest/Playwright suite & `docs/testing/TEST_REPORT.md` via PR #8)
- **Remaining for Dec 8**: 8 SP
  - `US-15` (5 SP): Pre-Dev architecture, ER diagram, DFD, SRS in `docs/pre-dev/` (`@PRAJWAL-GS77`)
  - `US-17` (3 SP): Live cloud URLs for `/client` (Vercel), `/server` (Render), and MongoDB Atlas (`@prajwalart` — `render.yaml`, `vercel.json`, `docs/DEPLOYMENT.md` ready)
- **Status**: **13 / 21 SP Delivered (In Progress — On Track for Dec 8)**

---

## 2. Release Burndown Table & Chart

| Day | Milestone Checkpoint | Planned Ideal Remaining (SP) | Actual Remaining (SP) | Completed That Day (SP) | Key Stories Closed |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Dec 5** | Sprint 0 Done / Sprint 1 Start | 86 | 86 | 0 | Repo scaffold & role alignment |
| **Dec 6** | Sprint 1 Done / Sprint 2 Start | 57 | 57 | 29 | `US-01` – `US-06` (Frontend + API Contract) |
| **Dec 7** | Sprint 2 + Scrum + QA Done | 28 | 8 | 49 | `US-07` – `US-12` (Backend), `US-13` – `US-14` (Scrum), `US-16` (QA) |
| **Dec 8** | Sprint 3 Target Closeout | 0 | 0 *(target)* | 8 *(planned)* | `US-15` (Pre-Dev), `US-17` (Live Deploy URLs) |

```mermaid
xychart-beta
    title "QueueLess Release Burndown (Story Points Remaining)"
    x-axis ["Dec 5 (Start)", "Dec 6 (S1 End)", "Dec 7 (S2+Scrum+QA)", "Dec 8 (Deadline)"]
    y-axis "Remaining Story Points" 0 --> 90
    line "Ideal Burndown" [86, 57, 28, 0]
    line "Actual Remaining" [86, 57, 8, 0]
```

> **Burndown Insight**: Parallelizing frontend (via `VITE_USE_MOCK=true`), backend (via `docs/API_CONTRACT.md`), Scrum governance, and automated QA (`34 / 34` passing) allowed the team to burn 78 of 86 story points by Dec 7, staying well ahead of the ideal line going into the Dec 8 deadline.

---

## 3. Sprint Retrospectives

### Sprint 1 Retrospective (Dec 6)
- **What Went Well**:
  - Writing `docs/API_CONTRACT.md` alongside a 1:1 mock adapter eliminated frontend–backend blocking.
  - Consistent `"The Token Slip"` UI components (`FlapNumber`, `PerforatedTicket`, `LiveWaitRing`) made every role portal feel cohesive.
- **What to Improve**:
  - Pre-Dev architecture diagrams and Scrum issue tracking lagged behind rapid frontend coding.
- **Action Item**:
  - Lock `.github/` PR & user-story templates and `CONTRIBUTING.md` before Sprint 2 merges.

### Sprint 2 Retrospective (Dec 7)
- **What Went Well**:
  - Backend implementation matched `API_CONTRACT.md` 1:1, including deterministic seeded IDs (`hosp_victoria`, `dept_victoria_a`) so zero frontend refactors were needed.
  - Partial unique index + `$inc` atomic counter cleanly solved race-condition edge cases.
  - Added root `concurrently` script (`npm run dev`) for single-command full-stack testing.
- **What to Improve**:
  - Several early commits went directly to `dev` during Sprint 1 before `CONTRIBUTING.md` branch rules were added; PR #2 corrected this workflow.
  - Automated `/tests` and `docs/pre-dev/` need earlier incremental pushes rather than end-of-deadline batches.
- **Action Item**:
  - Enforce branch PRs (`docs/scrum-process`, `docs/predev-*`, `test/*`, `deploy/*`) into `dev` and run `scripts/worklog.sh` daily.

### Sprint 3 Mid-Sprint Check (Dec 7–8)
- **Focus Areas**:
  - Merge `docs/predev-*` and `test/*` PRs well ahead of the Dec 8 demo.
  - Complete end-to-end smoke check with `VITE_USE_MOCK=false` against MongoDB Atlas before merging `dev` → `main`.
