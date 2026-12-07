# QueueLess — Daily Stand-Up Notes

> **Meeting Cadence**: Daily 15-minute sync (10:00 AM IST)  
> **Facilitator**: Sheshadri S (`@Sheshadri4433`), Scrum Master  
> **Format**: Yesterday · Today · Blockers (per team member)

---

## Day 1 — Saturday, 5 December 2026 (Sprint 0 → Sprint 1 Kickoff)

| Member (Role) | Yesterday | Today | Blockers |
| :--- | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777` · Front-End) | Finalized project concept & Bengaluru govt. hospital domain scope (`Victoria`, `Bowring`, `KC General`, `Vani Vilas`, `Jayanagar`). | Initialize repo structure (`/client`, `/server`, `/docs`, `/tests`), define `"The Token Slip"` Tailwind design tokens, and start `docs/API_CONTRACT.md`. | None |
| **Shakeer S** (`@smshakeer2007` · Back-End) | Reviewed hospital OPD queue rules and Mongoose schema requirements. | Wait for `docs/API_CONTRACT.md` route/socket schema sign-off before scaffolding Express models. | Waiting on finalized `API_CONTRACT.md` shapes (`US-06`) |
| **`[Teammate — Pre-Dev]`** (Pre-Dev Lead) | Researched pain points in Bengaluru government hospital OPD registration queues. | Draft system architecture overview, entity list (`User`, `Hospital`, `Department`, `Token`), and initial wireframes. | Confirming exact field names with Frontend/Backend leads |
| **Sheshadri S** (`@Sheshadri4433` · Scrum Master) | Aligned 5-member CIA-3 role ownership and Dec 8 deadline milestones. | Set up Sprint 0/1 backlog structure, MoSCoW priorities, and PR/commit governance plan. | None |
| **`[Teammate — Tester]`** (QA / Deployer) | Reviewed testing requirements (`docs/API_CONTRACT.md` validation + deployment). | Outline API test matrix (Auth, Token rules, Staff hospital scope, Admin CRUD) and MongoDB Atlas / hosting checklist. | Waiting on `/server` endpoints to test live |

---

## Day 2 — Sunday, 6 December 2026 (Sprint 1 Completion → Sprint 2 Start)

| Member (Role) | Yesterday | Today | Blockers |
| :--- | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777` · Front-End) | Planned repo layout and design system. | Completed full `/client` React 18 + Vite app (`FlapNumber`, `PerforatedTicket`, `LiveWaitRing`, Patient/Staff/Admin portals, TV Board `/board/:hospitalId`), `API_CONTRACT.md`, mock adapter, bilingual EN/KN/HI picker, and root `README.md`. | None |
| **Shakeer S** (`@smshakeer2007` · Back-End) | Studied queue domain rules (`peopleAhead`, rolling ETA, hospital scope). | Review finalized `docs/API_CONTRACT.md` (`00de6f0`) and begin Express + Mongoose + Socket.io implementation on `feature/backend-api`. | None |
| **`[Teammate — Pre-Dev]`** (Pre-Dev Lead) | Drafted initial entity list and OPD user flow notes. | Refine ER diagram, DFD, and SRS document in `docs/pre-dev/` aligned with `API_CONTRACT.md`. | Academic schedule overlap; PR deferred to Sprint 3 |
| **Sheshadri S** (`@Sheshadri4433` · Scrum Master) | Set up backlog priorities and sprint goals. | Tracked Sprint 1 velocity (29/29 SP completed), verified `client/` mock mode demo readiness, and prepared Sprint 2 handoff. | None |
| **`[Teammate — Tester]`** (QA / Deployer) | Drafted test matrix from early specs. | Update test cases against `docs/API_CONTRACT.md` (including `409` duplicate token & `403` staff scope checks). | Waiting for `/server` PR merge into `dev` |

---

## Day 3 — Monday, 7 December 2026 (Sprint 2 Completion → Sprint 3 Execution)

| Member (Role) | Yesterday | Today | Blockers |
| :--- | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777` · Front-End) | Delivered `/client` mock mode, `API_CONTRACT.md`, and clinical EN/KN/HI polish. | Added `CONTRIBUTING.md`, GitHub PR/issue templates, merged PR #2 (`feature/backend-api` → `dev`), and updated `README.md` team credits. | None |
| **Shakeer S** (`@smshakeer2007` · Back-End) | Mapped `API_CONTRACT.md` endpoints and Socket.io rooms. | Delivered full `/server` (4 Mongoose models with partial unique index, JWT/RBAC/hospital-scope middleware, atomic `$inc` token engine, rolling 10-sample ETA, Socket.io rooms, seed script, `server/VIVA_NOTES.md`, Postman collection, `concurrently` root dev script) and merged PR #2. | None |
| **`[Teammate — Pre-Dev]`** (Pre-Dev Lead) | Continued ER/DFD diagrams offline. | Finalize `docs/pre-dev/` architecture, ER, and SRS files and open PR into `dev`. | Pending PR submission |
| **Sheshadri S** (`@Sheshadri4433` · Scrum Master) | Tracked Sprint 1 closeout and Sprint 2 kickoff. | Authoring all `docs/scrum/` deliverables (`PRODUCT_BACKLOG.md`, `SPRINT_PLAN.md`, `DAILY_WORKLOG.md`, `STANDUPS.md`, `SPRINT_REVIEW_AND_RETRO.md`, `DEMO_SCRIPT.md`, `VIVA_NOTES.md`), `scripts/worklog.sh`, `docs/FINAL_DOCUMENTATION.md`, GitHub Project board, and PR into `dev`. | Waiting on `gh` auth / pending Pre-Dev & QA PRs |
| **`[Teammate — Tester]`** (QA / Deployer) | Prepared contract test cases. | Run full API & Socket.io verification against `/server` + MongoDB, commit `/tests` suite & `docs/testing/` report, and deploy `/server` + `/client`. | Needs MongoDB Atlas URI & hosting env vars for deployment |

---

## Day 4 — Tuesday, 8 December 2026 (Sprint 3 Wrap-up & CIA-3 Demo Day)

> _Target stand-up plan for final submission morning (to be confirmed at 09:30 AM IST sync):_

| Member (Role) | Yesterday | Today | Blockers |
| :--- | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777` · Front-End) | Merged backend PR #2 and finalized team contribution docs. | Verify production build against live backend URL (`VITE_USE_MOCK=false`) and support 3-minute live demo. | None expected |
| **Shakeer S** (`@smshakeer2007` · Back-End) | Merged `/server` backend and Postman collection. | Verify production `/api/health`, seed cloud MongoDB Atlas, and support backend viva Q&A. | None expected |
| **`[Teammate — Pre-Dev]`** (Pre-Dev Lead) | Finalized architecture & ER diagrams. | Merge `docs/predev-*` PR into `dev` and verify links inside `docs/FINAL_DOCUMENTATION.md`. | Merge before 12:00 PM freeze |
| **Sheshadri S** (`@Sheshadri4433` · Scrum Master) | Merged `docs/scrum-process` PR, configured GitHub Project board, and drafted `DEMO_SCRIPT.md`. | Run `bash scripts/worklog.sh` final refresh, update `FINAL_DOCUMENTATION.md` with test & deploy links, merge `dev` → `main`, and lead demo rehearsal. | Dependent on Pre-Dev & QA/Deploy merges |
| **`[Teammate — Tester]`** (QA / Deployer) | Executed API test suite and cloud setup. | Merge `test/*` and `deploy/*` PRs into `dev`, attach test report screenshots, and run final end-to-end smoke test. | Merge before 12:00 PM freeze |
