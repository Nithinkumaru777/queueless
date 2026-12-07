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
| **`@PRAJWAL-GS77`** | Pre-Dev Lead | Gathered Bengaluru OPD workflow requirements & drafted initial entity list. | 2.0 | _Pending push_ | Confirming field names with leads | Draft architecture, ER diagram & SRS in `docs/pre-dev/`. |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | Defined 5-member role split, Sprint 0–3 timeline, MoSCoW prioritization & backlog outline. | 2.5 | _Initial planning offline; pushed Dec 7_ | None | Track Sprint 1 frontend velocity & prepare standup notes. |
| **`@prajwalart`** | QA / Deployer | Reviewed test scope for Auth, RBAC, Token rules & MongoDB Atlas deployment options. | 1.5 | _Pending push_ | Waiting on `/server` endpoints | Build API contract test checklist from `API_CONTRACT.md`. |

---

## Day 2 — Sunday, 6 December 2026 (Sprint 1 Completion → Sprint 2 Start)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan for Tomorrow (Dec 7) |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | Built entire `/client` React 18 app (`FlapNumber`, `PerforatedTicket`, `LiveWaitRing`, Patient/Staff/Admin portals, TV Board `/board/:hospitalId`), `docs/API_CONTRACT.md`, mock adapter, bilingual EN/KN/HI UI & `README.md`. | 9.5 | **25 commits** (`3f7e972` .. `c5adcaa` — see Automated Commit Ledger below) | None | Add `CONTRIBUTING.md`, GitHub PR/issue templates & review backend PR. |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | Reviewed `docs/API_CONTRACT.md` (`00de6f0`), verified endpoint payloads & Socket.io room specs. | 3.0 | _Local branch work; pushed Dec 7_ | None | Implement Express server, Mongoose models, JWT/RBAC, Socket.io & seed script (`feature/backend-api`). |
| **`@PRAJWAL-GS77`** | Pre-Dev Lead | Worked on ER diagram, DFD & architecture diagrams offline. | 2.5 | _Pending push_ | Academic overlap | Open `docs/predev-*` PR into `dev`. |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | Verified Sprint 1 mock-mode stories (`US-01`–`US-06`, 29/29 SP), logged Day 2 standup & sprint review notes. | 3.0 | _Compiled Sprint 1–2 docs; committed Dec 7_ | None | Commit & push all `docs/scrum/*` deliverables, `worklog.sh`, `FINAL_DOCUMENTATION.md` & set up GitHub board. |
| **`@prajwalart`** | QA / Deployer | Mapped test cases for `POST /api/tokens` (`409` rule), staff scope (`403`), and admin CRUD. | 2.0 | _Pending push_ | Waiting on backend PR #2 | Run `/tests` against live `/server` and prepare deployment. |

---

