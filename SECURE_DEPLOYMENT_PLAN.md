# Industry-Standard Secure Deployment Plan for QRCloud

This document outlines the complete implementation plan to deploy QRCloud with enterprise-grade security, ensuring all secrets are protected, vulnerabilities are minimized, and the infrastructure is hardened.

## User Review Required

> [!IMPORTANT]
> This plan involves moving all hardcoded configurations to environment variables and implementing mandatory API authentication for the scanner. You will need to set up secrets in your hosting platforms (Vercel, Render/Railway, Firebase).

> [!WARNING]
> Implementing Rate Limiting and API Authentication for the scanner may temporarily block access if not configured correctly on the scanning device.

## Open Questions

- Do you have a specific domain name for this project, or will you be using the default `.vercel.app` and `.onrender.com` URLs?
- Would you like to implement **Firebase App Check** to further protect your backend from unauthorized clients?

## Proposed Changes

### 1. Secret Management & "Hiding" Keys
To address the requirement of hiding keys and URLs:
- **Frontend**: API keys for Firebase are public by design but **must be restricted** to your specific domain in the Google Cloud Console.
- **Backend**: All sensitive keys (Firebase Admin, JWT Secret) will be stored in platform-specific secret managers (Render/Vercel Secrets).
- **Scanner**: The scanner will use a `.env` file (excluded from Git) or system environment variables. For "hiding" the URL in the scanner, we will move it to an environment variable and recommend compiling the Python script into a binary (using PyInstaller) for production.

---

### 2. Backend Security Hardening

#### [MODIFY] [backend/server.js](file:///c:/Users/My%20PC/Desktop/QRCloud/backend/server.js)
- Implement `helmet` for secure HTTP headers.
- Implement `express-rate-limit` to prevent DDoS and brute-force attacks on verification.
- Configure strict CORS to only allow requests from the Frontend URL.

#### [MODIFY] [backend/routes/verify.js](file:///c:/Users/My%20PC/Desktop/QRCloud/backend/routes/verify.js)
- Add a custom API Key check for the scanner. Only devices with a valid `X-SCANNER-API-KEY` can call the `/verify` endpoint.

---

### 3. Frontend Protection

#### [MODIFY] [frontend/.env.local](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/.env.local) (and Vercel Dashboard)
- Ensure no "Private" keys are prefixed with `NEXT_PUBLIC_`.
- Use a single `NEXT_PUBLIC_API_URL` for the backend.

---

### 4. Scanner Security

#### [MODIFY] [scanner/camera_scanner.py](file:///c:/Users/My%20PC/Desktop/QRCloud/scanner/camera_scanner.py)
- Move `API_URL` and add `SCANNER_API_KEY` to environment variables using `python-dotenv`.
- Implement robust error handling to avoid leaking system info in logs.

---

### 5. Infrastructure & CI/CD

#### [NEW] [.github/workflows/deploy.yml](file:///c:/Users/My%20PC/Desktop/QRCloud/.github/workflows/deploy.yml)
- Implement a GitHub Action for automated security scanning (Snyk/Dependabot).
- (Optional) Automated deployment to Staging before Production.

## Verification Plan

### Automated Tests
- **Security Scan**: Run `npm audit` and `snyk test` on both frontend and backend.
- **API Access Test**: Attempt to call `/api/gate/verify` without an API key (should return 401).
- **Rate Limit Test**: Scripted 100 requests/sec to see if rate limiting kicks in.

### Manual Verification
1. **Domain Restriction**: Verify Firebase works on the production domain but fails on `localhost` (once restricted).
2. **Scanner Connectivity**: Verify the scanner works in production using the environment-injected API URL and Key.
3. **CORS Test**: Try to fetch the backend from a different domain (e.g., via a browser console on google.com) and verify it is blocked.
