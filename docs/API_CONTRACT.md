# QueueLess — REST & Socket.io API Contract

> **Source of Truth for Backend (`/server`) & QA (`/tests`)**
> Every endpoint, request payload, response shape, HTTP status code, and Socket.io event below matches `client/src/services/api.js` and `client/src/services/socket.js` 1:1.

---

## 1. Base URLs & Authentication

| Service | Local Development URL | Env Variable (`client/.env`) |
| :--- | :--- | :--- |
| REST API | `http://localhost:5000/api` | `VITE_API_URL` |
| Socket.io | `http://localhost:5000` | `VITE_SOCKET_URL` |
| Mock Adapter | In-memory + `localStorage` | `VITE_USE_MOCK=true` |

### Authorization Header
Protected routes require a Bearer JWT in the `Authorization` header:
```http
Authorization: Bearer <jwt_token>
```

### Standard Error Shape
All error responses MUST return JSON with a human-readable `message` field:
```json
{
  "message": "You already hold active token A-050 in General Medicine."
}
```
- `400` — Validation error or invalid state transition (e.g., booking on a `closed` counter)
- `401` — Missing, expired, or invalid token (client clears session and redirects to `/login`)
- `403` — Authenticated user lacks required role (`patient`, `staff`, `admin`) or hospital scope
- `404` — Resource not found
- `409` — Conflict (duplicate email, duplicate department prefix, or second active token in the same department)

### Mandatory Seeded Demo Accounts
Both mock mode and the real MongoDB seed script MUST include these three accounts with password `Demo@123`:

| Role | Email | Password | Assigned Hospital |
| :--- | :--- | :--- | :--- |
| `patient` | `patient@queueless.in` | `Demo@123` | — |
| `staff` | `staff@queueless.in` | `Demo@123` | Victoria Hospital (`hosp_victoria`) |
| `admin` | `admin@queueless.in` | `Demo@123` | — |

---

## 2. Core Queue & ETA Domain Rules

1. **Token Labels**: Formatted as `<PREFIX>-<3-digit zero-padded number>`, e.g., `A-047`, `B-008`.
2. **One Active Token per Department**: A patient may hold at most **one** token with status `waiting` or `serving` per `departmentId`. Attempting to book another returns `409 Conflict`. Patients may hold active tokens in *different* departments simultaneously.
3. **People Ahead Calculation (`peopleAhead`)**:
   - If `status === "serving"`: `peopleAhead = 0`
   - If `status === "waiting"`: `peopleAhead = (count of tokens in same department with status === "waiting" and number < token.number) + (1 if any token in same department currently has status === "serving", else 0)`
   - Otherwise (`done`, `skipped`, `cancelled`): `peopleAhead = 0`
4. **Estimated Wait Formula (`etaMinutes`)**:
   - `etaMinutes = peopleAhead * department.avgServiceMins` (when `status === "waiting"`, else `0`).
5. **Rolling Service Time (`avgServiceMins`)**:
   - Rolling rounded mean of the last **10** completed (`serving` → `done`) consultation durations in minutes.
   - Default for newly created departments before completions: `6` minutes.

---

## 3. Authentication Endpoints

### `POST /api/auth/register`
- **Access**: Public (creates `role: "patient"` accounts only)
- **Request Body**:
```json
{
  "name": "Raghavendra Rao",
  "email": "patient@queueless.in",
  "phone": "+91 98450 41209",
  "password": "Demo@123"
}
```
- **Response `201 Created`**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "user_patient_demo",
    "name": "Raghavendra Rao",
    "email": "patient@queueless.in",
    "phone": "+91 98450 41209",
    "role": "patient",
    "createdAt": "2026-11-12T08:30:00.000Z"
  }
}
```

### `POST /api/auth/login`
- **Access**: Public
- **Request Body**:
```json
{
  "email": "staff@queueless.in",
  "password": "Demo@123"
}
```
- **Response `200 OK`** (includes populated `hospital` summary for `staff`):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "user_staff_demo",
    "name": "Kavitha Murthy",
    "email": "staff@queueless.in",
    "phone": "+91 98802 19340",
    "role": "staff",
    "hospital": {
      "_id": "hosp_victoria",
      "name": "Victoria Hospital",
      "nameKn": "ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ",
      "area": "KR Market",
      "code": "BLR-VH-01"
    }
  }
}
```

