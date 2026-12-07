# QueueLess — Backend Server (`/server`)

Real-time Node.js + Express + MongoDB (Mongoose) + Socket.io backend for **QueueLess**, implementing every REST endpoint, queue rule, rolling ETA calculation, and WebSocket room/event defined in [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md).

---

## 1. Prerequisites

- **Node.js** v18+ (tested on v26)
- **MongoDB** v6+ running locally (`mongodb://127.0.0.1:27017/queueless`) or a MongoDB Atlas connection string

---

## 2. Quick Setup

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Or run both backend (`/server`) and frontend (`/client`) together from the repository root:

```bash
npm install
npm run dev
```

### Environment Variables (`server/.env`)

| Variable | Example | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | HTTP & Socket.io server port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/queueless` | MongoDB connection URI |
| `JWT_SECRET` | `your_long_random_secret` | HMAC secret for signing 7-day JWTs |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s) for REST & Socket.io (comma-separated) |

### NPM Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `nodemon server.js` | Development server with hot reload |
| `npm start` | `node server.js` | Production server start |
| `npm run seed` | `node src/seed/seed.js` | Reset and seed 5 Bengaluru hospitals, 30 departments, demo accounts, and live tokens |

### Seeded Demo Accounts (`Demo@123`)

| Role | Email | Password | Hospital Scope |
| :--- | :--- | :--- | :--- |
| `patient` | `patient@queueless.in` | `Demo@123` | Active token `A-050` at Victoria Hospital (`dept_victoria_a`) |
| `staff` | `staff@queueless.in` | `Demo@123` | Victoria Hospital (`hosp_victoria`) |
| `staff` | `staff.bowring@queueless.in` | `Demo@123` | Bowring & Lady Curzon Hospital (`hosp_bowring`) |
| `admin` | `admin@queueless.in` | `Demo@123` | Citywide (all hospitals & users) |

---

## 3. REST API Endpoint Table

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server health probe |
| `POST` | `/auth/register` | Public (rate-limited) | Self-register a `patient` account, returns `{ token, user }` (`201`) |
| `POST` | `/auth/login` | Public (rate-limited) | Authenticate with email + password, returns `{ token, user }` (`200`) |
| `GET` | `/auth/me` | Authenticated | Return current authenticated user (`{ user }`) |
| `GET` | `/hospitals` | Public | List all hospitals with embedded department summaries & `totalWaiting` |
| `GET` | `/hospitals/:id` | Public | Single hospital with departments |
| `POST` | `/hospitals` | `admin` | Create a new hospital (`201`) |
| `PUT` | `/hospitals/:id` | `admin` | Update hospital details |
| `DELETE` | `/hospitals/:id` | `admin` | Delete hospital, its departments, and related tokens |
| `GET` | `/hospitals/:id/departments` | Public | List departments and live queue metrics for a hospital |
| `POST` | `/hospitals/:id/departments` | `admin` | Create a department (`409` on duplicate prefix within hospital) |
| `PUT` | `/hospitals/:hospitalId/departments/:departmentId` | `admin` | Update department settings or status |
| `DELETE` | `/hospitals/:hospitalId/departments/:departmentId` | `admin` | Delete department and its tokens |
| `POST` | `/tokens` | `patient` | Atomically issue next token (`$inc` on `lastIssuedToken`), 1 active per dept (`409` duplicate) |
| `GET` | `/tokens/me` | `patient` | List patient's active and historical tokens with live `peopleAhead` & `etaMinutes` |
| `PATCH` | `/tokens/:id/cancel` | `patient` (owner) / `admin` | Cancel an active token and emit `queue:update` |
| `GET` | `/queue/:departmentId` | `staff` (own hospital) / `admin` | Live queue snapshot (`department`, `hospital`, `currentServing`, `waitingQueue`, `skippedQueue`, `stats`) |
| `POST` | `/queue/:departmentId/next` | `staff` (own hospital) / `admin` | Complete current token, update rolling 10-sample `avgServiceMins`, promote next waiting token |
| `POST` | `/queue/:departmentId/skip` | `staff` (own hospital) / `admin` | Mark current serving token `skipped` and promote next waiting token if counter is open |
| `POST` | `/queue/:departmentId/recall` | `staff` (own hospital) / `admin` | Recall most recently skipped token to `serving` (or re-announce active token) |
| `PATCH` | `/queue/:departmentId/status` | `staff` (own hospital) / `admin` | Set counter status to `open`, `paused`, or `closed` |
| `GET` | `/admin/users` | `admin` | List all sanitized user accounts |
| `POST` | `/admin/staff` | `admin` | Provision a `staff` account assigned to a hospital (`201`) |
| `DELETE` | `/admin/users/:id` | `admin` | Remove a user account (`400` if attempting self-delete) |
| `GET` | `/admin/stats` | `admin` | MongoDB-aggregated citywide KPIs, hourly OPD volume, hospital wait & department load |
| `GET` | `/public/board/:hospitalId` | Public | Zero-login waiting-hall TV departure board snapshot |

---

## 4. Socket.io Real-Time Protocol

Socket URL: `http://localhost:5000`

- **Client → Server**:
  - `join` with `"hospital:<id>"`, `"dept:<id>"`, or `"user:<id>"`
  - `leave` with the same room string
- **Server → Client**:
  - `queue:update` → broadcast to `hospital:<hospitalId>` and `dept:<departmentId>`
  - `token:called` → broadcast to `hospital:<hospitalId>`, `dept:<departmentId>`, and `user:<userId>`

---

## 5. Folder Structure

```text
server/
├── server.js                  # HTTP + Socket.io bootstrap
├── .env.example               # Environment variable template
├── package.json
├── README.md
├── VIVA_NOTES.md              # Architecture & viva explanation guide
└── src/
    ├── app.js                 # Express app, Helmet, CORS, Morgan, routes & error handler
    ├── config/db.js           # Mongoose connection helper
    ├── models/                # User, Hospital, Department, Token schemas & indexes
    ├── middleware/            # JWT protect, RBAC authorize, validation, rate limit, error handler
    ├── controllers/           # Auth, Hospitals, Tokens, Queue, Admin, Public logic
    ├── routes/                # Express routers + express-validator chains
    ├── sockets/index.js       # Socket.io server & room broadcast helpers
    ├── utils/                 # ApiError, JWT, formatters, rolling ETA & queue snapshot helpers
    └── seed/seed.js           # Deterministic Bengaluru hospital demo seeder
```
