# Software Requirements Specification (SRS) — QueueLess

> **Standard**: IEEE Std 830-1998 Adapted  
> **Project**: QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch  
> **Version**: 1.0  
> **Author**: Pre-Development Lead (`@PRAJWAL-GS77`)  
> **Target Deadline**: 8 December 2026  

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional and non-functional requirements for **QueueLess**, a MERN-stack digital Outpatient Department (OPD) token booking and real-time queue management platform for Bengaluru government hospitals. It serves as the baseline specification aligned with [`docs/API_CONTRACT.md`](../API_CONTRACT.md) and [`README.md`](../../README.md).

### 1.2 Scope
QueueLess digitizes hospital OPD paper token slips (`A-047`, `B-019`) across Bengaluru government hospitals (including Victoria, Bowring & Lady Curzon, K.C. General, Vani Vilas, and Jayanagar General). The system comprises:
- **Patient Portal (`/patient`)**: Remote OPD token booking, live split-flap "Now Serving" tracker, rolling ETA, custom commute-time *"Leave Home Now"* alert, cancellation, and token history.
- **Public & Waiting-Hall TV Board (`/`, `/hospitals`, `/board/:hospitalId`)**: Hospital directory with neighbourhood filters, bilingual **EN / ಕನ್ನಡ** toggle, and zero-login fullscreen split-flap TV departure board with Web Audio station chime.
- **Staff OPD Console (`/staff`)**: Hospital-scoped counter control (`Call Next` via `Space`, `Skip`, `Recall`, `Pause / Resume`) and live waiting/skipped queues.
- **Admin Dashboard (`/admin`)**: Citywide Recharts analytics, Hospitals CRUD, Departments CRUD, Staff provisioning, and Users management.

### 1.3 Definitions, Acronyms, and Abbreviations
- **OPD**: Outpatient Department.
- **Token Label**: Formatted identifier `<PREFIX>-<3-digit zero-padded number>` (e.g., `A-047`, `B-008`).
- **`peopleAhead`**: Number of `waiting` tokens with `number < token.number` in the same department, plus `1` if another token is currently `serving` (`0` when token status is `serving`, `done`, `skipped`, or `cancelled`).
- **`etaMinutes`**: Estimated wait time in minutes, computed as `peopleAhead × department.avgServiceMins` when `status === "waiting"`, else `0`.
- **`avgServiceMins`**: Rolling rounded mean of the last **10** completed (`serving` → `done`) consultation durations in minutes (default `6` minutes).
- **RBAC**: Role-Based Access Control (`patient`, `staff`, `admin`).
- **JWT**: JSON Web Token (Bearer authentication).
- **MERN**: MongoDB, Express.js, React 18, Node.js.

### 1.4 References
- [`docs/API_CONTRACT.md`](../API_CONTRACT.md) — Single source of truth for REST endpoints, status codes, payloads, and Socket.io events.
- [`README.md`](../../README.md) — Feature overview, tech stack, and demo accounts.
- [`CONTRIBUTING.md`](../../CONTRIBUTING.md) — Git workflow, branching, and commit standards.

---

## 2. Overall Description

### 2.1 Product Perspective
QueueLess is a standalone web application using a decoupled client-server architecture:
- **Frontend**: React 18 + Vite 6 SPA (supports both live backend mode and standalone `VITE_USE_MOCK=true` mode).
- **Backend**: Node.js + Express REST API and Socket.io real-time WebSocket/polling server.
- **Database**: MongoDB with Mongoose ODM and indexed collections (`users`, `hospitals`, `departments`, `tokens`).

### 2.2 User Classes and Characteristics
| User Class | Role Key | Characteristics & Access Scope |
| :--- | :--- | :--- |
| **Public / TV Viewer** | Unauthenticated | Views landing page, hospital directory (`/hospitals`), and fullscreen waiting-hall TV board (`/board/:hospitalId`). |
| **Patient** | `patient` | Registers/logs in; books 1 active token per department; tracks live ETA & commute alerts; cancels own active tokens. |
| **Hospital Staff** | `staff` | Pre-provisioned by Admin; strictly scoped to `user.hospital._id`; controls department queues (`next`, `skip`, `recall`, `status`). |
| **Administrator** | `admin` | System-wide access; views citywide analytics; manages Hospitals, Departments, Staff accounts, and Users. |

### 2.3 Operating Environment
- **Client**: Modern desktop/mobile browsers (Chrome, Edge, Safari, Firefox) and smart TV browsers for `/board/:hospitalId`.
- **Server**: Node.js runtime with Express 4.x and Socket.io 4.x.
- **Database**: MongoDB Atlas (M0 or higher) / local MongoDB 6+.

---

## 3. Functional Requirements

