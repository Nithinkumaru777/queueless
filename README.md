# QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch

> **Backend Development — CIA-3 Project (Deadline: 8 Dec 2026)**
> Digital OPD token slips and railway-style split-flap waiting-hall boards for Bengaluru government hospitals.

---

## Live Deployment & Demo Accounts

- **Live App (Vercel):** https://<your-queueless-app>.vercel.app *(see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md))*
- **Live API Health (Render):** https://<your-queueless-api>.onrender.com/api/health\n- **Password for all demo accounts:** Demo@123\n
| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Patient** | patient@queueless.in | Demo@123 | Active slip A-050 at Victoria Hospital |
| **Staff** | staff@queueless.in | Demo@123 | Scoped to Victoria Hospital OPD counters |
| **Admin** | dmin@queueless.in | Demo@123 | Analytics charts, Hospitals/Depts CRUD & Staff provisioning |

---

## 1. Problem Statement

Every morning at major Bengaluru government hospitals—**Victoria Hospital (KR Market)**, **Bowring & Lady Curzon (Shivajinagar)**, **K.C. General (Malleshwaram)**, **Vani Vilas (Majestic)**, and **Jayanagar General Hospital**—outpatient (OPD) corridors fill hours before counters open. Patients, senior citizens, and parents with young children stand in crowded hallways with no visibility into how fast a department is moving or when their number will actually be called.

**QueueLess** brings the familiar Indian hospital paper OPD token slip (`A-047`, `B-019`) online:
- Patients book a numbered OPD slip from home, watch the live split-flap counter and estimated wait (`ETA = peopleAhead × avgServiceMins`), and receive a marigold **"Leave Home Now"** alert when the remaining wait matches their Bengaluru commute time.
- Hospital staff advance counters in one keystroke (`Space` → **Call Next**), skip absent patients, recall late arrivals, or pause wings.
- Waiting halls run a zero-login fullscreen **TV Departure Board** (`/board/:hospitalId`) with giant split-flap numerals and a synthesized two-tone station chime.

---

## 2. Features by Role

| Role / View | Key Capabilities |
| :--- | :--- |
| **Public & Waiting Hall TV** (`/`, `/hospitals`, `/board/:hospitalId`) | Live hospital ticker marquee, pinned GSAP paper-slip printing scroll story, area search & neighbourhood filters (`KR Market`, `Shivajinagar`, `Majestic`, `Malleshwaram`, `Jayanagar`), bilingual **EN / ಕನ್ನಡ** toggle, and fullscreen TV split-flap waiting-hall board with Web Audio chime. |
| **Patient** (`/patient`) | Perforated active token slip with live split-flap numerals, circular `LiveWaitRing` (pulses marigold + mobile vibration when ≤3 ahead), custom travel-time slider triggering the *"Leave Home Now"* banner, 3-step token printing flow (1 active slip per department enforced), cancellation, and stamped past history. |
| **Hospital Staff** (`/staff`) | Scoped strictly to assigned hospital; giant current token display, **Call Next** (`Space` shortcut), **Skip**, **Recall**, **Pause / Resume** counter status, live waiting patient ledger, and daily served / pace metrics. |
| **Admin** (`/admin`) | Citywide count-up tiles, 3 Recharts visualizations (*Tokens Issued vs. Served per Hour*, *Average Queue Wait by Hospital*, *Department Load*), full **Hospitals CRUD**, **Departments CRUD**, **Staff Account Provisioning**, and **Users Management**. |

---

## 3. Tech Stack

- **Frontend (`/client`)**: Vite 6, React 18, React Router v6, Tailwind CSS v3 (custom *"The Token Slip"* design tokens), Framer Motion, GSAP + ScrollTrigger, Lenis smooth scroll, Axios, Socket.io Client, Recharts, React Hot Toast (custom perforated slip renderer).
- **Design System (*"The Token Slip"*)**:
  - Palette: Paper `#F4EFE6`, Ink `#141414`, Signal Red `#E8462B`, Deep Teal `#0F4C4A`, Marigold `#F2B33D`, Muted Line `#D9D1C3`.
  - Typography: `Fraunces` (variable display serif), `Satoshi` (body), `JetBrains Mono` (token numerals & timestamps), `Noto Sans Kannada` (bilingual labels).