### `GET /api/auth/me`
- **Access**: Authenticated (`patient`, `staff`, `admin`)
- **Response `200 OK`**:
```json
{
  "user": {
    "_id": "user_patient_demo",
    "name": "Raghavendra Rao",
    "email": "patient@queueless.in",
    "phone": "+91 98450 41209",
    "role": "patient"
  }
}
```

---

## 4. Hospitals & Departments Endpoints

### `GET /api/hospitals`
- **Access**: Public
- **Response `200 OK`**: Array of hospitals with embedded department queue summaries.
```json
[
  {
    "_id": "hosp_victoria",
    "name": "Victoria Hospital",
    "nameKn": "ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ",
    "code": "BLR-VH-01",
    "area": "KR Market",
    "address": "Fort Rd, Near City Market, Bengaluru 560002",
    "phone": "080-2670-1150",
    "totalWaiting": 24,
    "departments": [
      {
        "_id": "dept_victoria_a",
        "hospitalId": "hosp_victoria",
        "name": "General Medicine",
        "nameKn": "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ",
        "prefix": "A",
        "room": "Block A · Counter 01",
        "currentToken": 47,
        "currentLabel": "A-047",
        "lastIssuedToken": 53,
        "avgServiceMins": 6,
        "servedToday": 46,
        "skippedToday": 2,
        "status": "open",
        "waitingCount": 6
      }
    ]
  }
]
```

### `GET /api/hospitals/:id`
- **Access**: Public
- **Response `200 OK`**: Single hospital object with `departments` array (same shape as item above).

### `POST /api/hospitals`
- **Access**: `admin`
- **Request Body**:
```json
{
  "name": "Sanjay Gandhi Institute of Trauma",
  "nameKn": "ಸಂಜಯ್ ಗಾಂಧಿ ಆಸ್ಪತ್ರೆ",
  "code": "BLR-SGI-06",
  "area": "Byrasandra",
  "address": "1st Block, Jayanagar East, Bengaluru 560011",
  "phone": "080-2656-4516"
}
```
- **Response `201 Created`**: Created hospital object.

### `PUT /api/hospitals/:id`
- **Access**: `admin`
- **Request Body**: Partial or full hospital fields (`name`, `nameKn`, `code`, `area`, `address`, `phone`).
- **Response `200 OK`**: Updated hospital object.

### `DELETE /api/hospitals/:id`
- **Access**: `admin`
- **Response `200 OK`**: `{ "message": "Hospital and its departments deleted." }`

### `GET /api/hospitals/:id/departments`
- **Access**: Public
- **Response `200 OK`**:
```json
[
  {
    "_id": "dept_victoria_a",
    "hospitalId": "hosp_victoria",
    "name": "General Medicine",
    "nameKn": "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ",
    "prefix": "A",
    "room": "Block A · Counter 01",
    "currentToken": 47,
    "currentLabel": "A-047",
    "lastIssuedToken": 53,
    "avgServiceMins": 6,
    "servedToday": 46,
    "skippedToday": 2,
    "status": "open",
    "waitingCount": 6
  }
]
```

### `POST /api/hospitals/:id/departments`
- **Access**: `admin`
- **Request Body**:
```json
{
  "name": "Ophthalmology",
  "nameKn": "ನೇತ್ರ ಚಿಕಿತ್ಸಾ ವಿಭಾಗ",
  "prefix": "G",
  "room": "Eye Wing · Room 102",
  "avgServiceMins": 6,
  "status": "open"
}
```
- **Response `201 Created`**: Created department object. Returns `409` if `prefix` already exists in that hospital.

### `PUT /api/hospitals/:hospitalId/departments/:departmentId`
- **Access**: `admin`
- **Request Body**: `{ "name"?, "nameKn"?, "prefix"?, "room"?, "avgServiceMins"?, "status"? }`
- **Response `200 OK`**: Updated department object.

### `DELETE /api/hospitals/:hospitalId/departments/:departmentId`
- **Access**: `admin`
- **Response `200 OK`**: `{ "message": "Department deleted." }`

---

## 5. Patient Token Endpoints

