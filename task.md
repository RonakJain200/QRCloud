# Task Checklist: Secure Deployment Implementation

- [x] **Backend Hardening**
    - [x] Install `helmet` and `express-rate-limit`
    - [x] Add `start` and `dev` scripts to `package.json`
    - [x] Configure `helmet`, `rate-limit`, and restricted `CORS` in `server.js`
    - [x] Implement `X-SCANNER-API-KEY` verification in `routes/verify.js`
- [x] **Scanner Security**
    - [x] Install `python-dotenv` for scanner (Load logic added to script)
    - [x] Update `camera_scanner.py` to use environment variables for URL and API Key
    - [x] Create a `.env.example` for the scanner
- [x] **Infrastructure & Automation**
    - [x] Create GitHub Action for security scanning
- [x] **Documentation Update**
    - [x] Update `DEPLOYMENT_GUIDE.md` with new security steps
