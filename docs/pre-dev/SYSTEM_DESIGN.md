# System Design & Architecture — QueueLess

> **Project**: QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch  
> **Document Owner**: Pre-Development Lead (`@PRAJWAL-GS77`)  
> **Contract Reference**: [`docs/API_CONTRACT.md`](../API_CONTRACT.md)  

---

## 1. System Architecture

QueueLess uses a decoupled 3-tier MERN + Socket.io architecture deployed on free-tier cloud infrastructure (**Vercel** for the React SPA, **Render** for the Node/Express + Socket.io server, and **MongoDB Atlas** for persistence).

```mermaid
flowchart LR
  subgraph Clients["Client Tier (Browser & Smart TV)"]
    P["Patient Mobile / Web\n(React 18 + Vite)"]
    S["Staff OPD Console\n(Space / Skip / Recall)"]
    A["Admin Dashboard\n(Recharts + CRUD)"]
    TV["Waiting-Hall TV Board\n(/board/:hospitalId)"]
  end

  subgraph Vercel["Vercel CDN (Frontend Hosting)"]
    SPA["Static React Bundle\n(Tailwind + Framer + GSAP + Socket.io-client)"]
  end

  subgraph Render["Render Web Service (Backend API & Real-Time)"]
    MW["Express Middleware\n(helmet, cors, rateLimit, protect, authorize)"]
    REST["REST Controllers\n(/api/auth, /hospitals, /tokens, /queue, /admin, /public)"]
    IO["Socket.io Server\n(Rooms: hospital:id, dept:id, user:id)"]
    ETA["Queue & Rolling ETA Engine\n(last 10 completions avgServiceMins)"]
  end

  subgraph Atlas["MongoDB Atlas (Database Tier)"]
    DB[("MongoDB Collections\nusers, hospitals, departments, tokens")]
  end

  P & S & A & TV -->|"HTTPS"| SPA
  SPA -->|"Axios REST + Bearer JWT"| MW
  SPA <-->|"WebSocket / Polling\n(join, leave, queue:update, token:called)"| IO
  MW --> REST
  REST --> ETA
  REST -->|"emitQueueUpdate / emitTokenCalled"| IO
  REST <-->|"Mongoose ODM\n(Atomic $inc + Partial Unique Index)"| DB
```

---

## 2. Use Case Diagram

```mermaid
flowchart LR
  Public["Public / TV Viewer"]
  Patient["Patient"]
  Staff["Hospital Staff"]
  Admin["Admin"]

  subgraph QueueLess["QueueLess OPD System"]
    UC1["Browse Hospitals & Live Counts"]
    UC2["View Fullscreen TV Board (/board/:id)"]
    UC3["Register / Login (JWT)"]
    UC4["Book OPD Token (1 Active / Dept)"]
    UC5["Track Live ETA & Leave-Home Alert"]
    UC6["Cancel Own Token"]
    UC7["Call Next Token (Space)"]
    UC8["Skip / Recall / Pause Counter"]
    UC9["Manage Hospitals & Departments"]
    UC10["Provision Staff & View Analytics"]
  end

  Public --> UC1
  Public --> UC2
  Patient --> UC1
  Patient --> UC3
  Patient --> UC4
  Patient --> UC5
  Patient --> UC6
  Staff --> UC3
  Staff --> UC7
  Staff --> UC8
  Admin --> UC3
  Admin --> UC7
  Admin --> UC8
  Admin --> UC9
  Admin --> UC10
```

---

## 3. Entity-Relationship (ER) Diagram

Matches the Mongoose schemas in `server/src/models/User.js`, `Hospital.js`, `Department.js`, and `Token.js`:

```mermaid
erDiagram
  HOSPITAL ||--o{ DEPARTMENT : "contains"
  HOSPITAL ||--o{ USER : "employs (staff)"
  HOSPITAL ||--o{ TOKEN : "hosts"
  DEPARTMENT ||--o{ TOKEN : "issues"
  USER ||--o{ TOKEN : "books (patient)"

  USER {
    string _id PK
    string name
    string email UK
    string phone
    string passwordHash
    string role "patient | staff | admin"
    string hospital FK "nullable Hospital ref"
    date createdAt
    date updatedAt
  }

  HOSPITAL {
    string _id PK
    string name
    string nameKn
    string code UK
    string area
    string address
    string phone
    number established
    number location_lat
    number location_lng
    date createdAt
    date updatedAt
  }

  DEPARTMENT {
    string _id PK
    string hospital FK "Hospital ref"
    string name
    string nameKn
    string prefix "Unique per hospital (A-Z)"
    string room
    number currentToken
    number lastIssuedToken
    number avgServiceMins "Default 6"
    string status "open | paused | closed"
    number[] recentServiceDurations "Last 10 durations"
    number servedToday
    number skippedToday
    date servingStartedAt
    date createdAt
    date updatedAt
  }

  TOKEN {
    string _id PK
    number number
    string label "e.g. A-054"
    string patient FK "User ref"
    string patientName
    string patientPhone
    string hospital FK "Hospital ref"
    string department FK "Department ref"
    string status "waiting | serving | done | skipped | cancelled"
    date issuedAt
    date calledAt
    date completedAt
    date skippedAt
    date cancelledAt
    date createdAt
    date updatedAt
  }
```

> **Key Integrity Index**: `Token` enforces a partial unique index on `{ patient: 1, department: 1 }` where `status ∈ ["waiting", "serving"]`, guaranteeing at most one active token per patient per department even under concurrent requests.

---

## 4. Sequence Diagrams

### 4.1 Patient Gets Token (`POST /api/tokens`)

```mermaid
sequenceDiagram
  autonumber
  actor Patient as Patient (/patient)
  participant API as Express API (/api/tokens)
  participant Auth as protect + authorize('patient')
  participant Dept as MongoDB: Department
  participant Tok as MongoDB: Token
  participant IO as Socket.io Server

  Patient->>API: POST /api/tokens { departmentId } + Bearer JWT
  API->>Auth: Verify JWT & role === 'patient'
  Auth-->>API: req.user attached
  API->>Dept: findById(departmentId)
  alt Department not found or closed
    API-->>Patient: 404 Not Found / 400 Counter Closed
  end
  API->>Tok: findOne({ patient, department, status: waiting|serving })
  alt Active token already exists
    API-->>Patient: 409 Conflict ("Already hold active token")
  end
  API->>Dept: findOneAndUpdate({ _id, status != 'closed' }, { $inc: { lastIssuedToken: 1 } })
  Dept-->>API: updatedDept (atomic nextNum)
  API->>Tok: create({ number: nextNum, label, status: 'waiting', ... })
  Tok-->>API: createdToken
  API->>IO: emitQueueUpdate(deptView) to hospital:<id> & dept:<id>
  API-->>Patient: 201 Created (enriched token with peopleAhead & etaMinutes)
```

### 4.2 Staff Calls Next Token → Live Update (`POST /api/queue/:departmentId/next`)

```mermaid
sequenceDiagram
  autonumber
  actor Staff as Staff Nurse (/staff)
  participant API as Express API (/api/queue/:deptId/next)
  participant Guard as protect + authorize + assertStaffHospitalScope
  participant DB as MongoDB (Department & Token)
  participant IO as Socket.io Server
  actor Patient as Patient (/patient)
  actor TV as TV Board (/board/:hospitalId)

  Staff->>API: Press Space -> POST /api/queue/:deptId/next
  API->>Guard: Verify JWT, role in [staff, admin], hospital scope
  Guard-->>API: Authorized
  API->>DB: Verify dept.status === 'open' (else 400)
  API->>DB: Mark current 'serving' token -> 'done', increment servedToday
  API->>DB: Update rolling 10-sample avgServiceMins
  API->>DB: Find lowest-number 'waiting' token, promote -> 'serving', set calledAt
  API->>DB: Update dept.currentToken & dept.servingStartedAt
  API->>IO: emit('queue:update') -> rooms hospital:<id>, dept:<id>
  API->>IO: emit('token:called') -> rooms hospital:<id>, dept:<id>, user:<id>
  IO-->>Patient: Live peopleAhead, etaMinutes & Leave-Home / vibration alert
  IO-->>TV: Split-flap numeral flip + Web Audio two-tone station chime
  API-->>Staff: 200 OK (updated queue snapshot)
```

---

## 5. Data Flow Diagrams (DFD)

### 5.1 DFD Level 0 (Context Diagram)