### 3.1 Authentication & Profile (`FR-1` – `FR-3`)
- **FR-1 (Patient Registration)**: `POST /api/auth/register` shall allow public users to create `role: "patient"` accounts with `name`, `email`, `phone`, and `password`, returning `201 Created` with a signed JWT and sanitized user object, or `409 Conflict` on duplicate email.
- **FR-2 (User Login)**: `POST /api/auth/login` shall authenticate `patient`, `staff`, and `admin` users via email and password, returning `200 OK` with a JWT and user profile (including populated `hospital` summary for `staff`).
- **FR-3 (Session Verification)**: `GET /api/auth/me` shall validate the Bearer JWT and return the authenticated user's profile (`200 OK`), or `401 Unauthorized` if missing/expired/invalid.

### 3.2 Public Directory & Waiting-Hall TV Board (`FR-4` – `FR-6`)
- **FR-4 (Hospital Listing & Search)**: `GET /api/hospitals` and `GET /api/hospitals/:id` shall publicly return hospitals with embedded department summaries (`currentToken`, `currentLabel`, `waitingCount`, `avgServiceMins`, `status`) and `totalWaiting`, supporting area/neighbourhood filtering on the frontend.
- **FR-5 (Zero-Login TV Board)**: `GET /api/public/board/:hospitalId` shall publicly return hospital metadata, all department live queue summaries, and `serverTime` for wall-mounted smart TVs without requiring login.
- **FR-6 (Bilingual UI & Audio Chime)**: The frontend shall support instant switching between English (`EN`) and Kannada (`ಕನ್ನಡ`) labels and play a Web Audio two-tone chime on the TV board when `token:called` is received.

### 3.3 Patient Token Management (`FR-7` – `FR-11`)
- **FR-7 (Book OPD Token)**: `POST /api/tokens` (role: `patient`) shall issue the next atomic sequential token number for an `open` or `paused` department (returning `400` if `closed`), formatted as `<PREFIX>-<000>`, and return `201 Created` with `peopleAhead` and `etaMinutes`.
- **FR-8 (One Active Token per Department)**: The system shall enforce at most one active (`waiting` or `serving`) token per `(patient, department)` pair at both application and database index levels, returning `409 Conflict` on duplicate booking attempts while allowing active tokens in *different* departments.
- **FR-9 (Live Token & ETA Tracking)**: `GET /api/tokens/me` (role: `patient`) shall return all tokens belonging to the logged-in patient sorted newest `issuedAt` first, dynamically enriched with live `peopleAhead` and `etaMinutes`.
- **FR-10 (Commute-Aware "Leave Home Now" Alert)**: The patient UI shall provide a travel-time slider and trigger a visual marigold *"Leave Home Now"* banner (plus haptic vibration when `peopleAhead <= 3`) as `etaMinutes` converges with the user's commute time.
- **FR-11 (Token Cancellation)**: `PATCH /api/tokens/:id/cancel` (role: `patient` owner or `admin`) shall transition a `waiting` or `serving` token to `cancelled` with `cancelledAt` timestamp and broadcast `queue:update`.

### 3.4 Staff OPD Queue Control (`FR-12` – `FR-16`)
- **FR-12 (Hospital-Scoped Queue View)**: `GET /api/queue/:departmentId` (roles: `staff`, `admin`) shall return the department summary, `currentServing` token, `waitingQueue`, `skippedQueue`, and daily `stats`, enforcing `department.hospitalId === user.hospital._id` for `staff` (`403 Forbidden` otherwise).
- **FR-13 (Call Next Token)**: `POST /api/queue/:departmentId/next` shall require `department.status === "open"` (else `400`), mark the current `serving` token `done`, increment `servedToday`, recalculate the rolling 10-sample `avgServiceMins`, promote the lowest-number `waiting` token to `serving`, and emit `queue:update` + `token:called`. The staff UI shall bind this action to the `Space` key.
- **FR-14 (Skip Absent Patient)**: `POST /api/queue/:departmentId/skip` shall mark the current `serving` token `skipped`, increment `skippedToday`, promote the next `waiting` token if `open`, and emit `queue:update` (and `token:called` if promoted).
- **FR-15 (Recall Skipped/Active Token)**: `POST /api/queue/:departmentId/recall` shall move the most recently `skipped` token back to `serving` (returning any currently `serving` token to `waiting`), or re-emit `token:called` for the current `serving` token if `skippedQueue` is empty.
- **FR-16 (Pause / Resume / Close Counter)**: `PATCH /api/queue/:departmentId/status` shall update `department.status` to `open`, `paused`, or `closed` and broadcast `queue:update`.

