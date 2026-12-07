# QueueLess — Free-Tier Deployment Guide (Atlas + Render + Vercel)

This guide deploys **QueueLess** completely on free tiers:
- **Database:** MongoDB Atlas **M0 Sandbox** (Free, 512 MB)
- **Backend + Socket.io:** Render **Free Web Service** (`render.yaml`)
- **Frontend (Vite + React):** Vercel **Hobby** (`client/vercel.json`)
- **Keep-Awake Ping:** UptimeRobot / cron-job.org (Free)

---

## Live Links & Demo Accounts

> Replace the placeholder URLs below once you complete the Render & Vercel dashboard steps.

- **Live Frontend (Vercel):** `https://<your-queueless-app>.vercel.app`
- **Live Backend API (Render):** `https://<your-queueless-api>.onrender.com/api/health`

| Role | Email | Password | Dashboard |
| :--- | :--- | :--- | :--- |
| **Patient** | `patient@queueless.in` | `Demo@123` | `/patient` |
| **Staff (Victoria)** | `staff@queueless.in` | `Demo@123` | `/staff` |
| **Admin** | `admin@queueless.in` | `Demo@123` | `/admin` |

---

## Step 1: MongoDB Atlas (Free M0 Cluster)

1. Sign in at [cloud.mongodb.com](https://cloud.mongodb.com) and create a **Free M0** cluster (e.g., AWS `ap-south-1` Mumbai for lowest latency to Bengaluru).
2. Under **Database Access**, create a database user (e.g., `queueless_admin`) with **Read and write to any database** and a strong password.
3. Under **Network Access**, click **Add IP Address** -> **Allow Access from Anywhere** (`0.0.0.0/0`) so Render's dynamic IPs can connect.
4. Click **Connect -> Drivers** and copy your connection string:
   ```text
   mongodb+srv://queueless_admin:<PASSWORD>@cluster0.xxxxx.mongodb.net/queueless?retryWrites=true&w=majority
   ```
5. Seed Atlas once from your local machine:
   ```bash
   cd server
   # Set MONGO_URI in server/.env temporarily to your Atlas URI
   npm run seed
   ```

---

## Step 2: Backend on Render (Free Web Service)

`render.yaml` at the repository root pre-configures the service.

1. Sign in at [dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Web Service** (or **Blueprint** using `render.yaml`).
2. Connect your GitHub repository (`queueless`) and select the `main` branch.
3. Verify the settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `PORT` = `5000`
   - `MONGO_URI` = `<your MongoDB Atlas URI>`
   - `JWT_SECRET` = `<long random secret>`
   - `CLIENT_URL` = `https://<your-queueless-app>.vercel.app` *(update after Step 3 if needed; supports comma-separated origins)*
5. Deploy and verify `https://<your-queueless-api>.onrender.com/api/health` returns `{ "status": "ok" }`.

---

## Step 3: Frontend on Vercel (Free Hobby)

`client/vercel.json` is already configured with SPA rewrites (`/(.*) -> /index.html`).

1. Sign in at [vercel.com](https://vercel.com) -> **Add New Project** -> import `queueless`.
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variables**:
   - `VITE_USE_MOCK` = `false`
   - `VITE_API_URL` = `https://<your-queueless-api>.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://<your-queueless-api>.onrender.com`
4. Deploy, copy your `https://<your-queueless-app>.vercel.app` URL, and set `CLIENT_URL` on Render to match it (then redeploy Render if changed).

---

## Step 4: Keep Render Free Instance Awake for Demo

Render's free tier sleeps after 15 minutes of idle traffic. To avoid a ~30–50s cold start during your viva/demo:
1. Create a free monitor on [uptimerobot.com](https://uptimerobot.com) or [cron-job.org](https://cron-job.org).
2. Set HTTP(S) target URL to `https://<your-queueless-api>.onrender.com/api/health`.
3. Set interval to **every 10 minutes** (or 14 minutes).

---

## Step 5: Live Smoke-Test Checklist

1. Open `https://<your-queueless-app>.vercel.app/login` on **Device A** and sign in as `patient@queueless.in` (`Demo@123`).
2. Open `https://<your-queueless-app>.vercel.app/login` on **Device B** (or Incognito) and sign in as `staff@queueless.in` (`Demo@123`).
3. On Device B, click **Call Next** -> verify Device A updates immediately via WebSockets (`wss://`).
4. Sign in as `admin@queueless.in` (`Demo@123`) -> verify all 3 Recharts analytics charts and Hospitals/Departments CRUD load.
5. Open `/board/hosp_victoria` -> verify the public TV departure board loads with zero login.