```mermaid
flowchart LR
  P["Patient"] -->|"Registration, Login, Book/Cancel Token"| SYS(("0.0\nQueueLess\nOPD System"))
  SYS -->|"Digital Slip, Live ETA, Leave-Home Alert"| P
  S["Hospital Staff"] -->|"Call Next, Skip, Recall, Counter Status"| SYS
  SYS -->|"Department Queue Snapshot & Stats"| S
  A["Admin"] -->|"Hospital/Dept CRUD, Staff Provisioning"| SYS
  SYS -->|"Citywide Wait & Load Analytics"| A
  SYS -->|"Public Board & Chime Updates"| TV["Waiting-Hall TV"]
```

### 5.2 DFD Level 1 (Core Processes & Data Stores)

```mermaid
flowchart TD
  P["Patient"] -->|"Credentials"| P1["1.0 Auth & RBAC"]
  S["Staff"] -->|"Credentials"| P1
  A["Admin"] -->|"Credentials"| P1
  P1 <-->|"Read/Write"| D1[("D1: Users")]

  P -->|"Book / Cancel"| P2["2.0 Token Booking & ETA"]
  P2 <-->|"Atomic $inc / Read"| D2[("D2: Departments")]
  P2 <-->|"Insert / Query / Cancel"| D3[("D3: Tokens")]
  P2 -->|"queue:update"| P5["5.0 Real-Time Broadcaster"]

  S -->|"Next / Skip / Recall / Status"| P3["3.0 Queue Progression"]
  P3 <-->|"Update Serving & Rolling Avg"| D2
  P3 <-->|"Transition Status"| D3
  P3 -->|"queue:update & token:called"| P5

  A -->|"CRUD & Analytics Query"| P4["4.0 Admin & Analytics"]
  P4 <-->|"Manage"| D4[("D4: Hospitals")]
  P4 <-->|"Manage"| D2
  P4 <-->|"Provision Staff"| D1
  P4 -->|"Aggregate Today Stats"| D3

  P5 -->|"Socket.io Rooms"| TV["Waiting-Hall TV & Patient UI"]
```

---

## 6. Role-Permission Matrix

Aligned with [`docs/API_CONTRACT.md`](../API_CONTRACT.md) and [`server/src/middleware/auth.js`](../../server/src/middleware/auth.js):

| Endpoint / Resource | Public | `patient` | `staff` | `admin` | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `POST /api/auth/register` | Allow | Allow | Allow | Allow | Always creates `role: "patient"` |
| `POST /api/auth/login` | Allow | Allow | Allow | Allow | Returns JWT + user (+ `hospital` for staff) |
| `GET /api/auth/me` | Deny (`401`) | Allow | Allow | Allow | Returns authenticated user |
| `GET /api/hospitals`, `GET /api/hospitals/:id` | Allow | Allow | Allow | Allow | Public hospital & dept summaries |
| `GET /api/hospitals/:id/departments` | Allow | Allow | Allow | Allow | Public department queue summaries |
| `GET /api/public/board/:hospitalId` | Allow | Allow | Allow | Allow | Zero-login TV departure board |
| `POST /api/tokens`, `GET /api/tokens/me` | Deny (`401`) | Allow | Deny (`403`) | Deny (`403`) | Patient-only token booking & history |
| `PATCH /api/tokens/:id/cancel` | Deny (`401`) | Owner only | Deny (`403`) | Allow | Owner (`token.patient === user._id`) or `admin` |
| `GET /api/queue/:departmentId` | Deny (`401`) | Deny (`403`) | Scoped | Allow | `staff` restricted to `user.hospital._id` |
| `POST /api/queue/:departmentId/next\|skip\|recall` | Deny (`401`) | Deny (`403`) | Scoped | Allow | `staff` restricted to `user.hospital._id` |
| `PATCH /api/queue/:departmentId/status` | Deny (`401`) | Deny (`403`) | Scoped | Allow | `open` \| `paused` \| `closed` |
| `POST\|PUT\|DELETE /api/hospitals*` & `departments*` | Deny (`401`) | Deny (`403`) | Deny (`403`) | Allow | Admin-only CRUD |
| `GET\|DELETE /api/admin/users*`, `POST /api/admin/staff`, `GET /api/admin/stats` | Deny (`401`) | Deny (`403`) | Deny (`403`) | Allow | Admin-only management & analytics |
