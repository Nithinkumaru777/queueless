# User Personas & Journey Maps — QueueLess

> **Project**: QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch  
> **Document Owner**: Pre-Development Lead (`@PRAJWAL-GS77`)  
> **Target Deadline**: 8 December 2026  

---

## 1. Persona 1: Daily-Wage Patient from Shivajinagar

### Profile
- **Name**: Ramesh Gowda (42)
- **Role**: Patient (`role: "patient"`)
- **Location**: Shivajinagar, Bengaluru (20–25 min bus/walk commute to Bowring & Lady Curzon Hospital)
- **Occupation**: Daily-wage carpenter / construction helper (₹650/day; half-day absence = lost wages)
- **Language & Tech**: Prefers **Kannada (`ಕನ್ನಡ`)**; uses a budget Android smartphone (4G) for WhatsApp and UPI payments.

### Goals
- Book an OPD token for General Medicine (`A-*`) from home at 8:00 AM without standing in line for 2 hours.
- Know the **exact live "Now Serving" token** and **estimated wait time (`etaMinutes`)** so he can finish morning chores or half-shift work before leaving.
- Receive a clear visual/haptic alert when it is time to leave home so he neither misses his turn nor wastes hours in a crowded corridor.

### Pain Points
- Arriving at 8:00 AM at Bowring Hospital only to wait until 11:30 AM costs him an entire day's wage.
- Paper token slips give zero visibility into whether the doctor is on time or paused.
- English-only hospital portals and complex 14-digit ABHA registration steps are confusing on a small phone screen.

### User Journey Map — Ramesh Books & Tracks His OPD Token
| Stage | User Action | Touchpoint / Route | Emotion | System Opportunity |
| :--- | :--- | :--- | :--- | :--- |
| **1. Discovery & Language** | Opens QueueLess on phone, switches toggle to `ಕನ್ನಡ`, filters hospitals by `Shivajinagar`. | `/` → `/hospitals` | Relieved | Instant EN/ಕನ್ನಡ toggle + live `waitingCount` per department. |
| **2. Token Booking** | Logs in (`POST /api/auth/login`), selects Bowring → General Medicine (`A`), taps **Get Token** (`POST /api/tokens`). | `/login` → `/patient` | Hopeful | Perforated digital slip (`A-054`) with `peopleAhead: 7` and `etaMinutes: 42`. |
| **3. Waiting from Home** | Sets commute slider to **25 mins**; watches circular `LiveWaitRing` count down in real time via Socket.io (`queue:update`). | `/patient` | Calm, Productive | Works/rests at home instead of standing in a crowded hallway. |
| **4. Leave-Home Alert** | Marigold **"Leave Home Now"** banner triggers when `etaMinutes` matches 25-min commute; phone vibrates at `≤ 3` ahead. | `/patient` (`token:called` / `queue:update`) | Alert, Confident | Arrives at Block A Counter 01 right as `A-053` finishes. |
| **5. Consultation** | Sees `A-054` flash on the waiting-hall TV board with two-tone station chime; enters room. | `/board/hosp_bowring` | Satisfied | Total time spent inside hospital < 20 mins; saves half-day wages. |

---

## 2. Persona 2: OPD Staff Nurse at Victoria Hospital

### Profile
- **Name**: Kavitha Murthy (36)
- **Role**: Hospital Staff (`role: "staff"`, assigned to `hosp_victoria`)
- **Location**: Victoria Hospital, KR Market (General Medicine — Block A, Counter 01)
- **Workload**: Manages 80–120 OPD patients per morning shift alongside vitals checking and doctor coordination.
- **Language & Tech**: Comfortable with desktop Chrome on a counter PC; minimal time for multi-step mouse menus.

### Goals
- Advance the queue in **one keystroke** (`Space` → Call Next) without taking eyes off patients.
- Handle real-world OPD exceptions smoothly: **Skip** absent patients, **Recall** latecomers who return 5 minutes later, and **Pause** the counter during doctor rounds or tea breaks.
- Keep the waiting-hall TV board synchronized automatically without shouting token numbers over corridor noise.

