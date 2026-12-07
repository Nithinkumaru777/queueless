# QueueLess — Sprint Plan

> **Project**: QueueLess · Bengaluru Govt. Hospital OPD Token Dispatch  
> **Timeline**: 5 December 2026 – 8 December 2026 (4-day rapid CIA-3 delivery)  
> **Team (5 Members)**:
> - **Front-End Lead**: Nithin Kumar (`@Nithinkumaru777`)
> - **Back-End Lead**: Shakeer S (`@smshakeer2007`)
> - **Pre-Development Lead**: `[Teammate — Pre-Dev]`
> - **Scrum Master**: Sheshadri S (`@Sheshadri4433`)
> - **QA & Testing / Deployer**: `[Teammate — Tester]`

---

## Sprint Cadence Overview

| Sprint | Dates | Focus | Planned Points | Status |
| :--- | :--- | :--- | :---: | :--- |
| **Sprint 0** | Dec 5 | Idea, 5-role split, repo setup, branch & commit conventions | 0 *(Inception)* | Completed |
| **Sprint 1** | Dec 5 – Dec 6 | Requirements, design system, frontend (`/client`), mock adapter & auth | 29 | Completed |
| **Sprint 2** | Dec 6 – Dec 7 | Backend APIs (`/server`), MongoDB models, JWT/RBAC, Socket.io & integration | 36 | Completed |
| **Sprint 3** | Dec 7 – Dec 8 | Pre-dev docs, QA test suite, deployment, Scrum docs & final demo | 21 | In Progress |
| **Total** | **Dec 5 – Dec 8** | **Full MERN + Socket.io Delivery** | **86** | **73 Done / 13 Remaining** |

---

## Sprint 0 — Inception & Setup (Dec 5, 2026)

### Sprint Goal
Lock down the QueueLess problem statement for Bengaluru government hospitals, assign the 5 team roles, initialize the GitHub repository (`main` + `dev`), and establish branch naming and Conventional Commit standards.

### Setup Deliverables (0 SP — Pre-Sprint Foundation)
| Task | Owner | Status |
| :--- | :--- | :--- |
| Define problem scope: 5 Bengaluru govt. hospitals & 3 user roles (`patient`, `staff`, `admin`) + TV Board | Full Team (led by Sheshadri S & Nithin Kumar) | Done |
| Initialize GitHub repo `Nithinkumaru777/queueless` with `/client`, `/server`, `/docs`, `/tests` placeholders | Nithin Kumar (`@Nithinkumaru777`) | Done (`3f7e972`) |
| Establish `dev`-first PR workflow, `.gitignore` (`.env` excluded), and role branch prefixes | Nithin Kumar (`@Nithinkumaru777`) & Sheshadri S (`@Sheshadri4433`) | Done |

### Definition of Done (Sprint 0)
- Repository live on GitHub with `dev` branch active and `.env` ignored.
- All 5 team members assigned explicit folder ownership (`/client`, `/server`, `/docs/pre-dev`, `/docs/scrum`, `/tests`).
- Initial backlog priorities agreed upon.

---

## Sprint 1 — Requirements, Design, Frontend & Auth (Dec 5 – Dec 6, 2026)

### Sprint Goal
Deliver the complete `"The Token Slip"` React 18 + Vite frontend running in standalone mock mode (`VITE_USE_MOCK=true`), finalize `docs/API_CONTRACT.md` as the single source of truth, and implement Patient, Staff, Admin, and TV Board UI flows with bilingual support.

### Sprint 1 Backlog
| ID | Story Summary | Role | Owner | Priority | Points | Status |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `US-01` | Hospitals directory (`/hospitals`) with area filters & live waiting counts | Public | `@Nithinkumaru777` | Must Have | 3 | Done |
| `US-02` | Fullscreen TV Waiting-Hall Split-Flap Board (`/board/:hospitalId`) + chime | Public | `@Nithinkumaru777` | Must Have | 5 | Done |
| `US-03` | Multilingual toggle (`EN / ಕನ್ನಡ / हिं`) across UI & hospital names | Public | `@Nithinkumaru777` | Should Have | 3 | Done |
| `US-04` | Patient registration, JWT login (`/login`, `/register`) & demo quick-stamps | Patient | `@Nithinkumaru777` | Must Have | 5 | Done |
| `US-05` | 3-step token booking, perforated slip, `LiveWaitRing`, "Leave Home Now" & history | Patient | `@Nithinkumaru777` | Must Have | 8 | Done |
| `US-06` | `docs/API_CONTRACT.md`, Tailwind Token Slip design system & mock adapter | System | `@Nithinkumaru777` | Must Have | 5 | Done |
| **Total** | | | | | **29** | **29 / 29 Done** |

