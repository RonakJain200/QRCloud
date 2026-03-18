# Implementation Plan - Cloud QR Gate Pass System

Building a QR-based entry system divided into 4 main parts, starting with the Backend.

## Proposed Changes

### Part 1: Backend (Node.js/Express)
- [NEW] `backend/server.js`: Main entry point.
- [NEW] `backend/firebase-config.js`: Firebase Admin SDK initialization.
- [NEW] `backend/services/jwt_service.js`: JWT signing and verification.
- [NEW] `backend/routes/guest.js`: Endpoints for guest submissions.
- [NEW] `backend/routes/admin.js`: Endpoints for request approval and QR generation.
- [NEW] `backend/routes/verify.js`: Verification endpoint for the gate scanner.

### Part 2: Frontend (Next.js)
- [NEW] `frontend/components/GuestForm.js`: Component for guest requests.
- [NEW] `frontend/pages/admin.js`: Admin dashboard.
- [NEW] `frontend/pages/super-admin.js`: Super Admin management.

### Part 3: Camera Scanner (Python)
- [NEW] `scanner/camera_scanner.py`: QR code scanning and verification.

### Part 4: Integration
- [NEW] `README.md`: Setup and deployment instructions.

## Verification Plan

### Automated Tests
- `npm test` for JWT validation and QR payload structure.

### Manual Verification
1. Mock a guest request via Postman/Curl.
2. Verify Admin approval triggers QR data generation in Firestore.
3. Test scanned token against the `/verify` endpoint.