### `POST /api/tokens`
- **Access**: `patient`
- **Request Body**:
```json
{
  "departmentId": "dept_victoria_a"
}
```
- **Response `201 Created`**:
```json
{
  "_id": "tok_1733501200000",
  "number": 54,
  "label": "A-054",
  "status": "waiting",
  "peopleAhead": 7,
  "etaMinutes": 42,
  "issuedAt": "2026-12-06T09:14:00.000Z",
  "calledAt": null,
  "completedAt": null,
  "skippedAt": null,
  "cancelledAt": null,
  "patientName": "Raghavendra Rao",
  "patientPhone": "+91 98450 41209",
  "hospital": {
    "_id": "hosp_victoria",
    "name": "Victoria Hospital",
    "nameKn": "ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ",
    "area": "KR Market",
    "code": "BLR-VH-01",
    "address": "Fort Rd, Near City Market, Bengaluru 560002"
  },
  "department": {
    "_id": "dept_victoria_a",
    "name": "General Medicine",
    "nameKn": "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ",
    "prefix": "A",
    "room": "Block A · Counter 01",
    "currentToken": 47,
    "currentLabel": "A-047",
    "avgServiceMins": 6,
    "status": "open"
  }
}
```

### `GET /api/tokens/me`
- **Access**: `patient`
- **Response `200 OK`**: Array of all tokens belonging to the logged-in patient, sorted newest `issuedAt` first, with live `peopleAhead` and `etaMinutes` computed.

### `PATCH /api/tokens/:id/cancel`
- **Access**: `patient` (owner) or `admin`
- **Response `200 OK`**: Updated token object with `status: "cancelled"` and `cancelledAt` timestamp. Triggers `queue:update` broadcast on the department.

---

## 6. Staff OPD Queue Control Endpoints

> **Scope rule**: Users with `role: "staff"` may only access departments where `department.hospitalId === user.hospital._id`. `admin` may access any department.

### `GET /api/queue/:departmentId`
- **Access**: `staff`, `admin`
- **Response `200 OK`**:
```json
{
  "department": {
    "_id": "dept_victoria_a",
    "hospitalId": "hosp_victoria",
    "name": "General Medicine",
    "prefix": "A",
    "room": "Block A · Counter 01",
    "currentToken": 47,
    "currentLabel": "A-047",
    "lastIssuedToken": 53,
    "avgServiceMins": 6,
    "servedToday": 46,
    "skippedToday": 2,
    "status": "open",
    "waitingCount": 6
  },
  "hospital": {
    "_id": "hosp_victoria",
    "name": "Victoria Hospital",
    "area": "KR Market",
    "code": "BLR-VH-01"
  },
  "currentServing": {
    "_id": "tok_dept_victoria_a_47",
    "number": 47,
    "label": "A-047",
    "status": "serving",
    "patientName": "Lakshmi Devi N.",
    "patientPhone": "+91 98450 11902",
    "issuedAt": "2026-12-06T08:40:00.000Z",
    "calledAt": "2026-12-06T09:12:00.000Z"
  },
  "waitingQueue": [],
  "skippedQueue": [],
  "stats": {
    "servedToday": 46,
    "skippedToday": 2,
    "avgServiceMins": 6,
    "waitingCount": 6
  }
}
```

### `POST /api/queue/:departmentId/next`
- **Access**: `staff`, `admin`
- **Behavior**:
  1. Requires `department.status === "open"` (else `400`).
  2. Marks current `serving` token (if any) as `done`, increments `servedToday`, updates rolling 10-sample `avgServiceMins`.
  3. Promotes lowest-number `waiting` token to `serving`, sets `calledAt`, updates `department.currentToken`.
  4. Emits `queue:update` and `token:called`.
- **Response `200 OK`**: Updated queue snapshot (same shape as `GET /api/queue/:departmentId`).

### `POST /api/queue/:departmentId/skip`
- **Access**: `staff`, `admin`
- **Behavior**: Marks current `serving` token `skipped`, increments `skippedToday`, promotes next `waiting` token if department is `open`, emits `queue:update` (and `token:called` if a new token is promoted).
- **Response `200 OK`**: Updated queue snapshot.

