# QueueLess — 3-Minute Live Demo Script

> **Total Duration**: 3 minutes (180 seconds)  
> **Setup Before Presenting**:
> 1. Run full-stack mode (`npm run dev` at repo root after `npm run seed` in `/server`, with `VITE_USE_MOCK=false` in `client/.env`) — **Fallback**: set `VITE_USE_MOCK=true` in `client/.env` if offline.
> 2. Open **3 side-by-side browser windows** (or 1 regular + 1 incognito + 1 TV tab):
>    - **Window A**: `http://localhost:5173/board/hosp_victoria` (Public TV Waiting Hall Board — click Sound button once so browser audio is unlocked).
>    - **Window B**: `http://localhost:5173/patient` (Logged in as Patient: `patient@queueless.in` / `Demo@123`).
>    - **Window C**: `http://localhost:5173/staff` (Logged in as Staff: `staff@queueless.in` / `Demo@123`), switching to Admin (`admin@queueless.in`) at `02:15`.

---

## Beat-by-Beat Flow

### `0:00 – 0:25` · Problem & Public Waiting-Hall TV Board (25s)
- **Show**: Landing page `/` briefly, then **Window A (`/board/hosp_victoria`)** and `/hospitals`.
- **Say**:
  > "At Bengaluru government hospitals like Victoria and Bowring, OPD corridors crowd hours before counters open because patients have no wait visibility. QueueLess replaces guesswork with digital OPD slips and live railway-style split-flap boards."
- **Action**:
  - Toggle language (`EN` → `ಕನ್ನಡ` → `EN`) to show bilingual hospital/department names (`ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ`).
  - Point out the zero-login TV Board (`/board/hosp_victoria`) showing `A-047` now serving in General Medicine.

---

### `0:25 – 1:10` · Patient Portal & "Leave Home Now" Alert (45s)
- **Show**: **Window B (`/patient`)** logged in as `patient@queueless.in`.
- **Say**:
  > "Raghavendra holds active token `A-050` at Victoria Hospital. The circular `LiveWaitRing` shows people ahead and estimated wait (`peopleAhead × avgServiceMins`)."
- **Action**:
  1. Drag the **Travel Time slider** (`5–90 mins`) up until `etaMinutes <= travelMins` — highlight the marigold **"Leave Home Now"** banner.
  2. Click **Book Token** tab → demonstrate 3-step booking (choose hospital → open department, e.g., Pediatrics `B` → **Confirm & Print OPD Token**).
  3. Point out the `409 Conflict` guard if attempting to book a second active token in General Medicine (`A`).

---

### `1:10 – 2:05` · Staff OPD Console & Real-Time Socket.io Sync (55s)
- **Show**: **Window C (`/staff`)** beside **Window A (TV Board)** and **Window B (Patient Slip)**.
- **Say**:
  > "Hospital staff (`staff@queueless.in`) are strictly scoped by JWT + middleware to Victoria Hospital only. They advance the queue in one keystroke using `Spacebar`."
- **Action**:
  1. Press **`Space`** (or click **Call Next**) for **General Medicine (`A`)** two or three times until `A-050` is called.
  2. **Watch all 3 windows update simultaneously via Socket.io** (`queue:update` and `token:called` rooms):
     - **Window A (TV Board)**: Split-flap `A-047` flips live and plays the two-tone station chime.
     - **Window B (Patient)**: `peopleAhead` counts down to `0`, card flips to **NOW SERVING**, and toast/chime fires for `user:<id>`.
  3. Briefly show **Skip**, **Recall**, and **Pause Counter** controls (and note `avgServiceMins` updates using a rolling 10-sample average).

---

### `2:05 – 2:45` · Admin Analytics & CRUD Ledger (40s)
- **Show**: Sign in as `admin@queueless.in` (`Demo@123`) → `/admin`.
- **Say**:
  > "Citywide health administrators see live throughput across all 5 Bengaluru hospitals."
- **Action**:
  1. Show **Overview** tab: count-up KPI tiles + 3 Recharts visualizations (*Tokens Issued vs. Served per Hour*, *Average Queue Wait by Hospital*, *Department Load*).
  2. Click **Hospitals** / **Departments** / **Users** tabs to show Hospitals CRUD, Departments CRUD (with unique prefix per hospital), and hospital-scoped Staff provisioning.

---

### `2:45 – 3:00` · Architecture & Closing Summary (15s)
- **Say**:
  > "QueueLess is built with React 18, Express, MongoDB (atomic `$inc` counters and partial unique indexes), and Socket.io scoped rooms, backed by full Scrum tracking and automated contract verification. Thank you!"
