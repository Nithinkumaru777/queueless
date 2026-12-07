# QueueLess — Test Plan

**Project:** QueueLess (Digital OPD Token Dispatch for Bengaluru Government Hospitals)  
**Deadline:** 8 December 2026  
**Branch:** `test/full-suite`  
**Scope:** Full-stack verification of `/server` (Express + MongoDB + Socket.io), `/client` (React 18 + Vite), and end-to-end real-time workflows against [`docs/API_CONTRACT.md`](../API_CONTRACT.md).

---

## 1. Objectives

1. Verify every REST endpoint, HTTP status code, JSON response shape, and error payload (`{ message }`) in `docs/API_CONTRACT.md`.
2. Verify Role-Based Access Control (`patient`, `staff`, `admin`) and hospital-scoping rules (staff restricted to their assigned hospital).
3. Verify atomic token issuing (`findOneAndUpdate` `$inc` on `lastIssuedToken`) under concurrent requests, one active token per patient per department, and ETA math (`etaMinutes = peopleAhead * avgServiceMins`).
4. Verify frontend route guards, form validation, split-flap counter rendering, and ticket ETA display.
5. Verify real-time Socket.io updates across concurrent Patient and Staff browser contexts, Admin department creation, and the zero-login Public TV Board.
6. Automate backend and frontend tests in GitHub Actions (`.github/workflows/ci.yml`) on every PR to `dev` and `main`.

---

## 2. Testing Strategy & Levels

| Level | Scope | Tools | Environment |
| :--- | :--- | :--- | :--- |
| **Unit & Integration (Backend)** | Auth, RBAC, hospital scoping, atomic token issuing, ETA math, queue state machine (`next`/`skip`/`recall`/`pause`), admin CRUD, validation errors | Jest, Supertest, `mongodb-memory-server` | Isolated in-memory MongoDB (`NODE_ENV=test`) |
| **Component & Unit (Frontend)** | `ProtectedRoute`, `LoginPage` validation, `FlapNumber`, `PerforatedTicket` + ETA display | Vitest, React Testing Library, `@testing-library/jest-dom`, `jsdom` | Headless JSDOM |
| **End-to-End (E2E)** | Multi-browser Patient registration + token booking -> Staff Call Next -> live Socket.io update; Admin department CRUD; Public TV Board | Playwright (Chromium) | Full-stack (`start-e2e-server.js` + Vite dev server, `VITE_USE_MOCK=false`) |
| **Continuous Integration** | Automated execution of Jest + Vitest + Vite production build on every push/PR | GitHub Actions (`ubuntu-latest`, Node 20) | `.github/workflows/ci.yml` |

---

## 3. Entry & Exit Criteria

- **Entry Criteria:** `/server` and `/client` dependencies installed; `docs/API_CONTRACT.md` finalized; demo seed accounts (`patient@queueless.in`, `staff@queueless.in`, `admin@queueless.in`) available.
- **Exit Criteria:**
  - 100% of backend Jest + Supertest suites passing.
  - 100% of frontend Vitest + RTL component tests passing.
  - 100% of Playwright E2E flows passing with screenshots captured.
  - Vite production build (`npm run build`) succeeding with zero errors.
  - `docs/testing/TEST_REPORT.md` populated with actual run metrics and coverage numbers.