### `POST /api/queue/:departmentId/recall`
- **Access**: `staff`, `admin`
- **Behavior**: Recalls the most recently `skipped` token back to `serving` (returning any currently `serving` token to `waiting`), or re-emits `token:called` for the active `serving` token if `skippedQueue` is empty.
- **Response `200 OK`**: Updated queue snapshot.

### `PATCH /api/queue/:departmentId/status`
- **Access**: `staff`, `admin`
- **Request Body**: `{ "status": "open" | "paused" | "closed" }`
- **Response `200 OK`**: Updated department object. Emits `queue:update`.

---

## 7. Admin Management & Analytics Endpoints

### `GET /api/admin/users`
- **Access**: `admin`
- **Response `200 OK`**: Array of sanitized users (`_id`, `name`, `email`, `phone`, `role`, `hospital?`, `createdAt`).

### `POST /api/admin/staff`
- **Access**: `admin`
- **Request Body**:
```json
{
  "name": "Nurse Suma K.",
  "email": "suma.victoria@queueless.in",
  "phone": "+91 98455 21098",
  "password": "Staff@123",
  "hospitalId": "hosp_victoria"
}
```
- **Response `201 Created`**: Created staff user object with populated `hospital`.

### `DELETE /api/admin/users/:id`
- **Access**: `admin`
- **Response `200 OK`**: `{ "message": "User removed." }` (returns `400` if admin attempts to delete their own account).

### `GET /api/admin/stats`
- **Access**: `admin`
- **Response `200 OK`**:
```json
{
  "totals": {
    "hospitalsCount": 5,
    "departmentsCount": 30,
    "openDepartments": 28,
    "totalTokensToday": 968,
    "servedToday": 854,
    "activeWaiting": 114,
    "avgWaitMins": 24,
    "usersCount": 6
  },
  "tokensByHour": [
    { "hour": "08:00", "issued": 64, "served": 52 }
  ],
  "avgWaitByHospital": [
    {
      "hospitalId": "hosp_victoria",
      "shortName": "Victoria",
      "name": "Victoria Hospital",
      "area": "KR Market",
      "avgWaitMins": 25,
      "waitingCount": 24
    }
  ],
  "departmentLoad": [
    { "department": "General Medicine", "waiting": 26, "served": 185 }
  ]
}
```

---

## 8. Public Waiting-Hall TV Board Endpoint

### `GET /api/public/board/:hospitalId`
- **Access**: Public (no auth — designed for wall-mounted smart TVs in OPD waiting halls)
- **Response `200 OK`**:
```json
{
  "hospital": {
    "_id": "hosp_victoria",
    "name": "Victoria Hospital",
    "nameKn": "ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ",
    "code": "BLR-VH-01",
    "area": "KR Market",
    "address": "Fort Rd, Near City Market, Bengaluru 560002"
  },
  "departments": [],
  "serverTime": "2026-12-06T09:15:00.000Z"
}
```

---

## 9. Socket.io Real-Time Protocol

### Client → Server Events
| Event | Payload | Purpose |
| :--- | :--- | :--- |
| `join` | `"hospital:<hospitalId>"` \| `"dept:<departmentId>"` \| `"user:<userId>"` | Subscribe socket to hospital board, department counter, or personal token notifications |
| `leave` | `"hospital:<hospitalId>"` \| `"dept:<departmentId>"` \| `"user:<userId>"` | Unsubscribe when leaving view |

### Server → Client Events
#### `queue:update`
Broadcast to `"hospital:<hospitalId>"` and `"dept:<departmentId>"` whenever a token is booked, cancelled, called, skipped, recalled, or department status changes:
```json
{
  "departmentId": "dept_victoria_a",
  "hospitalId": "hosp_victoria",
  "currentToken": 48,
  "currentLabel": "A-048",
  "waitingCount": 5,
  "avgServiceMins": 6,
  "status": "open"
}
```

#### `token:called`
Broadcast to `"hospital:<hospitalId>"`, `"dept:<departmentId>"`, and `"user:<userId>"` when a token transitions to `serving`:
```json
{
  "tokenId": "tok_dept_victoria_a_48",
  "label": "A-048",
  "number": 48,
  "departmentId": "dept_victoria_a",
  "hospitalId": "hosp_victoria",
  "userId": "user_patient_2",
  "patientName": "Lakshmi Devi N."
}
```
