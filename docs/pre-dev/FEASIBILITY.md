# Feasibility Study & Risk Analysis — QueueLess

> **Project**: QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch  
> **Document Owner**: Pre-Development Lead (`@PRAJWAL-GS77`)  
> **Target Deadline**: 8 December 2026  

---

## 1. Technical Feasibility

QueueLess is built on the **MERN stack + Socket.io**, using mature, widely supported open-source packages verified in [`client/package.json`](../../client/package.json) and [`server/package.json`](../../server/package.json):

- **Frontend**: React 18, Vite 6, Tailwind CSS v3, Framer Motion, GSAP, Recharts, Axios, and `socket.io-client`.
- **Backend**: Node.js, Express 4.21, Mongoose 8.9, `socket.io` 4.8, `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`, and `express-validator`.
- **Concurrency & Data Integrity**:
  - Sequential token numbering uses atomic `Department.findOneAndUpdate({ $inc: { lastIssuedToken: 1 } })` so concurrent requests never receive duplicate numbers.
  - One-active-token-per-department is enforced both in controller logic and at the MongoDB level via a partial unique index on `{ patient: 1, department: 1 }` (`status: { $in: ['waiting', 'serving'] }`).
- **Real-Time Transport**: Socket.io uses `websocket` with automatic `polling` fallback for resilient updates on hospital networks.
- **Standalone Mock Mode**: `VITE_USE_MOCK=true` allows the frontend to run independently of the backend for demos and UI testing.

**Verdict**: **Highly Feasible** — all core technical requirements are proven and implemented without experimental dependencies.

---

## 2. Economic Feasibility

QueueLess is designed for **zero infrastructure cost** during college evaluation and pilot deployment, leveraging free cloud tiers and existing hospital hardware:

| Component | Platform / Tier | Free Tier Limits | Cost (INR / USD) |
| :--- | :--- | :--- | :---: |
| **Frontend Hosting** | Vercel Hobby | 100 GB bandwidth/mo, global CDN, HTTPS | ₹0 / $0 |
| **Backend + Socket.io** | Render Free Web Service | 750 free instance hours/mo, Node runtime | ₹0 / $0 |
| **Database** | MongoDB Atlas M0 | 512 MB storage, shared RAM, up to 500 connections | ₹0 / $0 |
| **Source Control & CI** | GitHub Free + Actions | Unlimited public/repo CI minutes (2,000/mo private) | ₹0 / $0 |
| **Hospital Display Hardware** | Existing Smart TV / PC Browser | Zero proprietary kiosks or thermal printers needed | ₹0 / $0 |

- **Storage Sizing**: Each `Token` document is ~500 bytes. Even at 5,000 daily OPD tokens across 5 hospitals (~2.5 MB/day), Atlas M0's 512 MB comfortably holds **6+ months** of live token history before archival.

**Verdict**: **Economically Viable** — ₹0 upfront capital and ₹0 recurring hosting cost for pilot and viva demonstration.

---

## 3. Operational Feasibility

- **Minimal Training for Staff**: OPD nurses only need to press `Space` (`Call Next`), or click `Skip`, `Recall`, and `Pause/Resume` on `/staff`—faster than shouting numbers or writing paper registers.
- **Zero-Login Waiting-Hall TV Board**: Hospital IT/ward staff simply open `/board/:hospitalId` in fullscreen on any smart TV or monitor; no login credentials expire on wall displays.
- **Bilingual Patient Adoption**: Instant `EN / ಕನ್ನಡ` language toggle and familiar perforated token slip visuals (`A-047`) lower the learning curve for Bengaluru patients.
- **Strict Hospital Isolation**: `assertStaffHospitalScope` prevents staff at one hospital from accidentally modifying queues at another.

**Verdict**: **Operationally Feasible** — aligns with existing OPD workflows while eliminating corridor crowding.

---

## 4. Schedule Feasibility

- **Team Size**: 5 members (Frontend Lead, Backend Lead, Pre-Dev Lead, Scrum Master, QA & Testing Lead).
- **Contract-First Parallelism**: Locking [`docs/API_CONTRACT.md`](../API_CONTRACT.md) upfront enabled Frontend (`mock` mode), Backend (`/server`), Pre-Dev (`/docs`), Scrum (`/docs`), and QA (`/tests`) to progress in parallel without integration blockers.
- **Target Deadline**: **8 December 2026** — Frontend, Backend, QA test suite, and Pre-Dev documentation are aligned to integrate cleanly into `dev` and `main` on schedule.

**Verdict**: **On Schedule** — parallelized role branches keep delivery within the 8 Dec 2026 deadline.

---

## 5. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation Strategy |
| :--- | :---: | :---: | :--- |
| **Render Free Tier Cold Starts** (15-min idle sleep) | High | Medium | Use `/api/health` keep-alive ping during OPD hours (8 AM–4 PM) and show graceful loading states on client; mock mode remains available for offline demos. |
| **Unstable Hospital Wi-Fi Dropping WebSockets** | Medium | Medium | Configure Socket.io `transports: ['websocket', 'polling']` for automatic fallback and room re-join on reconnect. |
| **Double-Click / Concurrent Token Booking Race** | Medium | High | Enforced atomic `$inc` on `lastIssuedToken` plus MongoDB partial unique index (`11000` caught and mapped to `409 Conflict`). |
| **Non-Smartphone / Elderly Patient Exclusion** | High | Medium | Staff/desk operators can still issue tokens or monitor walk-ins, and the public TV board (`/board/:hospitalId`) serves all waiting-hall patients equally. |
| **Cross-Hospital Staff Misconfiguration** | Low | High | `assertStaffHospitalScope` middleware verifies `department.hospital === user.hospital` on every `/api/queue/:departmentId/*` request (`403` on mismatch). |
| **Secret Exposure (`.env` / `JWT_SECRET`)** | Low | High | `.env` is listed in `.gitignore`, `.env.example` holds placeholders only, and PR template checklist enforces verification before merge. |
