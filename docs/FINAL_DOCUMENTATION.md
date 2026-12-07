# QueueLess — Final Project Documentation

> **Project Title**: QueueLess · Digital OPD Token Dispatch for Bengaluru Government Hospitals  
> **Course / Assessment**: Backend Development — CIA-3 Project  
> **Submission Deadline**: 8 December 2026  
> **Repository**: [https://github.com/Nithinkumaru777/queueless](https://github.com/Nithinkumaru777/queueless)  
> **Compiled by**: Sheshadri S (`@Sheshadri4433`), Scrum Master

---

## 1. Abstract

**QueueLess** is a full-stack **MERN + Socket.io** web application built to modernize outpatient department (OPD) queue management across major Bengaluru government hospitals (**Victoria Hospital**, **Bowring & Lady Curzon**, **K.C. General**, **Vani Vilas**, and **Jayanagar General Hospital**). Instead of patients standing in crowded hospital corridors for hours without visibility, QueueLess issues numbered digital OPD token slips (`A-047`, `B-019`) paired with live wait estimates (`ETA = peopleAhead × avgServiceMins`), a commute-aware **"Leave Home Now"** alert, a keyboard-driven **Staff OPD Console** (`Space` → Call Next), an **Admin Analytics Ledger**, and zero-login fullscreen **TV Waiting-Hall Split-Flap Boards** (`/board/:hospitalId`) synchronized in real time via scoped Socket.io rooms.

---

## 2. Problem Statement

Outpatient wings in Bengaluru's public hospitals serve hundreds of patients every morning across General Medicine, Pediatrics, Orthopedics, ENT, Cardiology, and Dermatology. Without real-time queue transparency:
1. Patients and senior citizens arrive hours before counters open, worsening hallway crowding.
2. Walk-in and returning visitors lack clarity on which token number is currently serving or how quickly a counter is moving.
3. Staff need fast, low-friction counter controls that isolate operations strictly to their assigned hospital.
4. Administrators lack live, hour-by-hour throughput visibility across hospitals and departments.

QueueLess addresses all four gaps using an accessible, multilingual (**English / ಕನ್ನಡ / हिन्दी**) *"Token Slip"* interface backed by atomic MongoDB token numbering and WebSocket room broadcasts.

---

## 3. Team Roles & Ownership

| Role | Team Member | GitHub | Scope & Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Front-End Lead** | Nithin Kumar | `@Nithinkumaru777` | `/client` React 18 + Vite UI, *"The Token Slip"* design system, mock adapter, Socket.io client, `docs/API_CONTRACT.md`, `CONTRIBUTING.md`, `README.md` |
| **Back-End Lead** | Shakeer S | `@smshakeer2007` | `/server` Express REST API, Mongoose models & partial unique indexes, JWT/RBAC/hospital-scope middleware, atomic `$inc` token engine, rolling ETA, Socket.io rooms, seed script, `docs/QueueLess.postman_collection.json`, `server/VIVA_NOTES.md` |
| **Pre-Development Lead** | `[Teammate — Pre-Dev]` | `[Pending GitHub Handle]` | `docs/pre-dev/` — System architecture diagrams, ER diagram, DFDs, SRS, wireframes *(Pending PR)* |
| **Scrum Master** | Sheshadri S | `@Sheshadri4433` | `docs/scrum/*`, `scripts/worklog.sh`, `docs/FINAL_DOCUMENTATION.md`, GitHub Project Board (`QueueLess Board`), sprint tracking & demo coordination |
| **QA & Testing / Deployer** | `[Teammate — Tester]` | `[Pending GitHub Handle]` | `/tests`, `docs/testing/` — Automated API contract & E2E test suite, test report, and cloud deployment *(Pending PR)* |

---

## 4. Technical Architecture & Core Guarantees

- **Frontend (`/client`)**: React 18, Vite 6, React Router v6, Tailwind CSS v3, Framer Motion, GSAP + ScrollTrigger, Lenis, Recharts, Axios, Socket.io Client, Web Audio synthesized station chime.
- **Backend (`/server`)**: Node.js, Express 4, MongoDB + Mongoose 8, JWT (`bcryptjs` + `jsonwebtoken`), `express-validator`, `helmet`, `express-rate-limit`, Socket.io 4.
- **Domain & Concurrency Safeguards**:
  - **Atomic Sequential Tokens**: `Department.findOneAndUpdate(..., { $inc: { lastIssuedToken: 1 } })` prevents duplicate token numbers under concurrent bookings.
  - **One Active Token per Department**: Enforced via controller check (`409 Conflict`) and a MongoDB partial unique index on `{ patient: 1, department: 1 }` filtered to `status ∈ ['waiting', 'serving']`.
  - **Hospital-Scoped Staff Guard**: `assertStaffHospitalScope` returns `403 Forbidden` if a staff account attempts to control another hospital's queue.
  - **Rolling 10-Sample ETA**: `etaMinutes = peopleAhead × avgServiceMins`, where `avgServiceMins` is updated from the last 10 completed consultations (`default: 6` mins).
  - **Deduplicated Socket.io Rooms**: Chained `.to('hospital:<id>').to('dept:<id>')` emissions prevent duplicate events on clients subscribed to both rooms.

---

## 5. Scrum Process Summary

QueueLess was executed across **Sprint 0 (Setup)** and **Sprints 1–3 (Dec 5 – Dec 8, 2026)** using GitHub flow into `dev`, Conventional Commits, daily 15-minute stand-ups, and automated commit worklog tracking.

| Artifact | Purpose | Link |
| :--- | :--- | :--- |
| **Product Backlog** | 18 user stories across all roles with acceptance criteria, MoSCoW priority, and Fibonacci story points | [`docs/scrum/PRODUCT_BACKLOG.md`](./scrum/PRODUCT_BACKLOG.md) |
| **Sprint Plan** | Sprint 0–3 goals, story owners, story points, and Definition of Done | [`docs/scrum/SPRINT_PLAN.md`](./scrum/SPRINT_PLAN.md) |
| **Daily Worklog** | Dec 5–8 per-member hours, tasks, blockers, and `git log --author` commit ledger | [`docs/scrum/DAILY_WORKLOG.md`](./scrum/DAILY_WORKLOG.md) |
| **Worklog Script** | Bash script regenerating the commit ledger from `git log` | [`scripts/worklog.sh`](../scripts/worklog.sh) |
| **Daily Stand-ups** | Daily Yesterday / Today / Blockers log across all 5 members | [`docs/scrum/STANDUPS.md`](./scrum/STANDUPS.md) |
| **Sprint Review & Retro** | Planned vs. delivered review, release burndown table + Mermaid chart, and retrospectives | [`docs/scrum/SPRINT_REVIEW_AND_RETRO.md`](./scrum/SPRINT_REVIEW_AND_RETRO.md) |
| **Demo Script** | Timed 3-minute live walkthrough of TV Board, Patient, Staff, and Admin portals | [`docs/scrum/DEMO_SCRIPT.md`](./scrum/DEMO_SCRIPT.md) |
| **Scrum Viva Notes** | 1-page Scrum/Agile glossary and project application Q&A | [`docs/scrum/VIVA_NOTES.md`](./scrum/VIVA_NOTES.md) |

### Velocity Snapshot (as of 7 Dec 2026)
- **Sprint 1 (Dec 5–6)**: `29 / 29 SP` delivered (`100%` — Frontend & API Contract)
- **Sprint 2 (Dec 6–7)**: `36 / 36 SP` delivered (`100%` — Backend APIs, Sockets & Integration via PR #2)
- **Sprint 3 (Dec 7–8)**: `8 / 21 SP` delivered (`US-13`, `US-14` Scrum & Docs); `13 SP` remaining (`US-15` Pre-Dev, `US-16` QA, `US-17` Deployment)

---

## 6. Pre-Development & Architecture Docs (`docs/pre-dev/`)

> **Status**: _Pending teammate PR (`docs/predev-*` → `dev`). Update links below once `[Teammate — Pre-Dev]` merges `docs/pre-dev/`._

- [ ] **System Architecture Diagram**: `docs/pre-dev/ARCHITECTURE.md` *(pending push)*
- [ ] **ER Diagram & Database Design**: `docs/pre-dev/ER_DIAGRAM.md` *(pending push)*
- [ ] **Software Requirements Specification (SRS)**: `docs/pre-dev/SRS.md` *(pending push)*
- [ ] **UI Wireframes & User Flows**: `docs/pre-dev/WIREFRAMES.md` *(pending push)*

---

## 7. API Contract & Backend Reference

- **REST & Socket.io Contract**: [`docs/API_CONTRACT.md`](./API_CONTRACT.md)
- **Postman Collection**: [`docs/QueueLess.postman_collection.json`](./QueueLess.postman_collection.json)
- **Backend Technical & Viva Notes**: [`server/VIVA_NOTES.md`](../server/VIVA_NOTES.md)
- **Contribution & Branching Guide**: [`CONTRIBUTING.md`](../CONTRIBUTING.md)

---

## 8. QA Testing & Verification (`docs/testing/` & `/tests`)

> **Status**: _Pending teammate PR (`test/*` → `dev`). Update results below once `[Teammate — Tester]` merges `/tests` and `docs/testing/`._

- [ ] **Automated API Test Suite**: [`tests/`](../tests/README.md) *(pending full suite push)*
- [ ] **Test Execution Report**: `docs/testing/TEST_REPORT.md` *(pending push)*
- [ ] **Role & Security Checklist**:
  - [ ] Auth (`/api/auth/register`, `/login`, `/me`) & `401` expiry redirect
  - [ ] Patient one-active-token-per-department `409 Conflict`
  - [ ] Staff cross-hospital access `403 Forbidden`
  - [ ] Live Socket.io `queue:update` & `token:called` propagation

---

## 9. Deployment Links

> **Status**: _Pending Sprint 3 deployment (`deploy/*`). Replace placeholders once `[Teammate — Tester]` deploys production builds._

| Component | Platform | URL | Health / Verification |
| :--- | :--- | :--- | :--- |
| **Frontend Client** | _[Vercel / Netlify — Pending]_ | `[PENDING_FRONTEND_URL]` | `VITE_USE_MOCK=false` |
| **Backend API & Socket.io** | _[Render / Railway — Pending]_ | `[PENDING_BACKEND_URL]` | `GET /api/health` → `200 OK` |
| **Database** | _[MongoDB Atlas — Pending]_ | _Managed Atlas Cluster (URI in server env only)_ | Seeded via `npm run seed` |

---

## 10. Conclusion & Future Scope

QueueLess demonstrates how contract-first design (`docs/API_CONTRACT.md` + 1:1 mock adapter) and disciplined Scrum execution enable a 5-member student team to ship a production-structured MERN + Socket.io application in four days. By combining digital perforated token slips, commute-aware *"Leave Home Now"* triggers, keyboard-fast staff counter controls, and zero-login TV waiting-hall boards, QueueLess directly tackles OPD overcrowding in Bengaluru's government hospitals.

**Future Enhancements (Post-CIA-3 / Deferred `US-18`)**:
- SMS and WhatsApp turn notifications for feature-phone patients.
- Reception walk-in QR thermal slip printing kiosks.
- Multi-counter doctor load balancing and ABHA (Ayushman Bharat Health Account) patient ID integration.
