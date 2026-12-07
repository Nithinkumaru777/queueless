# QueueLess Backend — Viva Preparation Notes

Concise technical walkthrough of the `/server` backend for CIA-3 viva presentation and code defense.

---

## 1. High-Level Architecture

QueueLess uses a **layered MVC + Real-Time Event** architecture on Node.js:

```text
React Client (/client)
   │  REST (Axios + Bearer JWT)         WebSocket (socket.io-client)
   ▼                                              ▼
Express App (src/app.js)                 Socket.io Server (src/sockets/index.js)
   │ Helmet → CORS → Morgan → RateLimit           │ Rooms: hospital:<id>, dept:<id>, user:<id>
   ▼                                              │
Routes + express-validator (src/routes/)          │
   │                                              │
   ▼                                              │
Auth & RBAC Middleware (src/middleware/)          │
   │ protect() → authorize(...roles)              │
   ▼                                              │
Controllers (src/controllers/) ───────────────────┘ emitQueueUpdate / emitTokenCalled
   │
   ▼
Mongoose Models & Indexes (src/models/)
   │
   ▼
MongoDB (hospitals, departments, users, tokens)
```

### Why Separate `src/app.js` and `server.js`?
- `src/app.js` constructs and exports the Express app without binding a TCP port.
- `server.js` loads `.env`, connects to MongoDB, wraps `app` in `http.createServer(app)`, attaches Socket.io to that shared HTTP server, and listens on `PORT=5000`.
- This keeps HTTP + WebSockets on a **single port** (`5000`) and makes automated testing clean.

---

## 2. Database Schema & Indexing Design

Four MongoDB collections defined in `server/src/models/`:

1. **`User`**: `name`, `email` (unique, lowercase), `phone`, `passwordHash` (`select: false` so hashes never leak in queries), `role` (`patient | staff | admin`), `hospital` (ref `Hospital`, required for `staff`).
2. **`Hospital`**: `name`, `nameKn` (Kannada), `code` (unique sparse), `area`, `address`, `phone`, `established`, `location { lat, lng }`.
3. **`Department`**: `hospital` (ref `Hospital`), `name`, `nameKn`, `prefix` (`A`–`F`), `room`, `currentToken`, `lastIssuedToken`, `avgServiceMins` (default `6`), `status` (`open | paused | closed`), `recentServiceDurations` (last 10 durations), `servedToday`, `skippedToday`, `servingStartedAt`.
4. **`Token`**: `number`, `label` (`"A-047"`), `patient` (ref `User`), `patientName`, `patientPhone`, `hospital` (ref `Hospital`), `department` (ref `Department`), `status` (`waiting | serving | done | skipped | cancelled`), timestamps (`issuedAt`, `calledAt`, `completedAt`, `skippedAt`, `cancelledAt`).

### Key Indexes (and why each exists)
- **`User.email` (unique)**: Fast login lookup and prevents duplicate registrations.
- **`Department.{ hospital: 1, prefix: 1 }` (compound unique)**: Guarantees two departments in the same hospital cannot share prefix `"A"`, while different hospitals can each have prefix `"A"`.
- **`Token.{ department: 1, status: 1, number: 1 }`**: Powers `waitingQueue`, `Call Next` (`sort({ number: 1 })`), and `peopleAhead` count queries without collection scans.
- **`Token.{ patient: 1, department: 1 }` with `partialFilterExpression: { status: { $in: ['waiting', 'serving'] } }` (partial unique index)**: Enforces the **one active token per patient per department** rule directly inside MongoDB even under race conditions, while still allowing multiple historical (`done`/`cancelled`/`skipped`) tokens for the same patient in that department!

### Why Custom String `_id` with ObjectId Default?
- All 4 schemas declare `_id: { type: String, default: () => new mongoose.Types.ObjectId().toString() }`.
- Newly created records automatically get standard 24-character ObjectId strings, while seeded demo hospitals/departments keep deterministic IDs (`hosp_victoria`, `dept_victoria_a`) matching the frontend links (`/board/hosp_victoria`) and `docs/API_CONTRACT.md` 1:1 with zero frontend changes.