### Pain Points
- Shouting `"Token 47!"` across a noisy corridor causes voice strain and arguments over skipped turns.
- Complex legacy HMIS forms require 5–6 clicks per patient, slowing down the entire morning queue.
- Patients constantly interrupt the counter to ask `"How many more before my number?"`.

### User Journey Map — Kavitha Manages Morning OPD Rush
| Stage | User Action | Touchpoint / Route | Emotion | System Opportunity |
| :--- | :--- | :--- | :--- | :--- |
| **1. Shift Start** | Signs in (`staff@queueless.in`), automatically scoped to Victoria Hospital; opens General Medicine counter. | `/login` → `/staff` | Focused | `assertStaffHospitalScope` ensures she only sees Victoria Hospital counters. |
| **2. Calling Next** | Presses `Space` (`POST /api/queue/:deptId/next`) as each consultation ends. | `/staff` (`Space` shortcut) | Efficient | Marks `A-047` `done`, updates rolling 10-sample `avgServiceMins`, promotes `A-048`, chimes TV board. |
| **3. Handling No-Show** | `A-048` doesn't respond after 2 calls; clicks **Skip** (`POST /api/queue/:deptId/skip`). | `/staff` | In Control | Moves `A-048` to `skippedQueue` and immediately calls `A-049`. |
| **4. Recalling Latecomer** | `A-048` arrives from the lab; clicks **Recall** (`POST /api/queue/:deptId/recall`). | `/staff` | Fair, Calm | Safely returns `A-049` to `waiting` and re-emits `token:called` for `A-048`. |
| **5. Break / Rounds** | Toggles counter to **Paused** (`PATCH /api/queue/:deptId/status`) during emergency ward round, then **Open**. | `/staff` → `/board/hosp_victoria` | Supported | Live status badge updates on both TV board and patient phones immediately. |

---

## 3. Persona 3: Hospital & System Administrator

### Profile
- **Name**: Dr. Anand Kulkarni (48)
- **Role**: System Administrator (`role: "admin"`)
- **Location**: Bengaluru District Health & BMCRI Administration Office
- **Responsibilities**: Oversees OPD capacity, department prefixes, and staff accounts across Victoria, Bowring, K.C. General, Vani Vilas, and Jayanagar General.
- **Language & Tech**: Uses laptop dashboard for daily operational reviews and resource allocation.

### Goals
- Monitor **citywide OPD load** at a glance (total tokens issued vs. served today, average wait by hospital, bottleneck departments).
- Onboard new hospitals or specialty departments (e.g., Ophthalmology prefix `G`) without developer intervention.
- Provision and revoke hospital-scoped `staff` accounts cleanly when nurses rotate shifts or transfers occur.

### Pain Points
- Paper registers provide zero real-time visibility into which hospital or department is overloaded until complaints escalate.
- No standardized way to compare average wait times between Victoria and Bowring hospitals hour-by-hour.
- Sharing a single generic staff login across hospitals creates accountability and data-integrity risks.

### User Journey Map — Dr. Anand Monitors & Provisions the Network
| Stage | User Action | Touchpoint / Route | Emotion | System Opportunity |
| :--- | :--- | :--- | :--- | :--- |
| **1. Morning Overview** | Logs in (`admin@queueless.in`) and reviews count-up KPIs and 3 Recharts graphs (`GET /api/admin/stats`). | `/admin` | Informed | Identifies Victoria General Medicine has `avgWaitMins: 25` vs. Jayanagar `12`. |
| **2. Department Setup** | Adds a new Ophthalmology counter (`prefix: G`) at Victoria Hospital (`POST /api/hospitals/:id/departments`). | `/admin` | Empowered | Unique `(hospital, prefix)` validation prevents duplicate counter codes (`409`). |
| **3. Staff Provisioning** | Creates a new nurse login (`POST /api/admin/staff`) bound to `hosp_victoria`. | `/admin` | Secure | Staff account is immediately scoped to Victoria Hospital only. |
| **4. User Audit** | Reviews active users (`GET /api/admin/users`) and removes an inactive test account (`DELETE /api/admin/users/:id`). | `/admin` | Confident | Built-in safeguard prevents accidental admin self-deletion (`400`). |
