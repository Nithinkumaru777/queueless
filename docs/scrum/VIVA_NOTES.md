# QueueLess — Scrum & Agile Viva Notes

> **Prepared by**: Sheshadri S (`@Sheshadri4433`), Scrum Master  
> **Purpose**: Quick 1-page reference for CIA-3 Viva questions on Scrum methodology and how our 5-member team applied it to QueueLess.

---

## Core Scrum Concepts & How We Applied Them

| Concept | Definition | How QueueLess Applied It |
| :--- | :--- | :--- |
| **Scrum** | Lightweight Agile framework that delivers working software iteratively in short time-boxed cycles (**Sprints**) through transparency, inspection, and adaptation. | Delivered QueueLess in **4 days (Dec 5–8, 2026)** across **Sprint 0 + Sprints 1–3**, integrating frontend, backend, docs, and QA cleanly on `dev`. |
| **Scrum Roles** | **Product Owner** (maximizes value & prioritizes backlog), **Scrum Master** (removes blockers & enforces process), **Developers** (build & test the increment). | **Sheshadri S** acted as Scrum Master (and PO proxy for CIA-3); **Nithin Kumar** (Frontend), **Shakeer S** (Backend), **Pre-Dev Lead**, and **QA/Deployer** formed the cross-functional dev team. |
| **Product Backlog** | Ordered, single source of truth of every feature, bug, or technical task needed in the product, written as User Stories (`As a <role>, I want…, so that…`). | Captured **18 stories (86 committed SP + 2 SP deferred)** in `docs/scrum/PRODUCT_BACKLOG.md` across Public, Patient, Staff, Admin, and System roles, mirrored 1:1 as GitHub Issues. |
| **MoSCoW & Story Points** | **MoSCoW** (`Must`, `Should`, `Could`, `Won't`) sets priority; **Story Points** (`1, 2, 3, 5, 8`) estimate relative effort/complexity/risk rather than hours. | Core token booking, atomic counters, RBAC, and Socket.io rooms were `Must Have`; EN/KN/HI toggle was `Should Have`; SMS/WhatsApp kiosk alerts (`US-18`, 2 SP) were `Could Have / Deferred` to protect the Dec 8 deadline. |
| **Sprint & Sprint Backlog** | Fixed-length iteration producing a potentially shippable increment. The **Sprint Backlog** is the subset of Product Backlog items selected for that Sprint plus an execution plan. | **Sprint 0 (Dec 5)**: Setup; **Sprint 1 (Dec 5–6, 29 SP)**: Frontend + `API_CONTRACT.md` + Mock mode; **Sprint 2 (Dec 6–7, 36 SP)**: Express + MongoDB + Socket.io; **Sprint 3 (Dec 7–8, 21 SP)**: Pre-Dev, QA, Deployment, Scrum & Demo. |
| **Definition of Done (DoD)** | Shared quality checklist every story must satisfy before being marked `Done`. | Role branch off `dev`, zero `.env` secrets, matches `docs/API_CONTRACT.md`, local build/tests pass, Conventional Commits, and PR reviewed into `dev`. |
| **Daily Stand-up** | 15-minute daily sync where each member shares: *What I did yesterday, what I'll do today, and any blockers*. | Logged in `docs/scrum/STANDUPS.md` (10:00 AM IST). Example blocker caught early: Backend waited on `API_CONTRACT.md` on Dec 5, resolved on Dec 6 via mock-first contract parity. |
| **Sprint Review** | End-of-sprint inspection of the working increment against the Sprint Goal (`Planned vs. Delivered`). | Sprint 1 delivered **29/29 SP** (working mock-mode UI); Sprint 2 delivered **36/36 SP** (PR #2 merged live backend); Sprint 3 tracks remaining Pre-Dev/QA/Deploy items. |
| **Sprint Retrospective** | Team reflection after the Review on *what went well, what to improve, and concrete action items* for the next Sprint. | Documented in `docs/scrum/SPRINT_REVIEW_AND_RETRO.md`. After direct commits to `dev` in Sprint 1, Retro 1 introduced `CONTRIBUTING.md` and `.github/` PR templates enforced in Sprint 2. |
| **Burndown Chart** | Visual chart tracking **Remaining Story Points (Y-axis)** over **Time/Days (X-axis)** against an ideal linear slope. | Tracked `86 → 57 → 13 → 0 SP` across Dec 5–8. Parallel mock-mode frontend + contract-driven backend put actual burn ahead of ideal by Dec 7. |
| **Velocity** | Story points actually completed (`Done`) per Sprint, used to forecast remaining capacity. | Sprint 1 velocity = **29 SP**, Sprint 2 velocity = **36 SP** (total **73 SP** done by Dec 7, leaving **13 SP** for Dec 8). |

---

## Likely Viva Questions & Crisp Answers

1. **Why did you use Sprint 0?**  
   To align 5 teammates on domain rules, Git branching (`dev`-first PRs), `.gitignore`, and role folders before writing feature code—avoiding merge conflicts during the 4-day sprint window.
2. **How did you prevent Frontend and Backend from blocking each other?**  
   `US-06` delivered `docs/API_CONTRACT.md` and `VITE_USE_MOCK=true` in Sprint 1, so Frontend shipped all UI pages on Dec 6 while Backend implemented matching MongoDB/Socket.io endpoints on Dec 7 with zero contract drift.
3. **Why use Story Points instead of hours?**  
   Story points measure complexity and risk (e.g., `US-10` Socket.io rooms + rolling ETA = `8 SP`, whereas `US-01` directory filter = `3 SP`), which remains consistent regardless of who implements the story.
4. **How do you track real developer contributions objectively?**  
   `scripts/worklog.sh` runs `git log --no-merges --author=...` to auto-generate each member's commit ledger inside `docs/scrum/DAILY_WORKLOG.md`, paired with GitHub Issues on **QueueLess Board** (`Todo / In Progress / Review / Done`).
