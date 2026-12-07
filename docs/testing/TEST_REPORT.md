# QueueLess · Test Report

**Execution Date:** 7 December 2026  
**Branch:** `test/full-suite`  
**Environment:** Windows 11, Node.js `v24.21.0`, `mongodb-memory-server` (MongoDB `7.0.14`), Vite `v6.4.6`, Chromium `159.0.8154.6`

---

## 1. Executive Summary

| Suite | Tool | Suites / Files | Passed | Failed | Pass Rate | Duration |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Backend API & Integration** | Jest + Supertest + `mongodb-memory-server` | 8 files | 32 | 0 | **100%** | 16.80s |
| **Frontend Component & Unit** | Vitest + React Testing Library + `jsdom` | 7 files | 14 | 0 | **100%** | 3.70s |
| **End-to-End (Full Stack)** | Playwright (Chromium) | 1 spec | 2 | 0 | **100%** | 13.70s |
| **Frontend Production Build** | Vite (`npm run build`) | — | 1 | 0 | **100%** | 3.65s |
| **TOTAL** | — | **16 files** | **49** | **0** | **100%** | **37.85s** |

---

## 2. Backend Code Coverage (`server/`)

Measured via `npm --prefix server run test:coverage`:

| Metric | Coverage |
| :--- | :---: |
| **Statements** | **88.61%** |
| **Branches** | **60.60%** |
| **Functions** | **92.66%** |
| **Lines** | **90.32%** |

Key module highlights:
- `src/routes/*`: **100%** statements / lines
- `src/models/*`: **96.87%** statements / **100%** lines
- `src/controllers/authController.js`: **96.42%** statements
- `src/controllers/adminController.js`: **94.73%** statements
- `src/controllers/publicController.js`: **93.75%** statements
- `src/controllers/hospitalController.js`: **82.03%** statements / **90.26%** lines
- `src/sockets/index.js`: **70.96%** statements / **71.42%** lines
- `src/utils/queueHelpers.js`: **93.97%** statements / **97.22%** lines

---

## 3. Test Case Matrix

### 3.1 Backend API & Integration Tests (`server/tests/`)

| ID | Module | Role | Test Case & Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| BE-01 | Auth | Public | `POST /api/auth/register` with valid patient details | `201 Created`, JWT returned, `role: 'patient'`, `passwordHash` omitted | `201 Created`, JWT & sanitized user returned | PASS |
| BE-02 | Auth | Public | `POST /api/auth/register` with duplicate email | `409 Conflict` with `{ message }` | `409 Conflict` | PASS |
| BE-03 | Auth | Public | `POST /api/auth/register` with invalid email/short password | `400 Bad Request` with validation `{ message }` | `400 Bad Request` | PASS |
| BE-04 | Auth | Staff | `POST /api/auth/login` with `staff@queueless.in` | `200 OK`, JWT & `user.hospital._id = 'hosp_victoria'` | `200 OK` | PASS |
| BE-05 | Auth | Public | `POST /api/auth/login` with wrong password | `401 Unauthorized` | `401 Unauthorized` | PASS |
| BE-06 | Auth | Patient | `GET /api/auth/me` with & without Bearer token | `401` unauthenticated, `200` with user | `401` / `200` | PASS |
| BE-07 | RBAC | Patient | Patient calls `/api/queue/*`, `/api/admin/*`, `POST /api/hospitals` | `403 Forbidden` on all staff/admin routes | `403 Forbidden` | PASS |
| BE-08 | RBAC | Staff | Staff calls `/api/admin/users`, `POST /api/hospitals` | `403 Forbidden` | `403 Forbidden` | PASS |
| BE-09 | RBAC | Staff | Victoria staff accesses Victoria queue vs Bowring queue | `200 OK` on Victoria, `403 Forbidden` on Bowring | `200` / `403` | PASS |
| BE-10 | RBAC | Staff | Staff attempts `POST /api/tokens` | `403 Forbidden` | `403 Forbidden` | PASS |
| BE-11 | RBAC | Admin | Admin accesses `/api/admin/users` and Bowring queue | `200 OK` on both | `200 OK` | PASS |
| BE-12 | Tokens | Patient | 5 concurrent `POST /api/tokens` requests via `Promise.all` | 5 unique sequential numbers `1..5` (`A-001`..`A-005`) | 5 unique numbers `1..5` | PASS |
| BE-13 | Tokens | Patient | Duplicate active token in same dept vs second dept | `409 Conflict` same dept, `201 Created` other dept | `409` / `201` | PASS |
| BE-14 | Tokens | Patient | ETA math (`peopleAhead * avgServiceMins`) for 3 patients | `0m`, `6m`, `12m` (`avgServiceMins = 6`) | `0m`, `6m`, `12m` | PASS |
| BE-15 | Tokens | Patient | `POST /api/tokens` on `closed` department | `400 Bad Request` | `400 Bad Request` | PASS |
| BE-16 | Tokens | Patient | `GET /api/tokens/me` & `PATCH /api/tokens/:id/cancel` ownership | `403` for other user, `200` (`cancelled`) for owner | `403` / `200` | PASS |
| BE-17 | Queue | Staff | `next` -> `skip` -> `recall` -> `pause` (`400` on next) -> `open` -> `next` | State transitions, `servedToday` & `skippedToday` updated | All transitions verified | PASS |
| BE-18 | Admin | Admin | Hospital & Department CRUD (`POST`, `PUT`, `DELETE`) | `201`, `200`, `200` | `201`, `200`, `200` | PASS |
| BE-19 | Admin | Admin | Staff creation, self-delete block (`400`), user deletion (`200`) | `201`, `400`, `200` | `201`, `400`, `200` | PASS |
| BE-20 | Admin/Public | Admin/Public | `GET /api/admin/stats` & `GET /api/public/board/:hospitalId` | Chart series & public board returned | `200 OK` | PASS |
| BE-21 | Validation | Admin | `POST` department with empty name & 8-char prefix | `400 Bad Request` with `{ message }` | `400 Bad Request` | PASS |