- **Backend (`/server`)**: Node.js, Express, MongoDB + Mongoose, JWT, Socket.io *(implemented by backend teammate against [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md))*.

---

## 4. Repository Structure

```text
queueless/
├── client/                  # Complete React 18 + Vite frontend ("The Token Slip")
│   ├── src/
│   │   ├── components/      # FlapNumber, MagneticButton, CustomCursor, PerforatedTicket, etc.
│   │   ├── context/         # AuthContext (JWT + 401 handler), LanguageContext (EN / ಕನ್ನಡ)
│   │   ├── pages/           # Landing, Hospitals, Board, Login, Register, Patient, Staff, Admin
│   │   ├── services/        # api.js (Axios + Mock adapter), socket.js (Socket.io + 15s mock ticker), mockSeed.js
│   │   ├── styles/          # index.css (CSS variables, SVG paper grain, radial perforations)
│   │   └── utils/           # Bilingual dictionary & Web Audio station chime / haptics
│   ├── .env.example         # Environment variable template
│   └── package.json
├── server/                  # Placeholder for Backend Teammate (Express + MongoDB + Socket.io)
├── docs/
│   └── API_CONTRACT.md      # Complete REST & Socket.io specification matching mock adapter 1:1
├── tests/                   # Placeholder for QA & Testing Teammate
└── README.md
```

---

## 5. Running the Frontend (Mock Mode & Real Backend Mode)

### Quick Start (Standalone Demo / Mock Mode)
Mock mode runs out of the box with all 5 Bengaluru government hospitals, 30 OPD counters, cross-tab real-time sync, and a live ~15s simulated queue ticker—no backend server required:

```bash
cd queueless/client
cp .env.example .env
npm install
npm run dev
```
Open **`http://localhost:5173`**.

### Demo Accounts (Mock & Backend Seed)
Password for all demo accounts: **`Demo@123`**

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Patient** | `patient@queueless.in` | `Demo@123` | Pre-loaded with active token `A-050` at Victoria Hospital |
| **Staff** | `staff@queueless.in` | `Demo@123` | Assigned to Victoria Hospital OPD counters |
| **Admin** | `admin@queueless.in` | `Demo@123` | Full analytics, hospitals/departments CRUD & staff creation |

### Connecting to the Live Backend
Once `/server` is running on port `5000`, update `client/.env`:
```env
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Production Build
```bash
cd queueless/client
npm run build
```

---

## 6. CIA-3 Team Roles

| Role | Member / GitHub | Responsibility | Folder Scope |
| :--- | :--- | :--- | :--- |
| **Frontend Lead** | `@Nithinkumaru777` *(Completed)* | React 18 UI/UX, animations, mock adapter, Socket client & API contract | `/client`, `/docs/API_CONTRACT.md` |
| **Backend Lead** | `@smshakeer2007` *(Completed)* | Express REST API, MongoDB schemas, JWT auth, rolling ETA engine & Socket.io rooms | `/server` |
| **Pre-Dev & Architecture Lead** | `@PRAJWAL-GS77` *(Completed)* | System architecture, ER diagrams, wireframes & requirement specifications | `/docs/pre-dev` |
| **Scrum Master** | `@Sheshadri4433` *(Completed)* | Sprint planning, user stories, backlog tracking, standups & retrospectives | `/docs`, GitHub Issues |
| **QA & Testing Lead** | `@prajwalart` *(Completed)* | API contract test suite, Vitest, Playwright E2E & CI/CD deployment setup | `/tests`, `.github/workflows` |
