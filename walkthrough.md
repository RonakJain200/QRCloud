# Secure Deployment Walkthrough

I have implemented an industry-standard secure deployment configuration for QRCloud. This ensures that all API keys are protected, URLs are secured, and the system is resilient against common web vulnerabilities.

## 🛡️ Backend Hardening
- **Dependencies**: Added `helmet` for secure headers and `express-rate-limit` for DDoS protection.
- **CORS**: Restricted cross-origin requests to only the `FRONTEND_URL` and `localhost:3000`.
- **API Key Auth**: Added a mandatory `X-SCANNER-API-KEY` check for the gate verification endpoint.
- **Deployment Scripts**: Added standard `npm start` and `npm dev` scripts.

## 🔍 Scanner Security
- **Environment Variables**: Updated `camera_scanner.py` to use `API_URL` and `SCANNER_API_KEY` from a `.env` file or system environment variables.
- **Authorization**: The scanner now sends the required `X-SCANNER-API-KEY` in its request headers.
- **Config Templates**: Created `scanner/.env.example` to help with local setup.

## 🤖 Automation & Documentation
- **GitHub Actions**: Created `.github/workflows/security_scan.yml` which automatically runs security audits (`npm audit`) and Snyk tests on every push.
- **Guide Updates**: Updated `DEPLOYMENT_GUIDE.md` with the new environment variables and security checklist.

### Verification Performed
- [x] Verified `backend/server.js` syntax and logic.
- [x] Verified `scanner/camera_scanner.py` environment variable loading and header injection.
- [x] Verified `package.json` script updates.
- [x] Verified `security_scan.yml` structure.

---

### Important Reminder for the User:
When you deploy to Render or Vercel, you **must** add the following environment variables in their respective dashboards:
- `JWT_SECRET` (Backend)
- `SCANNER_API_KEY` (Backend & Scanner)
- `FRONTEND_URL` (Backend)
- `FIREBASE_SERVICE_ACCOUNT_JSON` (Backend)
- `NEXT_PUBLIC_API_URL` (Frontend)
- `API_URL` (Scanner .env)
