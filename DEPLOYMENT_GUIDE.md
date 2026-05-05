# 🚀 QRCloud — Full Deployment Guide

## 📐 Project Architecture Overview

QRCloud is a **3-component system**. Each part has a distinct nature and deploys differently:

```
┌──────────────────────────────────────────────────────────────────────┐
│                         CLOUD (Internet)                             │
│                                                                      │
│  ┌──────────────────┐        ┌──────────────────────┐               │
│  │   FRONTEND       │◄──────►│   BACKEND API        │               │
│  │   Next.js 16     │        │   Node.js / Express  │               │
│  │   React 19       │        │   JWT Auth           │               │
│  │   Tailwind CSS   │        │   Firebase Admin SDK │               │
│  │   ► Vercel       │        │   ► Render / Railway │               │
│  └──────────────────┘        └──────────┬───────────┘               │
│           │                             │                            │
│           └──────────────┬──────────────┘                           │
│                          ▼                                           │
│                ┌─────────────────────┐                              │
│                │   Firebase Firestore │                              │
│                │   (Google Cloud)    │                              │
│                │   - guests          │                              │
│                │   - admins          │                              │
│                │   - qr_tokens       │                              │
│                │   - gate_logs       │                              │
│                └─────────────────────┘                              │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                  ON-PREMISE (Security Guard's Device)                │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  SCANNER — camera_scanner.py                                   │  │
│  │  Python + OpenCV + PyZbar + Physical Webcam                    │  │
│  │  Sends HTTP POST → /api/gate/verify → Cloud Backend            │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 🧩 Component Breakdown

| Component | Technology | Deploy Where | Nature |
|-----------|------------|--------------|--------|
| **Frontend** | Next.js 16, React 19, Tailwind | Vercel | Cloud ✅ |
| **Backend API** | Node.js, Express, JWT | Render / Railway | Cloud ✅ |
| **Database** | Firebase Firestore | Google (managed) | Cloud ✅ Always managed |
| **Scanner** | Python, OpenCV, PyZbar | Local PC / Raspberry Pi | On-Premise ⚠️ |

> **IMPORTANT:** The **Scanner** is a hardware-dependent desktop application. It needs a physical webcam and a display. It **cannot run in the cloud** — it runs on the guard's machine and calls your cloud backend over HTTP.

---

## 🎯 Recommended Free Deployment Stack

```
Frontend  →  Vercel       Free forever, perfect for Next.js
Backend   →  Render       Free tier, Node.js, auto-deploy from GitHub
Database  →  Firebase     Free Spark Plan (50k reads/day)
Scanner   →  Local PC     Free — it's just a Python script
```

---

## 📦 STEP 1: Deploy Frontend → Vercel

Vercel is built by the Next.js team. It's the easiest and best choice.

### 1.1 — Verify the build works locally
```bash
cd frontend
npm run build
# Must complete with no errors before deploying
```

### 1.2 — Push your code to GitHub
```bash
# From the QRCloud root folder
git add .
git commit -m "Prepare for deployment"
git push origin main
```

### 1.3 — Import to Vercel
1. Go to https://vercel.com → Sign up / log in with GitHub
2. Click **"Add New Project"**
3. Import your `QRCloud` GitHub repo
4. ⚠️ **Set Root Directory to:** `frontend`
5. Vercel auto-detects Next.js — no manual framework config needed
6. Add Environment Variables (see 1.4 below)
7. Click **Deploy** ✅

### 1.4 — Set Environment Variables on Vercel
_(Project Settings → Environment Variables)_

```
NEXT_PUBLIC_API_URL               = https://your-backend.onrender.com
NEXT_PUBLIC_FIREBASE_API_KEY      = your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN  = your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID   = your-project-id
```

> **NOTE:** Variables starting with `NEXT_PUBLIC_` are safe to expose to the browser. Never put secrets (like `JWT_SECRET`) with this prefix.

**Vercel Free Tier Includes:**
- ✅ 100 GB bandwidth/month
- ✅ Unlimited GitHub auto-deployments
- ✅ Automatic HTTPS / SSL certificate
- ✅ Custom domain support
- ✅ Global edge network (fast worldwide)

---

## 📦 STEP 2: Deploy Backend → Render

### 2.1 — Add a `start` script to `backend/package.json`

Currently your `package.json` has no start script. Add one:
```json
"scripts": {
  "start": "node server.js",
  "dev":   "node server.js"
}
```

### 2.2 — Restrict CORS to your Vercel domain

In `backend/server.js`, replace `app.use(cors())` with:
```js
app.use(cors({
  origin: [
    'https://your-app-name.vercel.app',
    'http://localhost:3000'   // keep for local dev
  ],
  credentials: true
}));
```

### 2.3 — Secure your Firebase credentials ⚠️

> **CAUTION:** `serviceAccountKey.json` must **never** be committed to GitHub.

Instead, parse it from an environment variable. Update `backend/firebase-config.js`:
```js
const admin = require('firebase-admin');

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

