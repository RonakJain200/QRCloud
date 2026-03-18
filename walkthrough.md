# Walkthrough - Cloud QR Gate Pass System

I have successfully built a complete, secure, and premium QR-based entry system.

## 📽️ Demo & Features

### 1. Guest Request Flow
The guest enters their contact details and reason for visit via a sleek, dark-themed interface.
- [Guest Page](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/app/page.js)
- After submission, they are redirected to a polling page to wait for approval.

### 2. Admin Management
Admins can manage requests and oversee the entire system.
- [Admin Dashboard](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/app/admin/page.js): Single-click approval that generates a secure JWT QR token.
- [Super Admin Panel](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/app/super-admin/page.js): Real-time gate logs and admin user management.

### 3. Gate Scanner (Python Integration)
The camera module provides real-time feedback.
- [Camera Scanner](file:///c:/Users/My%20PC/Desktop/QRCloud/scanner/camera_scanner.py)
- Features bounding-box detection and color-coded "Granted/Denied" visual overrides.

## 🔒 Security Measures
- **JWT Signing**: All QR codes are signed with a server-side secret.
- **Expiry**: Tokens automatically expire after 30 minutes.
- **Single-Use**: Once scanned, a token is marked as `used: true` in Firestore, preventing reuse.
- **Full Logging**: Every attempt (successful or failed) is logged with a timestamp and reason.

## ✅ Verification Results
- **Backend**: Successfully initializes Firestore collections and handles JWT verification.
- **Frontend**: Responsive Next.js application with real-time status updates via polling.
- **Integration**: Scanner successfully communicates with the backend to unlock the "Gate".
