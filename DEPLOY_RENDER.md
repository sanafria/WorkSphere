# WorkSphere - 24/7 Cloud Deployment Guide (Render + Neon)

This guide explains how to deploy WorkSphere to **Render.com** (free tier) connected to your **Neon PostgreSQL Cloud Database** so that the website and API are accessible **24/7 from any device (phone, laptop, tablet) without your PC being turned on**.

---

## Why this works
- **Render** runs your Express backend server 24/7 on the cloud and serves the frontend dashboard at a public HTTPS URL (e.g., `https://worksphere.onrender.com`).
- **Neon** holds your cloud PostgreSQL database (all 270 users, 11 faculty members, 258 students, courses, and timetables).
- **Auto-Bootstrap**: When your app starts up on Render for the first time, `server/db/auto_bootstrap.js` automatically populates the schema and production data dump if the database is fresh.

---

## Step-by-Step Deployment (Takes ~2 Minutes)

### Step 1: Push your latest changes to GitHub
In your project terminal:
```bash
git add .
git commit -m "feat: configure 24/7 Render cloud deployment and offline data fallback"
git push origin main
```

---

### Step 2: Create a Free Web Service on Render
1. Open [Render.com](https://render.com) and sign in (or create a free account with GitHub).
2. Click the blue **"New +"** button in the top right and select **"Web Service"**.
3. Choose **"Build and deploy from a Git repository"** and select your `WorkSphere` repository.
4. Render will detect the repository. Configure the following fields:
   - **Name**: `worksphere` *(or any name you like)*
   - **Region**: `Oregon (US West)` or `Singapore`
   - **Branch**: `main`
   - **Root Directory**: *(leave blank)*
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`

---

### Step 3: Add Environment Variables on Render
Scroll down to the **Environment Variables** section and add:

| Key | Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `PORT` | `10000` |
| `DATABASE_URL` | `postgresql://neondb_owner:npg_wvqdKp5JB7UT@ep-delicate-base-bedrespv-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | `worksphere_jwt_secret_dev_key_2026_sdmcet` |
| `JWT_EXPIRES_IN` | `1d` |

*(Note: Render also supports the included `render.yaml` Blueprint which pre-fills these automatically).*

---

### Step 4: Click "Deploy Web Service"
1. Click **Create Web Service**.
2. Render will build the project and launch your server.
3. In ~60 seconds, your service will say **"Live"** and provide you with a public URL:
   `https://worksphere-xxxx.onrender.com`

---

## Accessing the App Anywhere
- **Web Browser**: Open your Render URL (`https://worksphere-xxxx.onrender.com`) on any phone or PC. All dashboards (HOD, Faculty, Student, Admin) are fully functional with live login.
- **Android App (APK)**: Open the APK on your phone, open Settings or run `localStorage.setItem('worksphere_api_url', 'https://worksphere-xxxx.onrender.com/api')` to point directly to your cloud backend.

---

## Standalone Zero-Server Mode (Already Active)
Even if you haven't deployed to Render yet, or if Render's free server is sleeping:
- WorkSphere now includes **Offline Resilient Mode** with the **complete authentic dataset** embedded ([actualDataset.js](file:///client/js/actualDataset.js)).
- You can open `client/login.html` locally or over Live Server with **0 servers running**, and all **11 faculty members**, **258 students**, timetables, and workloads will render seamlessly without blank screens!
