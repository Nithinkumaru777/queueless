# Contributing to QueueLess (CIA-3 Team Guide)

Welcome to the **QueueLess** repository! Follow these rules strictly so our commit history, pull requests, and sprint reviews stay clean and conflict-free before our **8 Dec 2026** deadline.

---

## 1. Core Golden Rules

- **Small commits**: Make focused, single-purpose commits after each sub-task instead of one massive dump.
- **Push daily**: Push your working branch to `origin` every day so the team and Scrum Master can track progress.
- **PR into `dev`**: Never push directly to `main` or `dev`. Open all Pull Requests against **`dev`**. We merge `dev` → `main` together only after integration checks pass before deployment.
- **Never commit `.env`**: Secrets, MongoDB URIs, and JWT keys belong only in local `.env` files (already listed in `.gitignore`). Update `.env.example` with placeholder keys whenever you introduce a new environment variable.

---

## 2. Branch Flow & Naming Convention

Always branch off the latest **`dev`** branch:

```bash
git checkout dev
git pull origin dev
git checkout -b <branch-name>
```

Use the prefix matching your role/task:

| Role / Area | Branch Prefix | Examples |
| :--- | :--- | :--- |
| **Frontend (`/client`)** | `feature/frontend-*` | `feature/frontend-tv-chime`, `feature/frontend-kannada-labels` |
| **Backend (`/server`)** | `feature/backend-*` | `feature/backend-auth-jwt`, `feature/backend-queue-sockets` |
| **Scrum & Sprint Docs** | `docs/scrum-*` | `docs/scrum-sprint1-backlog`, `docs/scrum-burndown` |
| **Pre-Dev / Architecture** | `docs/predev-*` | `docs/predev-erd-diagrams`, `docs/predev-system-design` |
| **QA & Testing (`/tests`)** | `test/*` | `test/api-tokens`, `test/e2e-staff-console` |
| **CI/CD & Deployment** | `deploy/*` | `deploy/render-server`, `deploy/vercel-client` |

---

## 3. Conventional Commit Format

Format every commit message as:

```text
<type>(<scope>): <concise imperative summary>
```

### Allowed Types
- `feat`: New feature or endpoint (`feat(server): implement POST /api/tokens with ETA calculation`)
- `fix`: Bug fix (`fix(client): prevent duplicate socket listener on hospital board`)
- `docs`: Documentation, Scrum artifacts, or pre-dev specs (`docs(scrum): add sprint-2 retrospective notes`)
- `test`: Unit, integration, or E2E tests (`test(queue): verify one active token per department rule`)
- `refactor`: Internal code cleanup without behavior change (`refactor(server): extract rolling avgServiceMins helper`)
- `style`: Formatting/CSS updates (`style(client): adjust mobile spacing on perforated ticket`)
- `chore`: Config, scripts, or CI/deployment setup (`chore(deploy): add production build config`)

---

## 4. API Contract Alignment

[`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md) is our team's single source of truth:
1. **Backend**: Match every URL path, HTTP status code, JSON key, ETA rule (`etaMinutes = peopleAhead * avgServiceMins`), and Socket.io room/event (`queue:update`, `token:called`).
2. **Demo Seed**: Ensure `patient@queueless.in`, `staff@queueless.in` (Victoria Hospital), and `admin@queueless.in` work with `Demo@123`.
3. If an endpoint contract needs to change, open an issue labeled `frontend` + `backend` and update `docs/API_CONTRACT.md` in the same PR.

---

## 5. Opening a Pull Request

1. Rebase or merge latest `origin/dev` into your branch and resolve any conflicts locally:
   ```bash
   git fetch origin
   git merge origin/dev
   ```
2. Verify builds/tests pass (`npm run build` inside `client/`, server/test checks in `/server` and `/tests`).
3. Push your branch (`git push -u origin <branch-name>`) and open a PR targeting **`dev`** (not `main`).
4. Fill out every section of the PR template, attach screenshots/terminal output, add your role + sprint labels, and request review from at least one teammate.