### Definition of Done (Sprint 1)
- `npm run build` inside `client/` succeeds with zero errors and route-level lazy code splitting.
- Mock mode (`VITE_USE_MOCK=true`) simulates all 5 Bengaluru hospitals, 30 OPD departments, and 15-second live queue ticks.
- `docs/API_CONTRACT.md` specifies every REST endpoint, error shape, ETA rule, and Socket.io event.
- All Sprint 1 commits pushed to `dev`.

---

## Sprint 2 — Backend APIs, Real-Time Sockets & Integration (Dec 6 – Dec 7, 2026)

### Sprint Goal
Implement the Node.js + Express + MongoDB + Socket.io backend in `/server` matching `docs/API_CONTRACT.md` 1:1, enforce atomic token numbering, RBAC + hospital scope guards, rolling 10-sample ETA updates, and integrate frontend + backend via `concurrently`.

### Sprint 2 Backlog
| ID | Story Summary | Role | Owner | Priority | Points | Status |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `US-07` | Staff authentication & hospital-scoped `GET /api/queue/:departmentId` (`403` guard) | Staff | `@smshakeer2007` | Must Have | 5 | Done |
| `US-08` | Staff Call Next (`Space`), Skip, Recall & Pause/Resume/Close API + UI sync | Staff | `@smshakeer2007` | Must Have | 8 | Done |
| `US-09` | Atomic `$inc` token issuance & one-active-token-per-department (`409` + partial index) | Patient | `@smshakeer2007` | Must Have | 5 | Done |
| `US-10` | Socket.io rooms (`hospital:`, `dept:`, `user:`) + rolling 10-sample `avgServiceMins` | System | `@smshakeer2007` | Must Have | 8 | Done |
| `US-11` | Admin live analytics (`GET /api/admin/stats` IST aggregation + 3 Recharts charts) | Admin | `@Nithinkumaru777`, `@smshakeer2007` | Must Have | 5 | Done |
| `US-12` | Admin Hospitals CRUD, Departments CRUD (`409` prefix), Staff provisioning & Users | Admin | `@Nithinkumaru777`, `@smshakeer2007` | Must Have | 5 | Done |
| **Total** | | | | | **36** | **36 / 36 Done** |

### Definition of Done (Sprint 2)
- `server/src/seed/seed.js` seeds 5 Bengaluru hospitals, 30 departments, demo accounts (`Demo@123`), and live tokens.
- Postman collection (`docs/QueueLess.postman_collection.json`) and `server/VIVA_NOTES.md` committed.
- PR #2 (`feature/backend-api` → `dev`) reviewed and merged into `dev`.
- Root `npm run dev` runs both `/server` (port `5000`) and `/client` (port `5173`) concurrently.

---

## Sprint 3 — Testing, Deployment, Documentation & Demo (Dec 7 – Dec 8, 2026)

### Sprint Goal
Complete Scrum governance artifacts and GitHub board tracking, deliver Pre-Dev architecture/ERD documentation, execute automated API & E2E verification, deploy live cloud instances, and rehearse the 3-minute CIA-3 demo.

### Sprint 3 Backlog
| ID | Story Summary | Role | Owner | Priority | Points | Status |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `US-13` | Scrum artifacts (`docs/scrum/*`), `scripts/worklog.sh` & GitHub Project Board | Scrum | `@Sheshadri4433` | Must Have | 5 | In Progress |
| `US-14` | 3-minute `DEMO_SCRIPT.md` & unified `docs/FINAL_DOCUMENTATION.md` | Scrum | `@Sheshadri4433` | Must Have | 3 | In Progress |
| `US-15` | Pre-Dev architecture diagrams, ER diagram, DFD & SRS (`docs/pre-dev/`) | Pre-Dev | `[Teammate — Pre-Dev]` | Must Have | 5 | Todo |
| `US-16` | Automated API contract & role-guard test suite (`/tests` + `docs/testing/`) | QA | `[Teammate — Tester]` | Must Have | 5 | Todo |
| `US-17` | Cloud deployment of `/server` (MongoDB Atlas) & `/client` + live URLs | Deploy | `[Teammate — Tester]` | Should Have | 3 | Todo |
| **Total** | | | | | **21** | **8 In Progress / 13 Remaining** |

### Definition of Done (Sprint 3)
- All role PRs (`docs/scrum-process`, `docs/predev-*`, `test/*`, `deploy/*`) merged cleanly into `dev`, then `dev` merged into `main`.
- Zero `.env` secrets committed; automated tests pass against `docs/API_CONTRACT.md`.
- `docs/FINAL_DOCUMENTATION.md` contains live deployment links, test evidence, and complete sprint records.
- Team completes 3-minute live demo rehearsal and viva Q&A prep before **8 Dec 2026**.