## Day 3 — Monday, 7 December 2026 (Sprint 2 Completion → Sprint 3 Execution)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan for Tomorrow (Dec 8) |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | Added `CONTRIBUTING.md`, `.github/` templates, updated `README.md` team table, merged PR #2 (`feature/backend-api` → `dev`). | 3.5 | **4 commits + PR #2 merge** (`60463a0`, `2164be9`, `39e62b7`, `3536898`, `35ec0aa` — see ledger) | None | Smoke-test live mode (`VITE_USE_MOCK=false`) & support Dec 8 demo. |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | Implemented `/server` models, JWT/RBAC/hospital-scope middleware, atomic `$inc` token issuance, rolling ETA, Socket.io rooms, seed script, `server/VIVA_NOTES.md`, Postman collection & root `concurrently` script (PR #2). | 8.0 | **8 commits** (`4ccf360` .. `38ef7d2` — see ledger) | None | Verify MongoDB Atlas seed & support backend viva defense. |
| **`@PRAJWAL-GS77`** | Pre-Dev Lead | Delivered `docs/pre-dev/` (`MARKET_RESEARCH.md`, `SRS.md`, `PERSONAS.md`, `SYSTEM_DESIGN.md`, `FEASIBILITY.md`, `VIVA_NOTES.md`) via PR #25. | 5.0 | **6 commits** (`196fbac` .. `70ad1d6` — see ledger) | None | Support architecture/SRS viva defense on Dec 8. |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | Delivered `docs/scrum/` suite, `scripts/worklog.sh`, `scripts/setup-github-board.sh`, `docs/FINAL_DOCUMENTATION.md`, created **QueueLess Board** + Milestones + 18 Issues, and merged PR #23 into `dev` & `main`. | 5.5 | **20 commits** (`d7fd2d5` .. `10d2dc8` — see ledger) | None | Finalize `FINAL_DOCUMENTATION.md` once Pre-Dev & live deploy URLs land, and lead Dec 8 demo. |
| **`@prajwalart`** | QA / Deployer | Built Jest/Supertest (`32/32`), Vitest (`14/14`), and Playwright E2E (`2/2`) suites (`49/49` passing, `90.32%` line coverage), CI workflow, Render/Vercel deploy guides, `docs/testing/TEST_REPORT.md`, and deployed Vercel frontend (PR #8 & PR #29). | 7.5 | **13 commits** (`6350a29` .. `9afed04` — see ledger) | Needs live Render backend URL | Provision live Render backend URL and update `docs/DEPLOYMENT.md` & `FINAL_DOCUMENTATION.md`. |

---

## Day 4 — Tuesday, 8 December 2026 (Sprint 3 Wrap-up & Submission Target)

| Member | Role | Tasks Done | Hours | Commits (`git log --author`) | Blockers | Plan After Demo |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Nithin Kumar** (`@Nithinkumaru777`) | Front-End Lead | _Planned_: Final live-mode integration check & UI walkthrough during CIA-3 demo. | TBD | _Pending_ | None | Archive release tag on `main` |
| **Shakeer S** (`@smshakeer2007`) | Back-End Lead | _Planned_: Production API/Socket verification & backend viva defense. | TBD | _Pending_ | None | Archive release tag on `main` |
| **`@PRAJWAL-GS77`** | Pre-Dev Lead | _Planned_: Merge `docs/pre-dev/` PR into `dev` & verify architecture links. | TBD | _Pending_ | None | Viva presentation |
| **Sheshadri S** (`@Sheshadri4433`) | Scrum Master | _Planned_: Final `bash scripts/worklog.sh` refresh, update `FINAL_DOCUMENTATION.md` with test/deploy URLs, merge `dev` → `main` & lead 3-min demo. | TBD | _Pending_ | Pending Pre-Dev & QA PRs | Final CIA-3 submission |
| **`@prajwalart`** | QA / Deployer | _Planned_: Merge `/tests` & `docs/testing/` report, verify deployed URLs & final smoke test. | TBD | _Pending_ | None | Monitor live demo URLs |

---

<!-- AUTO-COMMITS:START -->
## Automated Commit Ledger (Generated via `scripts/worklog.sh`)

> Last generated: 2026-12-07 19:47 IST from `git log HEAD --no-merges --author=...`

### Nithin Kumar (`@Nithinkumaru777`) — Front-End Lead
_Total commits: 31_

- `fe656b4` (2026-12-07) — docs(readme): credit @PRAJWAL-GS77 as Completed Pre-Dev Lead
- `fd9efce` (2026-12-07) — docs(readme): credit @Sheshadri4433 and @prajwalart in team roles
- `35ec0aa` (2026-12-07) — docs(readme): credit @smshakeer2007 as Backend Lead
- `39e62b7` (2026-12-07) — docs(readme): align CIA-3 team table with 5-member role split
- `2164be9` (2026-12-07) — chore(github): add pull request template and bug/user-story issue templates
- `60463a0` (2026-12-07) — docs: add CONTRIBUTING.md with branch naming, commit rules, and PR workflow
- `c5adcaa` (2026-12-06) — style(client): clinical hospital theme and English/Kannada/Hindi language picker
- `46ed4aa` (2026-12-06) — fix(client): enforce staff hospital scope in mock queue ops and join socket rooms for live updates
- `a3f0283` (2026-12-06) — docs: add root README with problem statement, role features, setup, and team table
- `ffce0ed` (2026-12-06) — fix(client): gate mobile vibration on user gesture and refine TV split-flap sizing
- `5f8b2be` (2026-12-06) — refactor(client): rename audio context helper for clean lexicon compliance
- `20a6bdd` (2026-12-06) — perf(client): add route-level lazy code splitting and vendor Rollup chunks
- `ef17e9b` (2026-12-06) — feat(client): wire React Router v6 role portals, providers, and 404 counter slip
- `de57874` (2026-12-06) — feat(client): build Admin portal with Recharts analytics and Hospitals/Staff CRUD
- `542ba9e` (2026-12-06) — feat(client): build Staff OPD Console with Spacebar Call Next, Skip, Recall, and Pause
- `b2982fd` (2026-12-06) — feat(client): build Patient portal with perforated slip, Leave-Home alert, and 3-step booking
- `e18c8cb` (2026-12-06) — feat(client): build Login and Register counter pass pages with demo stamps
- `71a02ab` (2026-12-06) — feat(client): build Hospitals directory with area filters and TV Waiting Hall Board
- `d142eae` (2026-12-06) — feat(client): build Landing page with flap headline, live ticker, and GSAP printing slip
- `c36979e` (2026-12-06) — feat(client): add Lenis + GSAP ScrollTrigger shell, Navbar, Footer, and route wipes
- `69c7392` (2026-12-06) — feat(client): build FormField, LiveWaitRing, TiltCard, and PerforatedTicket
- `6f50035` (2026-12-06) — feat(client): build MagneticButton, CustomCursor, RubberStamp, and AnimatedIcons
- `fa8c64f` (2026-12-06) — feat(client): build FlapNumber railway split-flap tile and CountUpNumber
- `c6e9fb5` (2026-12-06) — feat(client): add AuthContext, ProtectedRoute, TicketSkeleton, and slip toasts
- `00de6f0` (2026-12-06) — docs(api): write complete REST and Socket.io API_CONTRACT.md
- `9c453f6` (2026-12-06) — feat(client): implement unified API client, mock adapter, and live socket service
- `41b06a1` (2026-12-06) — feat(client): add Bangalore hospital seed data and persistent mock store
- `1ff67c7` (2026-12-06) — feat(client): add bilingual EN/Kannada i18n context and Web Audio station chime
- `a7880e2` (2026-12-06) — style(client): configure Token Slip Tailwind palette, noise grain, and perforations
- `8afa4b1` (2026-12-06) — feat(client): scaffold Vite + React 18 app, fonts, and env config
- `3f7e972` (2026-12-06) — chore: initialize repo layout, gitignore, and team folder placeholders

### Shakeer S (`@smshakeer2007`) — Back-End Lead
_Total commits: 8_

- `38ef7d2` (2026-12-07) — chore(root): add concurrently dev script to run server and client together
- `86bd5fe` (2026-12-07) — docs(server): add backend README, VIVA_NOTES, and Postman collection
- `36d7aa0` (2026-12-07) — feat(server): add Bengaluru hospitals, demo accounts, and live tokens seed script
- `1ba558a` (2026-12-07) — feat(server): implement REST controllers, routes, validation, and Express entrypoint
- `1fcce57` (2026-12-07) — feat(server): add Socket.io room broadcaster and rolling ETA queue helpers
- `ded27f7` (2026-12-07) — feat(server): add JWT auth, RBAC, hospital scope, rate limit, and error middleware
- `e4f2663` (2026-12-07) — feat(server): define User, Hospital, Department, and Token models with indexes
- `4ccf360` (2026-12-07) — chore(server): scaffold Express server package, config, and utilities

### Sheshadri S (`@Sheshadri4433`) — Scrum Master
_Total commits: 25_

- `42baa55` (2026-12-07) — docs(scrum): sync Scrum docs and FINAL_DOCUMENTATION with PR #29 (49/49 tests & Vercel URL)
- `180c534` (2026-12-07) — docs(scrum): refresh worklog ledger with Pre-Dev and Scrum commits
- `1acaf70` (2026-12-07) — docs(scrum): sync Scrum docs and FINAL_DOCUMENTATION with merged Pre-Dev suite (PR #25)
- `e6d0986` (2026-12-07) — docs(scrum): refresh worklog ledger with QA and Scrum commits
- `ad0801b` (2026-12-07) — docs(scrum): sync Scrum docs and FINAL_DOCUMENTATION with merged QA suite (PR #8)
- `10d2dc8` (2026-12-07) — docs(scrum): refresh worklog commit ledger before push
- `b8be47a` (2026-12-07) — chore(scrum): support project owner fallback and Review column in setup-github-board.sh
- `5e7c6f9` (2026-12-07) — docs(scrum): update DAILY_WORKLOG with teammate handles and ledger
- `986e85c` (2026-12-07) — docs(scrum): assign @PRAJWAL-GS77 (Pre-Dev) and @prajwalart (QA/Deploy)
- `759ad52` (2026-12-07) — docs(scrum): final daily worklog ledger refresh
- `3d52bb7` (2026-12-07) — docs(scrum): align daily worklog commit counts with git log
- `b5222f7` (2026-12-07) — docs(scrum): populate daily worklog commit ledger via worklog.sh
- `9a3d27e` (2026-12-07) — fix(scrum): fix REPO_ROOT resolution in worklog.sh
- `fd2d69f` (2026-12-07) — fix(scrum): ensure worklog.sh includes /usr/bin in PATH on Windows
- `97c356f` (2026-12-07) — chore(scrum): add gh CLI automation script for QueueLess Board and PR
- `9f65998` (2026-12-07) — docs: assemble FINAL_DOCUMENTATION.md with team, scrum, and pending links
- `594ed2b` (2026-12-07) — fix(scrum): make worklog.sh compatible with POSIX sh and Git Bash
- `cfc7196` (2026-12-07) — docs(scrum): add daily worklog with generated git commit ledger
- `2bfd24b` (2026-12-07) — docs(scrum): add 1-page Scrum and Agile viva notes
- `4f2e3d1` (2026-12-07) — docs(scrum): add 3-minute live demo script across all roles
- `d5253a1` (2026-12-07) — docs(scrum): add sprint reviews, retrospectives, and Mermaid burndown
- `c565049` (2026-12-07) — docs(scrum): add daily stand-up notes for Dec 5-8
- `1d65f4c` (2026-12-07) — chore(scrum): add scripts/worklog.sh to regenerate git commit worklog
- `64c290e` (2026-12-07) — docs(scrum): add sprint 0-3 plan with goals, owners, and DoD
- `d7fd2d5` (2026-12-07) — docs(scrum): add prioritized product backlog with MoSCoW and story points

### @PRAJWAL-GS77 — Pre-Development Lead
_Total commits: 6_

- `70ad1d6` (2026-12-07) — docs(pre-dev): add one-page viva summary notes
- `5891392` (2026-12-07) — docs(pre-dev): add technical, economic, operational, schedule feasibility and risks
- `5e77550` (2026-12-07) — docs(pre-dev): add system architecture, ERD, sequence, DFD, and RBAC docs
- `a55d428` (2026-12-07) — docs(pre-dev): add user personas and journey maps
- `82fd828` (2026-12-07) — docs(pre-dev): add IEEE 830 software requirements specification
- `196fbac` (2026-12-07) — docs(pre-dev): add market research and competitive analysis

### @prajwalart — QA & Testing / Deployer
_Total commits: 13_

- `9afed04` (2026-12-07) — docs: add live Vercel deployment URL to README and DEPLOYMENT.md
- `de70479` (2026-12-07) — docs(testing): update TEST_REPORT with 90.32% line coverage results
- `52ec45b` (2026-12-07) — test(client): verify English and Kannada translation keys
- `903ac5d` (2026-12-07) — test(client): add LiveWaitRing SVG ring component tests
- `ef55014` (2026-12-07) — test(client): add RubberStamp component unit tests
- `05c7b12` (2026-12-07) — test(sockets): verify queue:update and token:called room broadcasts
- `386d9af` (2026-12-07) — test(server): add health, 404, invalid JWT, and error handler tests
- `74ec2b9` (2026-12-07) — test(server): add hospital and department read/404 API tests
- `77cc684` (2026-12-07) — fix(ci): sync server package-lock.json and use Node 24 in GitHub Actions
- `b3000d9` (2026-12-07) — chore(ci,deploy): add GitHub Actions CI, Render, Vercel, and test/deployment docs
- `000ea51` (2026-12-07) — test(e2e): add Playwright full-stack E2E suite with live Socket.io verification
- `f2b3000` (2026-12-07) — test(client): add Vitest and React Testing Library component tests
- `6350a29` (2026-12-07) — test(server): add Jest, Supertest, and mongodb-memory-server API test suite

<!-- AUTO-COMMITS:END -->