---

## 3. JWT Authentication Flow

1. **Password Security**: Plaintext passwords are never stored. `User.hashPassword()` hashes with `bcryptjs` (10 salt rounds). `passwordHash` has `select: false`, so queries only load it explicitly during `POST /api/auth/login` via `.select('+passwordHash')`.
2. **Issuing Tokens**: On `POST /api/auth/register` or `POST /api/auth/login`, `signToken(user)` signs a JWT containing `{ sub: user._id, role: user.role }` with `JWT_SECRET` and `expiresIn: '7d'`.
3. **Verifying Requests (`protect` middleware)**:
   - Extracts `Authorization: Bearer <jwt>`.
   - Calls `jwt.verify(token, JWT_SECRET)`.
   - Fetches the user from MongoDB (with `.populate('hospital')` so staff scope is immediately available).
   - Rejects missing/expired/tampered tokens with `401 Unauthorized` — which triggers the Axios response interceptor on the frontend to clear `localStorage` and redirect to `/login`.

---

## 4. Role-Based Access Control (RBAC) & Hospital Scope

QueueLess enforces **two layers of authorization**:

1. **Role Guard (`authorize(...roles)`)**:
   - Higher-order middleware returning `(req, res, next)` that verifies `roles.includes(req.user.role)`, returning `403 Forbidden` otherwise.
   - Example: `router.post('/', protect, authorize('patient'), createToken)` blocks staff/admin from booking patient tokens; `router.use(protect, authorize('admin'))` protects `/api/admin/*`.
2. **Tenant / Hospital Scope Guard (`assertStaffHospitalScope(user, dept.hospital)`)**:
   - Even though a `staff` user passes `authorize('staff', 'admin')` on `/api/queue/:departmentId/*`, they must **only** control counters inside their own assigned hospital.
   - Example: `staff@queueless.in` (assigned to Victoria Hospital) attempting `POST /api/queue/dept_bowring_a/next` receives `403 Forbidden`. Admins bypass this check and can operate any hospital counter.

---

## 5. Atomic Token Issuing & Concurrency Safety

A classic concurrency bug in naive queue systems is **Read-Modify-Write**:
```js
// BAD — Race condition! Two concurrent requests both read 53 and both issue A-054.
const dept = await Department.findById(id);
dept.lastIssuedToken += 1;
await dept.save();
```

QueueLess prevents duplicate token numbers using **MongoDB atomic `$inc`**:
```js
const updatedDept = await Department.findOneAndUpdate(
  { _id: departmentId, status: { $ne: 'closed' } },
  { $inc: { lastIssuedToken: 1 } },
  { new: true }
);
```
- MongoDB executes document-level locking on `findOneAndUpdate`, so `$inc` is strictly atomic: if 10 patients click "Confirm & Print Token Slip" at the exact same millisecond, MongoDB guarantees they receive strictly unique sequential numbers (`54, 55, 56, ...`).
- Additionally, the partial unique index on `{ patient, department }` where `status ∈ ['waiting', 'serving']` guarantees that even if one patient double-clicks rapidly, the second insert hits duplicate key `11000` and cleanly returns `409 Conflict`.

---

## 6. Rolling Service Pace & ETA Calculation

Implemented in `server/src/utils/queueHelpers.js`:

1. **`peopleAhead`**:
   - For a `waiting` token: `(waiting tokens in same department with number < token.number) + (1 if a token is currently 'serving', else 0)`.
   - For `serving`, `done`, `skipped`, or `cancelled`: `0`.
2. **`etaMinutes`**:
   - `etaMinutes = peopleAhead × department.avgServiceMins` (for `waiting` tokens; else `0`).
