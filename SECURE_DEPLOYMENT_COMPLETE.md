# 🛡️ QRCloud: Complete Secure Deployment Guide

This document provides the definitive, industry-standard steps to deploy the QRCloud system securely. Follow these steps to ensure your API keys are hidden, your URLs are protected, and your gate verification is tamper-proof.

---

## 🔑 Phase 1: Key Generation

You need two strong, unique keys for production.

### 1.1 Generate the Scanner API Key
This key allows the physical camera scanner to talk to your backend.
Run this command in your terminal:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
*   **Purpose**: Used in `SCANNER_API_KEY`.
*   **Storage**: Copy this to your Backend Environment Variables AND the Scanner's `.env` file.

### 1.2 Generate the JWT Secret
This key is used to sign the QR codes so they cannot be forged.
Run the same command again to get a **different** key.
*   **Purpose**: Used in `JWT_SECRET`.
*   **Storage**: Only stored in the Backend Environment Variables.

---

## ☁️ Phase 2: Cloud Infrastructure Setup

### 2.1 Firebase Security Hardening
1.  **API Key Restrictions**:
    *   Go to [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials).
    *   Select the key used by your frontend.
    *   Under **Website restrictions**, add your production URL: `https://your-app.vercel.app/*`.
2.  **App Check**:
    *   Enable **Firebase App Check** in the Firebase Console to block unauthorized traffic.
3.  **Firestore Rules**:
    *   Deploy the rules from `DEPLOYMENT_GUIDE.md` to ensure data is only accessible by authorized users.

### 2.2 Backend Deployment (Render/Railway)
1.  **Connect Repo**: Import the `backend` directory.
2.  **Add Environment Variables**:
    | Key | Value |
    |-----|-------|
    | `SCANNER_API_KEY` | [The key from Step 1.1] |
    | `JWT_SECRET` | [The key from Step 1.2] |
    | `FRONTEND_URL` | `https://your-app.vercel.app` |
    | `FIREBASE_SERVICE_ACCOUNT_JSON` | [Paste the full content of serviceAccountKey.json] |
3.  **Deploy**: Verify the `/health` endpoint is reachable.

### 2.3 Frontend Deployment (Vercel)
1.  **Connect Repo**: Import the `frontend` directory.
2.  **Add Environment Variables**:
    *   `NEXT_PUBLIC_API_URL`: `https://your-backend.onrender.com`
    *   (Standard Firebase Web Config variables)

---

## 🛡️ Phase 3: Scanner Deployment (On-Premise)

This part runs on the computer at the security gate.

1.  **Preparation**: Copy the `scanner/` folder to the target machine.
2.  **Environment Config**:
    *   Rename `.env.example` to `.env`.
    *   Update values:
        ```env
        API_URL=https://your-backend.onrender.com/api/gate/verify
        SCANNER_API_KEY=your_generated_key_from_step_1_1
        ```
3.  **Installation**:
    ```bash
    pip install opencv-python requests python-dotenv pyzbar
    ```
4.  **Production Hardening (Optional but Recommended)**:
    Compile the script to an `.exe` so the source code and keys are hidden from users:
    ```bash
    pip install pyinstaller
    pyinstaller --onefile --noconsole camera_scanner.py
    ```

---

## 🔄 Phase 4: Operational Workflow & UI

### How it Works
1.  **Visitor**: Registers on the website → Awaits approval.
2.  **Admin**: Approves → Backend signs a JWT → Frontend displays QR.
3.  **Scanner**: Scans QR → Sends JWT + `X-SCANNER-API-KEY` to Backend.
4.  **Backend**: Validates Key → Validates Signature → Checks Database → Returns Result.

### Visual Indicators (Scanner UI)
*   ✅ **ACCESS GRANTED**: A bright green overlay appears on the camera feed.
*   ❌ **ACCESS DENIED**: A bright red overlay appears with a specific reason (e.g., "Expired" or "Already Used").

---

## 🚨 Final Security Checklist
- [ ] No `.env` or `serviceAccountKey.json` files are in GitHub.
- [ ] Firebase API Key is restricted to your Vercel domain.
- [ ] `SCANNER_API_KEY` on the Backend matches the Scanner's `.env`.
- [ ] CORS is restricted to your frontend domain only.
- [ ] Automated security scan (GitHub Action) passed.