### 3.2 Frontend Component Tests (`client/src/tests/`)

| ID | Component | Test Case | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| FE-01 | `ProtectedRoute` | Unauthenticated user visits protected route | Redirects to `/login` | Redirected to `/login` | PASS |
| FE-02 | `ProtectedRoute` | Patient visits staff route | Redirects to `/patient` | Redirected to `/patient` | PASS |
| FE-03 | `ProtectedRoute` | Staff visits admin route | Redirects to `/staff` | Redirected to `/staff` | PASS |
| FE-04 | `ProtectedRoute` | Admin visits admin route | Renders children | Rendered | PASS |
| FE-05 | `LoginPage` | Submit with empty email | Shows `"Enter your registered email address."` | Error shown, `login` not called | PASS |
| FE-06 | `LoginPage` | Submit with email but empty password | Shows `"Enter your counter password."` | Error shown, `login` not called | PASS |
| FE-07 | `LoginPage` | Quick demo accounts render | Shows Patient, Staff, Admin demo emails | All 3 rendered | PASS |
| FE-08 | `FlapNumber` | Render `value="A-047"` | Accessible label `Token A-047` & characters present | Rendered | PASS |
| FE-09 | `FlapNumber` | Render numeric `value={42}` | Accessible label `Token 42` | Rendered | PASS |
| FE-10 | `PerforatedTicket` | Render ticket with `etaMinutes=18`, `peopleAhead=3` | Displays `18m (3 ahead)` and `~18 mins` | Rendered | PASS |

### 3.3 End-to-End Tests (`tests/e2e/queueless.spec.js`)

| ID | Flow | Roles | Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| E2E-01 | Live Queue Sync | Patient + Staff | Patient registers -> books Victoria General Medicine token -> Staff logs in on 2nd browser -> clicks **Call Next** | Patient screen updates live via Socket.io; screenshots saved (`01`–`03`) | Passed in 11.5s | PASS |
| E2E-02 | Admin & TV Board | Admin + Public | Admin logs in -> creates `Cardiology OPD` (`K`) -> visits `/board/hosp_victoria` | Department appears on zero-login TV board; screenshots saved (`04`–`05`) | Passed in 2.2s | PASS |

---

## 4. Bug & Issue Log

| ID | Area | Description | Severity | Resolution |
| :--- | :--- | :--- | :---: | :--- |
| BUG-01 | Test Infra (`mongodb-memory-server`) | Default MongoDB `8.2.6` Windows download failed MD5 verification (`Md5CheckFailedError`). | Medium | Pinned `binary: { version: '7.0.14' }` in `server/tests/setup.js` and `tests/e2e/start-e2e-server.js`. |
| BUG-02 | E2E Selector (`PatientDashboard`) | Initial E2E spec looked for `"Book New Token"` instead of `"Print OPD Token"` (`t('bookToken')`). | Low | Updated selector in `tests/e2e/queueless.spec.js` to `/print opd token/i`. |

---

## 5. Build & Performance Notes

- **Vite Production Bundle (`client/dist`):**
  - Built in **4.22s** (`936 modules transformed`).
  - Code-split into vendor chunks (`vendor-react` 54.18 kB gzip, `vendor-motion` 38.91 kB gzip, `vendor-gsap` 34.33 kB gzip, `vendor-charts` 111.43 kB gzip) and lazy-loaded route chunks (`PatientDashboard` 5.38 kB gzip, `StaffConsole` 3.65 kB gzip, `AdminDashboard` 4.56 kB gzip, `BoardPage` 2.90 kB gzip).
- **Lighthouse Audit Note:** Automated Lighthouse CLI was not executed in this headless CI/sandbox environment; manual Lighthouse audit should be run against the live Vercel URL after deployment.
