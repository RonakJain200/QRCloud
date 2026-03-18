# Cloud QR Gate Pass System - Setup Guide

This system manages guest entry using QR codes, a central backend, and a camera scanner.

## 🛠️ Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [Python](https://www.python.org/) (v3.8+)
- [Firebase account](https://console.firebase.google.com/)

## 🚀 Setup Steps

### 1. Backend (Node.js)
1. Navigate to the folder: `cd backend`
2. Install dependencies: `npm install`
3. Place your `serviceAccountKey.json` (from Firebase Console) into the `backend/` folder.
4. Run the database initializer: `node init-db.js`
5. Start the server: `node server.js`
   - Access the API at: `http://localhost:5000`

### 2. Frontend (Next.js)
1. Navigate to the folder: `cd frontend`
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Access the pages:
   - **Guest Page**: `http://localhost:3000/`
   - **Admin Dashboard**: `http://localhost:3000/admin`
   - **Super Admin**: `http://localhost:3000/super-admin`

### 3. Camera Scanner (Python)
1. Navigate to the folder: `cd scanner`
2. Install dependencies: `pip install -r requirements.txt`
3. Run the scanner: `python camera_scanner.py`
   - *Requires a webcam.*

## 📐 System Workflow
1. **Guest** submits request via the Guest Page.
2. **Admin** sees the request and clicks "Approve".
3. **Guest** receives a QR code (valid for 30 mins).
4. **Gate Scanner** scans the QR code.
5. **Backend** verifies signature, single-use, and expiration.
6. **Access Granted** is displayed on the scanner and logged in Firebase.