module.exports = admin;
```

Then copy the **entire JSON contents** of your `serviceAccountKey.json` and paste it as the value of `FIREBASE_SERVICE_ACCOUNT_JSON` in Render's environment variables dashboard.

### 2.4 — Deploy on Render
1. Go to https://render.com → Sign up with GitHub
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory:** `backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
5. Add Environment Variables:
   ```
   JWT_SECRET                    = [generate 64 random chars]
   SUPER_ADMIN_EMAIL             = admin@yourdomain.com
   FIREBASE_SERVICE_ACCOUNT_JSON = { "type": "service_account", ... }
   ```
6. Click **Create Web Service** ✅

**Render Free Tier Includes:**
- ✅ 750 hours/month (enough for 1 always-on service)
- ✅ Auto-deploy on every GitHub push
- ✅ Custom domains + HTTPS
- ⚠️ Spins down after 15 min of inactivity (~30 sec cold start on next request)

> **TIP:** Use https://uptimerobot.com (free) to ping `https://your-backend.onrender.com/health` every 5 minutes. This keeps the backend always awake.

### Alternative: Railway.app
- $5 free credit/month — services **never spin down**
- Better for production feel
- Go to https://railway.app → New Project → Deploy from GitHub

---

## 📦 STEP 3: Firebase Firestore → Already Cloud-Native

Firestore is fully managed by Google. Tighten your **Security Rules** before going live:

```javascript
// Firebase Console → Firestore Database → Rules tab
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Guests: open access (visitors submit without login)
    match /guests/{guestId} {
      allow read, write: if true;
    }

    // Admins: only authenticated users
    match /admins/{adminId} {
      allow read, write: if request.auth != null;
    }

    // QR Tokens: backend-only via Admin SDK (bypasses rules)
    match /qr_tokens/{tokenId} {
      allow read, write: if false;
    }

    // Gate Logs: authenticated read only, no client writes
    match /gate_logs/{logId} {
      allow read: if request.auth != null;
      allow write: if false;
    }
  }
}
```

**Firebase Free Spark Plan Includes:**
- ✅ 1 GiB storage
- ✅ 50,000 document reads/day
- ✅ 20,000 writes/day
- ✅ 10 GB/month network egress
- ✅ Real-time listeners (powers the live guest status page)

---

## 📦 STEP 4: Scanner → Local PC or Raspberry Pi

The Python scanner runs **locally** on the security guard's device.

### Setup on Windows PC:

```bash
# 1. Install Python 3.9+ from https://python.org

# 2. Install dependencies
pip install opencv-python requests

# pyzbar on Windows needs the zbar shared library:
pip install pyzbar[scripts]
```

**Update `camera_scanner.py` line 7** — point it to your deployed backend:
```python
# Before (local dev):
API_URL = "http://localhost:5000/api/gate/verify"

# After (production):
API_URL = "https://your-backend.onrender.com/api/gate/verify"
```

```bash
# 3. Run the scanner
python camera_scanner.py
# Window opens with live camera feed
# GREEN overlay = ACCESS GRANTED ✅
# RED overlay   = ACCESS DENIED  ❌
```