### 3.5 Admin Management & Analytics (`FR-17` – `FR-21`)
- **FR-17 (Hospitals CRUD)**: `POST /api/hospitals`, `PUT /api/hospitals/:id`, and `DELETE /api/hospitals/:id` (role: `admin`) shall create, update, and cascade-delete hospitals and their departments.
- **FR-18 (Departments CRUD)**: `POST /api/hospitals/:id/departments`, `PUT /api/hospitals/:hospitalId/departments/:departmentId`, and `DELETE /api/hospitals/:hospitalId/departments/:departmentId` (role: `admin`) shall manage departments and enforce unique `prefix` per hospital (`409 Conflict` on duplicate).
- **FR-19 (Staff Account Provisioning)**: `POST /api/admin/staff` (role: `admin`) shall create `role: "staff"` accounts bound to a valid `hospitalId`.
- **FR-20 (Users Management)**: `GET /api/admin/users` and `DELETE /api/admin/users/:id` (role: `admin`) shall list sanitized users and remove users (blocking self-deletion with `400`).
- **FR-21 (Citywide Analytics)**: `GET /api/admin/stats` (role: `admin`) shall return `totals`, `tokensByHour`, `avgWaitByHospital`, and `departmentLoad` datasets for Recharts visualizations.

### 3.6 Real-Time Protocol (`FR-22` – `FR-23`)
- **FR-22 (Room Subscriptions)**: Socket.io clients shall subscribe/unsubscribe via `join` and `leave` events for `"hospital:<hospitalId>"`, `"dept:<departmentId>"`, and `"user:<userId>"` rooms.
- **FR-23 (Live Broadcasts)**: The server shall emit `queue:update` to `hospital:` + `dept:` rooms on every queue state change, and `token:called` to `hospital:` + `dept:` + `user:` rooms whenever a token transitions to `serving` or is recalled.

---

## 4. Non-Functional Requirements

### 4.1 Performance
- **NFR-1**: REST API responses for token booking and queue transitions shall complete in `< 300 ms` under normal load using compound MongoDB indexes (`{ department: 1, status: 1, number: 1 }`, `{ patient: 1, issuedAt: -1 }`).
- **NFR-2**: Atomic `Department.findOneAndUpdate` (`$inc: { lastIssuedToken: 1 }`) shall prevent duplicate token numbers under concurrent booking requests.
- **NFR-3**: Socket.io `queue:update` and `token:called` events shall propagate to connected clients within `< 1 second`.
- **NFR-4**: Request JSON payloads shall be capped at `1mb` via `express.json({ limit: '1mb' })`.

### 4.2 Security
- **NFR-5 (Authentication)**: Passwords shall be hashed using `bcryptjs` with a salt cost factor of `10` (`passwordHash` excluded from default Mongoose projections via `select: false`).
- **NFR-6 (Authorization & Isolation)**: Protected routes shall verify Bearer JWTs (`protect` middleware), enforce role membership (`authorize(...roles)`), and isolate staff operations to their assigned hospital (`assertStaffHospitalScope`).
- **NFR-7 (HTTP Hardening)**: Express shall apply `helmet` security headers, strict `CLIENT_URL` CORS allowlisting with credentials, and `express-rate-limit` middleware.
- **NFR-8 (Secrets Hygiene)**: `.env` files containing `MONGO_URI` and `JWT_SECRET` shall never be committed to version control.

### 4.3 Usability & Accessibility
- **NFR-9**: All patient-facing and public screens shall support instant bilingual switching between English (`EN`) and Kannada (`ಕನ್ನಡ`).
- **NFR-10**: The Staff Console shall allow single-keystroke `Space` progression for `Call Next` to minimize screen fatigue during morning OPD rushes.
- **NFR-11**: The TV Board (`/board/:hospitalId`) shall require zero authentication and remain legible from 5+ meters in a waiting hall.

### 4.4 Availability & Reliability
- **NFR-12**: Socket.io shall configure both `websocket` and `polling` transports for resilience on unstable hospital Wi-Fi.
- **NFR-13**: A database-level partial unique index on `{ patient: 1, department: 1 }` (`status: { $in: ['waiting', 'serving'] }`) shall guarantee no duplicate active tokens even under double-click race conditions.
- **NFR-14**: Frontend mock mode (`VITE_USE_MOCK=true`) shall allow standalone demonstration if the backend is offline.

---

## 5. Constraints & Assumptions

### 5.1 Constraints
- **Deadline**: Project delivery and CIA-3 evaluation deadline is **8 December 2026**.
- **Budget**: Zero infrastructure budget; deployment must fit within free tiers (MongoDB Atlas M0, Render Free, Vercel Hobby).
- **Contract Lock**: All implementations must strictly match [`docs/API_CONTRACT.md`](../API_CONTRACT.md).

### 5.2 Assumptions
- Patients booking remotely have access to a smartphone or shared family device with mobile internet.
- OPD counter staff have a desktop/tablet browser open to `/staff` and consistently trigger `Call Next` / `Skip` / `Recall`.
- Waiting halls have a display/smart TV with a modern browser capable of rendering `/board/:hospitalId`.
