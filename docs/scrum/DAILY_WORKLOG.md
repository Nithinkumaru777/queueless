# QueueLess — Daily Worklog

> **Project**: QueueLess · Bengaluru Govt. Hospital OPD Token Dispatch  
> **Maintained by**: Sheshadri S (`@Sheshadri4433`), Scrum Master  
> **Auto-Sync**: Run `bash scripts/worklog.sh` daily to refresh the `git log --author` commit ledger below.

---

## Day 1 — Saturday, 5 December 2026 (Sprint 0 → Sprint 1 Kickoff)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan for Tomorrow (Dec 6) |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | Scoped 5 Bengaluru govt. hospitals & 3 roles; drafted UI wireframe direction & API schema plan. | 3.0 | _Committed at 00:00+ IST Dec 6 (`3f7e972`–`8afa4b1`)_ | None | Scaffold Vite + React 18 app, Tailwind Token Slip system, `API_CONTRACT.md` & role portals. |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | Studied OPD token lifecycle (`waiting`, `serving`, `done`, `skipped`, `cancelled`) and ETA rules. | 2.0 | _No commits yet_ | Waiting on `API_CONTRACT.md` | Review finalized `API_CONTRACT.md` and design Mongoose schemas. |
| **`[Teammate — Pre-Dev]`** | Pre-Dev Lead | Gathered Bengaluru OPD workflow requirements & drafted initial entity list. | 2.0 | _Pending push_ | Confirming field names with leads | Draft architecture, ER diagram & SRS in `docs/pre-dev/`. |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | Defined 5-member role split, Sprint 0–3 timeline, MoSCoW prioritization & backlog outline. | 2.5 | _Initial planning offline; pushed Dec 7_ | None | Track Sprint 1 frontend velocity & prepare standup notes. |
| **`[Teammate — Tester]`** | QA / Deployer | Reviewed test scope for Auth, RBAC, Token rules & MongoDB Atlas deployment options. | 1.5 | _Pending push_ | Waiting on `/server` endpoints | Build API contract test checklist from `API_CONTRACT.md`. |

---

## Day 2 — Sunday, 6 December 2026 (Sprint 1 Completion → Sprint 2 Start)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan for Tomorrow (Dec 7) |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | Built entire `/client` React 18 app (`FlapNumber`, `PerforatedTicket`, `LiveWaitRing`, Patient/Staff/Admin portals, TV Board `/board/:hospitalId`), `docs/API_CONTRACT.md`, mock adapter, bilingual EN/KN/HI UI & `README.md`. | 9.5 | **27 commits** (`3f7e972` .. `c5adcaa` — see Automated Commit Ledger below) | None | Add `CONTRIBUTING.md`, GitHub PR/issue templates & review backend PR. |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | Reviewed `docs/API_CONTRACT.md` (`00de6f0`), verified endpoint payloads & Socket.io room specs. | 3.0 | _Local branch work; pushed Dec 7_ | None | Implement Express server, Mongoose models, JWT/RBAC, Socket.io & seed script (`feature/backend-api`). |
| **`[Teammate — Pre-Dev]`** | Pre-Dev Lead | Worked on ER diagram, DFD & architecture diagrams offline. | 2.5 | _Pending push_ | Academic overlap | Open `docs/predev-*` PR into `dev`. |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | Verified Sprint 1 mock-mode stories (`US-01`–`US-06`, 29/29 SP), logged Day 2 standup & sprint review notes. | 3.0 | _Compiled Sprint 1–2 docs; committed Dec 7_ | None | Commit & push all `docs/scrum/*` deliverables, `worklog.sh`, `FINAL_DOCUMENTATION.md` & set up GitHub board. |
| **`[Teammate — Tester]`** | QA / Deployer | Mapped test cases for `POST /api/tokens` (`409` rule), staff scope (`403`), and admin CRUD. | 2.0 | _Pending push_ | Waiting on backend PR #2 | Run `/tests` against live `/server` and prepare deployment. |

---

## Day 3 — Monday, 7 December 2026 (Sprint 2 Completion → Sprint 3 Execution)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan for Tomorrow (Dec 8) |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | Added `CONTRIBUTING.md`, `.github/` templates, updated `README.md` team table, merged PR #2 (`feature/backend-api` → `dev`). | 3.5 | **6 commits** (`60463a0`, `2164be9`, `39e62b7`, `3536898`, `35ec0aa` — see ledger) | None | Smoke-test live mode (`VITE_USE_MOCK=false`) & support Dec 8 demo. |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | Implemented `/server` models, JWT/RBAC/hospital-scope middleware, atomic `$inc` token issuance, rolling ETA, Socket.io rooms, seed script, `server/VIVA_NOTES.md`, Postman collection & root `concurrently` script (PR #2). | 8.0 | **7 commits** (`4ccf360` .. `38ef7d2` — see ledger) | None | Verify MongoDB Atlas seed & support backend viva defense. |
| **`[Teammate — Pre-Dev]`** | Pre-Dev Lead | Finalizing `docs/pre-dev/` architecture, ERD & SRS deliverables. | 3.0 | _Pending push_ | Needs PR opened into `dev` | Merge `docs/predev-*` PR before Dec 8 freeze. |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | Created `docs/scrum/` suite (`PRODUCT_BACKLOG.md`, `SPRINT_PLAN.md`, `DAILY_WORKLOG.md`, `STANDUPS.md`, `SPRINT_REVIEW_AND_RETRO.md`, `DEMO_SCRIPT.md`, `VIVA_NOTES.md`), `scripts/worklog.sh`, `scripts/setup-github-board.sh`, and `docs/FINAL_DOCUMENTATION.md`. | 5.0 | _See `Sheshadri S` in Automated Commit Ledger below_ | Repo push permission (`403` for `@Sheshadri4433`) & `gh auth login` | Sync GitHub board after collaborator invite, merge `docs/scrum-process` → `dev`, and run final demo rehearsal. |
| **`[Teammate — Tester]`** | QA / Deployer | Setting up API contract tests in `/tests` and cloud hosting config. | 3.0 | _Pending push_ | Needs MongoDB Atlas & deploy URLs | Merge `test/*` & `deploy/*` PRs, update `docs/testing/` & `FINAL_DOCUMENTATION.md`. |

---

## Day 4 — Tuesday, 8 December 2026 (Sprint 3 Wrap-up & Submission Target)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan After Demo |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | _Planned_: Final live-mode integration check & UI walkthrough during CIA-3 demo. | TBD | _Pending_ | None | Archive release tag on `main` |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | _Planned_: Production API/Socket verification & backend viva defense. | TBD | _Pending_ | None | Archive release tag on `main` |
| **`[Teammate — Pre-Dev]`** | Pre-Dev Lead | _Planned_: Merge `docs/pre-dev/` PR into `dev` & verify architecture links. | TBD | _Pending_ | None | Viva presentation |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | _Planned_: Final `bash scripts/worklog.sh` refresh, update `FINAL_DOCUMENTATION.md` with test/deploy URLs, merge `dev` → `main` & lead 3-min demo. | TBD | _Pending_ | Pending Pre-Dev & QA PRs | Final CIA-3 submission |
| **`[Teammate — Tester]`** | QA / Deployer | _Planned_: Merge `/tests` & `docs/testing/` report, verify deployed URLs & final smoke test. | TBD | _Pending_ | None | Monitor live demo URLs |

---

<!-- AUTO-COMMITS:START -->
## Automated Commit Ledger (Generated via `scripts/worklog.sh`)

> Run `bash scripts/worklog.sh` to populate this section from `git log --author`.
<!-- AUTO-COMMITS:END -->