### Setup on Raspberry Pi (Dedicated Gate Device):
```bash
sudo apt-get install python3-opencv libzbar0
pip3 install requests pyzbar
python3 camera_scanner.py
# Connect Pi to a monitor at the gate + USB webcam
```

---

## 🌐 Connecting Everything Together

Once all components are deployed, set these values:

| Location | Variable | Value |
|----------|----------|-------|
| `scanner/.env` | `API_URL` | `https://YOUR_BACKEND.onrender.com/api/gate/verify` |
| `scanner/.env` | `SCANNER_API_KEY` | Same strong key as backend |
| Vercel Dashboard | `NEXT_PUBLIC_API_URL` | `https://YOUR_BACKEND.onrender.com` |
| Render Dashboard | `JWT_SECRET` | Strong 64-character random string |
| Render Dashboard | `SCANNER_API_KEY` | Strong random key (matches scanner) |
| Render Dashboard | `FRONTEND_URL` | `https://your-app.vercel.app` |
| Render Dashboard | `FIREBASE_SERVICE_ACCOUNT_JSON` | Full JSON from `serviceAccountKey.json` |

---

## 🐳 Docker Option (Already Configured!)

Both `frontend/Dockerfile` and `backend/Dockerfile` already exist in your project. You can deploy to any Docker-compatible platform without changes.

### Docker-Compatible Platforms:

| Platform | Free Tier | Best For |
|----------|-----------|----------|
| **Google Cloud Run** | 2M requests/month free | Auto-scaling, pay-per-use |
| **Fly.io** | 3 shared VMs free | Always-on containers |
| **Railway** | $5 credit/month | Easiest Docker experience |
| **DigitalOcean App Platform** | ~$5/month | Simple, reliable |

### Example: Deploy Backend to Google Cloud Run
```bash
cd backend
gcloud builds submit --tag gcr.io/YOUR_GCP_PROJECT/qrcloud-api
gcloud run deploy qrcloud-api \
  --image gcr.io/YOUR_GCP_PROJECT/qrcloud-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "JWT_SECRET=your_secret,SUPER_ADMIN_EMAIL=admin@domain.com"
```

---

## 🔒 Security Checklist Before Going Live

- [ ] Generate a new strong `JWT_SECRET` (64+ random chars)
- [ ] Generate a strong `SCANNER_API_KEY` for backend and scanner devices
- [ ] `serviceAccountKey.json` is in `.gitignore` — verify it never gets committed ✅
- [ ] `.env` files are in `.gitignore` — verify they never get committed ✅
- [ ] Update Firestore Security Rules (see Step 3)
- [ ] Restrict CORS to your Vercel URL only (not wildcard `*`)
- [ ] Remove any test/seed admin users from Firestore before launch
- [ ] Enable Firebase App Check to protect your APIs from abuse
- [ ] JWT token expiry set to 30–60 minutes

---

## 🧪 Post-Deployment Test Checklist

Test in this order after everything is deployed:

**1. Backend Health Check**
```
GET https://your-backend.onrender.com/health
Expected: { "status": "ok", "time": "2026-..." }
```

**2. Frontend Loads**
- Open `https://your-app.vercel.app`
- Guest registration form should appear

**3. Full Guest → Admin Flow**
- Submit a guest request as a visitor
- Log in as Admin → the request should appear
- Approve the request → QR code should generate

**4. Scanner Integration**
- Run `python camera_scanner.py` on the guard's PC
- Show the approved QR code to the webcam
- Green `APPROVED: [Guest Name]` overlay should appear

---

## 📊 Final Summary

| Component | Platform | Cost | URL Pattern |
|-----------|----------|------|-------------|
| Frontend (Next.js) | **Vercel** | ✅ Free | `https://qrcloud.vercel.app` |
| Backend API (Node.js) | **Render** | ✅ Free | `https://qrcloud-api.onrender.com` |
| Database (Firestore) | **Firebase Spark** | ✅ Free | Managed by Google |
| Scanner (Python) | **Local PC / Raspberry Pi** | ✅ Free | Runs on-device |
