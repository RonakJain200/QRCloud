# ☁️ QRCloud — Cloud-Based QR Gatepass Approval & Logging System

> **A secure, contactless, cloud-native digital gatepass platform built on Next.js, Node.js, Firebase & Python (Raspberry Pi)**
>
> GitHub: [https://github.com/RonakJain200/QRCloud](https://github.com/RonakJain200/QRCloud)

---

## 📋 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement & Objectives](#2-problem-statement--objectives)
3. [System Architecture](#3-system-architecture)
4. [Complete Workflow](#4-complete-workflow)
5. [User Roles & Permissions](#5-user-roles--permissions)
6. [Tech Stack](#6-tech-stack)
7. [Module Breakdown](#7-module-breakdown)
   - [Frontend (Next.js)](#71-frontend-nextjs)
   - [Backend (Node.js / Express)](#72-backend-nodejs--express)
   - [Gate Scanner (Python / Raspberry Pi)](#73-gate-scanner-python--raspberry-pi)
   - [Database (Firebase Firestore)](#74-database-firebase-firestore)
8. [API Reference](#8-api-reference)
9. [Security Design](#9-security-design)
10. [Hardware Setup](#10-hardware-setup)
11. [QR Token Lifecycle](#11-qr-token-lifecycle)
12. [Delivery Mode & Overstay Detection](#12-delivery-mode--overstay-detection)
13. [Firebase Collections Schema](#13-firebase-collections-schema)
14. [Deployment](#14-deployment)
15. [Future Roadmap](#15-future-roadmap)
16. [Team & Acknowledgements](#16-team--acknowledgements)

---

## 1. Project Overview

The **Cloud-Based QR Gatepass Approval and Logging System (QRCloud)** is an end-to-end digital access-management solution that replaces paper registers and manual security checks with a secure, real-time, contactless workflow.

The system digitises the **entire gatepass lifecycle**:

```
Guest submits request → Admin approves → JWT QR Code generated →
Guest scans at gate → Backend validates → Access Granted/Denied → Cloud log written
```

It is composed of **three integrated modules**:

| Module | Technology | Purpose |
|--------|-----------|---------|
| **Web Frontend** | Next.js 14 + Tailwind CSS | Guest portal, Admin dashboard, Super Admin panel |
| **Backend API** | Node.js + Express.js | REST API, JWT generation, approval logic, verification |
| **Gate Scanner** | Python + OpenCV + Pyzbar on Raspberry Pi | Real-time QR decode and validation at the physical gate |

All three modules share a single **Firebase Firestore** database, giving every actor an immediately consistent view of the system state.

---

## 2. Problem Statement & Objectives

### The Problem

Traditional paper-based gatepass systems suffer from:

- ❌ Manual record-keeping — slow, error-prone, illegible
- ❌ No real-time monitoring — unauthorised access goes undetected
- ❌ Forgery risk — paper passes and static QR codes are trivially copied
- ❌ Administrative bottlenecks — physical sign-off chains cause delays
- ❌ No audit trail — historical reporting is impossible
- ❌ Post-COVID hygiene concerns — shared pens and paper registers

### Objectives

- ✅ Design a cloud-hosted gatepass platform for secure, scalable access control
- ✅ Implement **JWT-secured, 30-minute time-bound** QR codes
- ✅ Enforce **single-use** verification — code is invalidated immediately after first scan
- ✅ Maintain **real-time cloud logs** (timestamp, scanner ID, result, reason)
- ✅ Support **role-based access control** (Guest → Admin → Super Admin)
- ✅ Enable fully **paperless, contactless** operations
- ✅ Deploy on **open-source, low-cost hardware** accessible to educational institutions

---

## 3. System Architecture

The system follows a **three-tier architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION TIER                       │
│        Next.js 14 Web App (Guest + Admin + Super Admin)     │
└────────────────────────┬────────────────────────────────────┘
                         │  HTTPS / REST API
┌────────────────────────▼────────────────────────────────────┐
│                       LOGIC TIER                            │
│      Node.js + Express.js Backend API (PORT 5000)           │
│  ┌──────────┐  ┌────────────┐  ┌────────────────────────┐  │
│  │ /guests  │  │  /admin    │  │  /gate/verify          │  │
│  │ Routes   │  │  Routes    │  │  Routes                │  │
│  └──────────┘  └────────────┘  └────────────────────────┘  │
│         JWT Service  │  bcrypt  │  Helmet  │  Rate Limiter  │
└────────────────────────┬────────────────────────────────────┘
                         │  Firebase Admin SDK
┌────────────────────────▼────────────────────────────────────┐
│                       DATA TIER                             │
│             Firebase Firestore (Cloud NoSQL)                │
│   admins │ guests │ qr_tokens │ gate_logs                  │
└─────────────────────────────────────────────────────────────┘
                         ▲
                         │  HTTPS + X-SCANNER-API-KEY
┌────────────────────────┴────────────────────────────────────┐
│                    HARDWARE LAYER                           │
│   Raspberry Pi 500 → Python Scanner → OpenCV + Pyzbar       │
│   USB Camera → QR Decode → POST /api/gate/verify            │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Complete Workflow

### Step-by-Step End-to-End Flow

```
STEP 1 ── GUEST SUBMITS REQUEST
│
│  Guest opens the web portal (/)
│  Fills form: Name, Phone, Reason, Visitor Type (Guest/Delivery)
│  Selects HOST from dynamic dropdown (fetched from /api/guests/host-admins)
│  Submits → POST /api/guests/requests
│  → Record created in Firestore `guests` collection (status: "pending")
│  → Redirected to /status/:id  (live polling page)
│
▼
STEP 2 ── ADMIN REVIEWS REQUEST
│
│  Host Admin logs into /login (JWT auth, bcrypt password check)
│  Admin dashboard (/admin) auto-refreshes every 10 seconds
│  Sees only requests where hostId == their admin ID
│  For Delivery type: sets a Time Limit (minutes) before approval
│  Clicks Approve or Reject
│
▼
STEP 3 ── QR CODE GENERATION (on Approve)
│
│  POST /api/admin/approve  { request_id, time_limit }
│  Backend generates JWT with payload:
│    { guest_name, phone_number, request_id, iat, exp: now + 30min }
│  Two Firestore writes (batched):
│    1. guests/{id}  →  status: "approved", approvedBy, approvedByName
│    2. qr_tokens/{new} → { request_id, jwt_token, issued_at, expires_at,
│                            scanned_in: false, scanned_out: false,
│                            type, time_limit, guest_name }
│
▼
STEP 4 ── GUEST RECEIVES QR CODE
│
│  Status page (/status/:id) polls GET /api/guests/requests/:id
│  Once status == "approved", fetches qr_tokens data
│  QR Code is rendered using `qrcode.react` — encodes the raw JWT string
│  Guest presents the QR code on their phone at the gate
│
▼
STEP 5 ── GATE SCANNER (Physical Entry)
│
│  Raspberry Pi runs camera_scanner.py continuously
│  OpenCV captures live camera feed
│  Pyzbar decodes QR every 5th frame (CPU optimisation)
│  On detecting a QR → reads JWT string
│  Sends POST to /api/gate/verify with:
│    Headers: { X-SCANNER-API-KEY: <secret> }
│    Body:    { token: "<jwt>" }
│
▼
STEP 6 ── BACKEND VERIFICATION
│
│  1. Validates X-SCANNER-API-KEY header
│  2. Calls jwt.verify(token, JWT_SECRET) → rejects if invalid/expired
│  3. Queries Firestore: qr_tokens WHERE jwt_token == token
│  4. Checks scanned_out == false (not already checked out)
│  5. If NOT scanned_in: performs CHECK-IN
│       → Sets scanned_in: true, records scan_in_time
│       → Logs "Scan In" → gate_logs
│       → Returns { access: "GRANTED", action: "CHECK_IN" }
│  6. If scanned_in but NOT scanned_out: performs CHECK-OUT
│       → Calculates duration (now - scan_in_time)
│       → For Delivery type: checks if duration > time_limit
│       → Sets scanned_out: true, total_duration_mins
│       → Logs "Scan Out" with duration → gate_logs
│       → Returns { access: "GRANTED", action: "CHECK_OUT", duration }
│
▼
STEP 7 ── VISUAL / AUDIO FEEDBACK AT GATE
│
│  Scanner overlays result on camera feed for 2 seconds:
│    GRANTED → Green overlay + "APPROVED: <guest_name>"
│    DENIED  → Red overlay  + "DENIED: <reason>"
│  Console prints result for security guard
│
▼
STEP 8 ── CLOUD LOGGING
│
│  Every scan (granted or denied) creates a document in `gate_logs`:
│  { request_id, scan_time, result, reason, device_id: "GATE_01" }
│  Super Admin can view all logs in real-time from /super-admin panel
```

---

## 5. User Roles & Permissions

| Capability | Guest | Admin | Super Admin |
|---|:---:|:---:|:---:|
| Submit gatepass request | ✅ | — | — |
| View own request status & QR | ✅ | — | — |
| View own pending requests | — | ✅ | ✅ |
| Approve / Reject requests | — | ✅ | ✅ |
| Set delivery time limits | — | ✅ | ✅ |
| Extend delivery time (active) | — | ✅ | ✅ |
| View all requests (history) | — | — | ✅ |
| View gate scan logs | — | — | ✅ |
| Approve new Admin signups | — | — | ✅ |
| Suspend / Reinstate Admins | — | — | ✅ |
| Promote Admin to Super Admin | — | — | ✅ |
| Delete Admin accounts | — | — | ✅ |

### Authentication Flow

```
Admin Registration:
  POST /api/admin/auth/signup
  → Status: "pending" (must be approved by Super Admin)

Super Admin Approval:
  POST /api/admin/manage-admins/:id/status  { status: "approved" }

Admin Login:
  POST /api/admin/auth/login  { email, password }
  → bcrypt.compare() → if match & approved → generateToken()
  → Returns JWT (stored in browser, sent as Bearer token on all requests)
```

---

## 6. Tech Stack

### Frontend
| Technology | Version | Role |
|---|---|---|
| Next.js | 14 | React framework, App Router, SSR |
| Tailwind CSS | 3 | Utility-first styling |
| Lucide React | latest | Icon library |
| qrcode.react | latest | QR code rendering in browser |
| Axios | latest | HTTP client for API calls |

### Backend
| Technology | Version | Role |
|---|---|---|
| Node.js | 18+ | Runtime |
| Express.js | 5.x | HTTP framework |
| jsonwebtoken | 9.x | JWT generation & verification |
| bcryptjs | 3.x | Password hashing (10 salt rounds) |
| firebase-admin | 13.x | Firestore read/write, Admin SDK |
| helmet | 8.x | HTTP security headers |
| express-rate-limit | 8.x | Rate limiting (100 req / 15 min) |
| cors | 2.x | Cross-origin request control |
| dotenv | 17.x | Environment variable management |

### Gate Scanner
| Technology | Role |
|---|---|
| Python 3 | Runtime |
| OpenCV (cv2) | Camera capture, frame rendering |
| Pyzbar | QR code decoding from image frames |
| requests | HTTP POST to backend verify endpoint |
| python-dotenv | Environment variable loading |

### Database & Cloud
| Service | Role |
|---|---|
| Firebase Firestore | Primary NoSQL cloud database |
| Firebase Admin SDK | Server-side Firestore access |
| GitHub | Source control |
| Vercel / Firebase Hosting | Frontend deployment |
| Render / Railway | Backend deployment |

---

## 7. Module Breakdown

### 7.1 Frontend (Next.js)

**Directory:** `frontend/src/app/`

```
app/
├── page.js              ← Guest Request Form (public)
├── layout.js            ← Root layout, global auth context
├── globals.css          ← Global styles
├── login/
│   └── page.js          ← Admin Login page
├── signup/
│   └── page.js          ← Admin Signup page (requires SA approval)
├── status/
│   └── [id]/page.js     ← Live request status + QR display
├── admin/
│   └── page.js          ← Admin Dashboard (protected)
└── super-admin/
    └── page.js          ← Super Admin Panel (protected, role-gated)
```

**Key pages:**

- **`/` (Guest Portal):** Dynamic host dropdown, visitor type selector (Guest/Delivery), form submission, redirect to status page.
- **`/status/:id`:** Polls backend every few seconds. Shows `Pending → Approved/Rejected`. On approval renders the live QR code from `qrcode.react`.
- **`/admin`:** Auto-refreshes every 10s. Shows pending requests filtered to current admin. Supports approve/reject and delivery time-limit setting. Shows active deliveries with overstay alerts.
- **`/super-admin`:** Three-tab panel — **Logs** (real-time gate events), **History** (all requests ever), **Admins** (manage all admin accounts). Refreshes every 15s.

**Auth Context (`context/AuthContext.js`):**
- Stores JWT token and user object in state
- `login()` saves token to localStorage + state
- `logout()` clears token, redirects to `/login`

**ProtectedRoute (`components/ProtectedRoute.js`):**
- Wraps admin and super-admin pages
- Reads token from localStorage, redirects to `/login` if missing
- Accepts `requireSuperAdmin` prop for super-admin-only routes

---

### 7.2 Backend (Node.js / Express)

**Directory:** `backend/`

```
backend/
├── server.js            ← App entry: middleware, route mounting, listen
├── firebase-config.js   ← Firebase Admin SDK init
├── services/
│   └── jwt_service.js   ← generateToken(), verifyToken()
└── routes/
    ├── guest.js         ← Public guest endpoints
    ├── admin.js         ← Auth + admin management endpoints
    └── verify.js        ← Gate scanner verification endpoint
```

**server.js highlights:**
- Helmet (security headers)
- Rate limiter: 100 requests per 15 minutes per IP
- CORS: allows only `FRONTEND_URL` env + `localhost:3000`
- Routes mounted at `/api/guests`, `/api/admin`, `/api/gate`

**jwt_service.js:**
```js
generateToken(payload) → jwt.sign({ ...payload, exp: now + 30*60 }, JWT_SECRET)
verifyToken(token)     → jwt.verify(token, JWT_SECRET)  // returns null on failure
```

**Middleware:**
- `requireAuth` — validates `Authorization: Bearer <token>` header
- `requireSuperAdmin` — extends `requireAuth`, checks `role === "super_admin"`

---

### 7.3 Gate Scanner (Python / Raspberry Pi)

**Directory:** `scanner/`

```
scanner/
├── camera_scanner.py    ← Main scanner loop
├── test_detection.py    ← Offline QR detection test
├── requirements.txt     ← opencv-python, pyzbar, requests, python-dotenv
└── .env.example         ← API_URL, SCANNER_API_KEY
```

**camera_scanner.py flow:**
1. Opens USB camera with `cv2.VideoCapture(0)`
2. Reads frames in a loop; decodes QR every **5th frame** (saves CPU)
3. Implements a **3-second cooldown** per token to prevent duplicate scans
4. Validates decoded string has 2 dots (JWT sanity check)
5. POSTs to `/api/gate/verify` with `X-SCANNER-API-KEY` header
6. Overlays result on live feed for 2 seconds (green = granted, red = denied)

---

### 7.4 Database (Firebase Firestore)

Four top-level collections:

| Collection | Purpose |
|---|---|
| `admins` | Admin user accounts (name, email, hashed password, role, status) |
| `guests` | Gatepass requests (name, phone, reason, hostId, type, status) |
| `qr_tokens` | Active QR tokens (jwt_token, scanned_in, scanned_out, expiry, time_limit) |
| `gate_logs` | Immutable scan event log (result, reason, scan_time, device_id) |

---

## 8. API Reference

### Guest Routes — `POST /api/guests`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/guests/host-admins` | None | List all approved admins (for host dropdown) |
| POST | `/guests/requests` | None | Submit a new gatepass request |
| GET | `/guests/requests/:id` | None | Get request status + QR token data |

### Admin Routes — `/api/admin`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/admin/auth/signup` | None | Register new admin (status: pending) |
| POST | `/admin/auth/login` | None | Admin login → returns JWT |
| GET | `/admin/requests` | Admin JWT | Get pending requests for this admin |
| POST | `/admin/approve` | Admin JWT | Approve request → generate QR token |
| POST | `/admin/reject` | Admin JWT | Reject a pending request |
| GET | `/admin/active-deliveries` | Admin JWT | Get active (checked-in) deliveries |
| POST | `/admin/extend-time` | Admin JWT | Extend delivery time limit |
| GET | `/admin/all-requests` | Super Admin | All requests (history) |
| GET | `/admin/logs` | Super Admin | All gate scan logs |
| GET | `/admin/all-admins` | Super Admin | All admin accounts |
| POST | `/admin/manage-admins/:id/status` | Super Admin | Approve/suspend admin |
| POST | `/admin/manage-admins/:id/role` | Super Admin | Change admin role |
| DELETE | `/admin/manage-admins/:id` | Super Admin | Delete admin account |

### Gate Routes — `/api/gate`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/gate/verify` | X-SCANNER-API-KEY header | Verify QR token, perform check-in/check-out |

---

## 9. Security Design

| Layer | Mechanism |
|---|---|
| **Password storage** | bcrypt with 10 salt rounds — plaintext never stored |
| **API authentication** | JWT Bearer tokens — stateless, server-side verified |
| **QR token security** | JWT signed with `JWT_SECRET` — cryptographically tamper-proof |
| **Token expiry** | Hard 30-minute expiry encoded in JWT `exp` claim |
| **Single-use enforcement** | Firestore `scanned_out` flag — second scan returns DENIED |
| **Scanner authentication** | `X-SCANNER-API-KEY` header — only authorised hardware can verify |
| **HTTP hardening** | Helmet middleware — sets X-Frame-Options, CSP, HSTS, etc. |
| **Rate limiting** | 100 requests / 15 min per IP via `express-rate-limit` |
| **CORS policy** | Whitelist-only origins — rejects unknown frontends |
| **Admin approval gate** | New admin accounts require Super Admin approval before login |
| **Role separation** | `requireAuth` vs `requireSuperAdmin` middleware on every route |

---

## 10. Hardware Setup

| Component | Specification |
|---|---|
| **Core terminal** | Raspberry Pi 500 Desktop Kit |
| **Display** | Outdoor monitor for gate feedback |
| **LED Matrix** | 1-metre LED display (visible at distance) |
| **Camera** | USB Camera Module / Pi Camera |
| **Indicators** | Active buzzer + green/red LED |
| **Accessories** | USB power supply, SD card, Pi cables, wiring |
| **Dev workstations** | Standard laptops for development |

**Scanner Setup:**
```bash
cd scanner
pip install -r requirements.txt
cp .env.example .env
# Edit .env: set API_URL and SCANNER_API_KEY
python camera_scanner.py
```

---

## 11. QR Token Lifecycle

```
Admin clicks APPROVE
        │
        ▼
JWT generated (30 min expiry)
        │
        ▼
Firestore: qr_tokens doc created
  scanned_in:  false
  scanned_out: false
        │
        ▼
Guest scans at gate (1st scan)  ─────► CHECK-IN
  scanned_in:  TRUE                     gate_logs: "Scan In"
  scan_in_time: <timestamp>
        │
        ▼
Guest scans at gate (2nd scan)  ─────► CHECK-OUT
  scanned_out: TRUE                     gate_logs: "Scan Out (Duration: X min)"
  total_duration_mins: X

Any scan after scanned_out = true ───► DENIED: "Token already checked out"
Any scan after JWT expiry           ───► DENIED: "Token expired"
Any scan with wrong secret          ───► DENIED: "Invalid or expired token"
```

---

## 12. Delivery Mode & Overstay Detection

When a guest is registered as **type: "delivery"**:

1. **Admin sets a time limit** (in minutes) at approval time (default: 15 min)
2. The `time_limit` is stored in the `qr_tokens` document
3. On **check-out**, backend computes: `duration = now - scan_in_time`
4. If `duration > time_limit` → overstay message logged
5. **Admin dashboard** polls active deliveries every 10 seconds
6. If a delivery is **inside and past its time limit** → dashboard shows a pulsing **OVERSTAY ALERT** in red
7. Admin can extend the time limit:
   - **+10 min** (pre-emptive), **+15 min**, or **+30 min** (with optional reason)
8. Extension logs a `gate_logs` entry: `"Time limit extended by X mins. Reason: ..."`

---

## 13. Firebase Collections Schema

### `admins`
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "<bcrypt_hash>",
  "role": "admin",          // "admin" | "super_admin"
  "status": "approved",     // "pending" | "approved"
  "created_at": "<Timestamp>"
}
```

### `guests`
```json
{
  "name": "Jane Smith",
  "phone": "9876543210",
  "reason": "Meeting with faculty",
  "hostId": "<admin_doc_id>",
  "hostName": "John Doe",
  "type": "guest",           // "guest" | "delivery"
  "status": "approved",      // "pending" | "approved" | "rejected"
  "requested_at": "<ISO string>",
  "approvedBy": "<admin_id>",
  "approvedByName": "John Doe"
}
```

### `qr_tokens`
```json
{
  "request_id": "<guest_doc_id>",
  "jwt_token": "<signed_jwt>",
  "issued_at": "<Timestamp>",
  "expires_at": "<Timestamp>",
  "scanned_in": false,
  "scanned_out": false,
  "scan_in_time": "<Timestamp>",
  "scan_out_time": "<Timestamp>",
  "total_duration_mins": 12,
  "type": "delivery",
  "time_limit": 15,
  "approved_by": "<admin_id>",
  "guest_name": "Jane Smith"
}
```

### `gate_logs`
```json
{
  "request_id": "<guest_doc_id>",
  "scan_time": "<Timestamp>",
  "result": "granted",        // "granted" | "denied"
  "reason": "Scan In",
  "device_id": "GATE_01"
}
```

---

## 14. Deployment

### Backend Environment Variables (`.env`)
```env
PORT=5000
JWT_SECRET=<strong_random_secret>
SCANNER_API_KEY=<strong_random_key>
FRONTEND_URL=https://your-frontend-domain.com
FIREBASE_PROJECT_ID=<firebase_project_id>
FIREBASE_PRIVATE_KEY=<firebase_private_key>
FIREBASE_CLIENT_EMAIL=<firebase_client_email>
```

### Frontend Environment Variables
```env
NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api
```

### Docker Support
Both `frontend/` and `backend/` include a `Dockerfile` for containerised deployment.

### Quick Start (Local Development)
```bash
# Backend
cd backend
npm install
node server.js          # runs on :5000

# Frontend (new terminal)
cd frontend
npm install
npm run dev             # runs on :3000

# Gate Scanner (Raspberry Pi / Linux)
cd scanner
pip install -r requirements.txt
python camera_scanner.py
```

---

## 15. Future Roadmap

| Feature | Description |
|---|---|
| **SMS / Email QR delivery** | Send JWT QR code directly to guest's phone on approval |
| **Multi-gate support** | Track which physical gate was used (Main Gate, Building B, etc.) |
| **Time-window passes** | Passes valid only within a specific time window (e.g., 2 PM – 4 PM) |
| **IoT integration** | Trigger electronic turnstiles or boom barriers via relay on `GRANTED` |
| **Visitor pre-registration** | Admin pre-registers expected visitors with auto-approval |
| **Push notifications** | Alert admin when a guest has been waiting too long |
| **Analytics dashboard** | Traffic heatmaps, peak entry hours, rejection rates |
| **Facial recognition** | Optional secondary biometric verification at the gate |

---

## 16. Team & Acknowledgements

**Developed at:** Walchand Institute of Technology, Solapur — Department of Computer Science & Engineering  
**Academic Year:** 2025–2026

| Name | Roll No. |
|---|---|
| Ronak Jain | B-12 |
| Chavi Maru | B-13 |
| Sneha Jain | B-14 |
| Daksh Jain | B-15 |

**Project Guide:** Dr. Mrs. Rashmi Dixit  
**Head of Department:** Dr. Mrs. A.M. Pujar  
**Principal:** Dr. V.A. Athavale

Special thanks to the open-source communities behind **Node.js, Next.js, Firebase, OpenCV, and Python** whose tools made this system possible.

---

*QRCloud — Secure. Contactless. Cloud-Native.*
