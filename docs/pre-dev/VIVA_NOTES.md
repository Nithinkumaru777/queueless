# Pre-Development Viva Notes (1-Page Summary) — QueueLess

> **Project**: QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch | **Role**: Pre-Dev Lead (`@PRAJWAL-GS77`) | **Deadline**: 8 Dec 2026

---

## 1. The Problem
At major Bengaluru government hospitals (**Victoria**, **Bowring & Lady Curzon**, **K.C. General**, **Vani Vilas**, and **Jayanagar General**), **650–1,500+ OPD patients** arrive daily per hospital. Without live queue visibility, patients wait **1–4 hours** in crowded corridors—costing daily-wage workers half a day's income and overloading counter staff.

**QueueLess** digitizes the familiar Indian OPD token slip (`A-047`) so patients book from home, track live `peopleAhead` and `etaMinutes`, and get a **"Leave Home Now"** alert matched to their Bengaluru commute.

---

## 2. Core Requirements Summary
- **Public & TV Board (`/`, `/hospitals`, `/board/:hospitalId`)**: Neighbourhood search, bilingual **EN / ಕನ್ನಡ** toggle, and zero-login fullscreen split-flap TV board with a Web Audio two-tone chime.
- **Patient (`/patient`)**: Book 1 active token per department (`POST /api/tokens`), view live circular wait ring + commute-based Leave-Home alert, cancel active token (`PATCH /api/tokens/:id/cancel`), and inspect past token history.
- **Staff (`/staff`)**: Strictly hospital-scoped (`assertStaffHospitalScope`); 1-keystroke `Space` **Call Next**, **Skip**, **Recall**, and **Pause / Resume / Close** counter controls.
- **Admin (`/admin`)**: Citywide KPIs & 3 Recharts graphs (`GET /api/admin/stats`), Hospitals CRUD, Departments CRUD, and Staff provisioning (`POST /api/admin/staff`).

---

## 3. Key Architecture & Design Decisions
1. **Contract-First Development**: [`docs/API_CONTRACT.md`](../API_CONTRACT.md) locked all endpoints, status codes, and Socket.io payloads upfront, letting Frontend (mock mode), Backend, Pre-Dev, Scrum, and QA work in parallel.
2. **Atomic Token Issuance & Race Protection**:
   - `Department.findOneAndUpdate({ $inc: { lastIssuedToken: 1 } })` guarantees sequential, collision-free token numbers.
   - A MongoDB partial unique index on `{ patient: 1, department: 1 }` (`status ∈ ['waiting', 'serving']`) prevents duplicate active tokens in the same department (`409 Conflict`).
3. **Rolling Real-Time ETA Formula**:
   - `etaMinutes = peopleAhead × avgServiceMins`, where `avgServiceMins` is the rolling mean of the last **10** completed (`serving` → `done`) consultations (default `6` mins).
4. **Targeted Socket.io Rooms**:
   - Clients join `"hospital:<hospitalId>"`, `"dept:<departmentId>"`, and `"user:<userId>"`.
   - `queue:update` refreshes counters & ETAs; `token:called` triggers TV chimes and patient alerts without polling.
5. **Security & Isolation**:
   - `bcryptjs` (salt rounds `10`) + Bearer **JWT** (`protect`) + RBAC (`authorize`) + `assertStaffHospitalScope` + `helmet`, CORS allowlist, and `express-rate-limit`.

---

## 4. Why MERN Stack?
| Reason | Explanation |
| :--- | :--- |
| **Single Language (JS/JSON)** | React, Express, Mongoose, and Socket.io share JSON payloads 1:1 with `docs/API_CONTRACT.md`—zero impedance mismatch. |
| **Native Real-Time Support** | Node.js event loop + Express + `socket.io` handle hundreds of concurrent waiting-hall TVs and mobile clients cleanly. |
| **Document Model Fit** | MongoDB maps directly to nested hospital/department views and supports partial unique indexes & atomic `$inc`. |
| **Free-Tier Deployment** | Runs at **₹0** on **Vercel** (React) + **Render** (Express/Socket.io) + **MongoDB Atlas M0** (512 MB). |
| **Rich Ecosystem** | Rapid UI delivery with Vite, Tailwind, Framer Motion, GSAP, and Recharts before the 8 Dec 2026 deadline. |