3. **Rolling 10-Sample `avgServiceMins`**:
   - When staff clicks **Call Next**, the previous `serving` token transitions to `done`.
   - Consultation duration is computed from `Date.now() - serving.calledAt` (clamped safely so instant demo clicks don't collapse ETA to `0`), appended to `dept.recentServiceDurations`, trimmed to the last **10** entries, and averaged (rounded) into `dept.avgServiceMins`.
   - New departments default to `6` minutes.

---

## 7. Real-Time Socket.io Room Architecture

Instead of broadcasting every hospital's queue changes to every connected browser, Socket.io uses **scoped rooms** (`server/src/sockets/index.js`):

| Room Name | Who Joins It | Events Received |
| :--- | :--- | :--- |
| `hospital:<hospitalId>` | Public TV Board, Hospitals Directory, Landing Page, Staff Console | `queue:update`, `token:called` |
| `dept:<departmentId>` | Staff Console (selected dept), Patient Dashboard (for each active token's dept) | `queue:update`, `token:called` |
| `user:<userId>` | Logged-in Patient (`AuthContext` + `PatientDashboard`) | `token:called` (triggers chime, vibration & toast!) |

- **Deduplication**: We chain `.to(roomA).to(roomB).emit(...)` rather than calling `.emit()` separately per room. Socket.io automatically deduplicates recipients, so a Staff Console subscribed to both `hospital:<id>` and `dept:<id>` receives each `queue:update` exactly **once**.
- **Security**: `join` validates that room names start with `hospital:`, `dept:`, or `user:`.

---

## 8. Security & Production Hardening

- **Helmet** (`helmet()`): Sets HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, etc.).
- **CORS**: Restricted strictly to `CLIENT_URL` from `.env`.
- **Rate Limiting** (`express-rate-limit`): Applied to `/api/auth/login` and `/api/auth/register` to mitigate credential stuffing and brute-force attacks.
- **Input Validation** (`express-validator`): Validates every request body before reaching controllers, returning consistent `{ "message": "..." }` errors with `400 Bad Request`.
- **Central Error Handler** (`src/middleware/errorHandler.js`): Converts `ApiError`, Mongoose `ValidationError` (`400`), duplicate key `11000` (`409`), and JWT failures (`401`) into the exact `{ "message": "..." }` contract shape without leaking stack traces.

---

## 9. Common Viva Questions & Short Answers

- **Q: How do you prevent two patients from getting the same token number?**
  A: MongoDB's atomic `Department.findOneAndUpdate({ _id, status: { $ne: 'closed' } }, { $inc: { lastIssuedToken: 1 } }, { new: true })` increments the counter in a single atomic write operation.
- **Q: How do you prevent a patient from booking two tokens in the same department, while still letting them visit two different departments?**
  A: We check for an existing `waiting|serving` token for `{ patient, department }` (returning `409`) AND enforce it in MongoDB using a partial unique index on `{ patient: 1, department: 1 }` filtered to `status: { $in: ['waiting', 'serving'] }`.
- **Q: How do you stop Victoria Hospital staff from calling tokens at Bowring Hospital?**
  A: Every `/api/queue/:departmentId/*` controller calls `assertStaffHospitalScope(req.user, dept.hospital)`, which compares the JWT-authenticated staff member's assigned `hospital` ID against the target department's `hospital` ID and throws `403 Forbidden` on mismatch.
- **Q: Why does the TV waiting-hall board update instantly without polling?**
  A: The TV board joins the Socket.io room `hospital:<id>`. Whenever any controller mutates queue state (book, cancel, next, skip, recall, pause/resume), the server immediately emits `queue:update` and `token:called` to the affected rooms.
- **Q: How are Admin dashboard charts computed?**
  A: `GET /api/admin/stats` runs MongoDB aggregation pipelines (`Token.aggregate` grouped by IST hour via `$hour` with `timezone: '+05:30'`, plus live waiting-count `$group` by department) and combines them with hospital and department metrics.
