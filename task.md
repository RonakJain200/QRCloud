# Task: Cloud QR Gate Pass System

## Part 1: Backend Infrastructure & API [x]
- [x] Initialize Node.js/Express backend
- [x] Implement Firebase integration
- [x] Implement JWT service for secure QR generation
- [x] Create API endpoints for Guest Requests (POST /requests)
- [x] Create API endpoints for Admin actions (GET /requests, POST /approve, POST /reject)
- [x] Create Verification API for Gate Scanner (POST /verify)

## Part 2: Frontend Panels [x]
- [x] Setup Next.js frontend
- [x] Build Guest Request Page
- [x] Build Admin Dashboard (Approval/Rejection)
- [x] Build Super Admin Panel (Admin management & logs)

## Part 3: Camera Scanner [x]
- [x] Setup Python environment (OpenCV, pyzbar)
- [x] Implement QR decoding logic
- [x] Connect scanner to Backend Verification API

## Part 4: Final Integration & Deployment
- [ ] End-to-end testing (Guest -> Admin -> QR -> Scanner)
- [ ] Security audit (token expiry, single-use check)
- [ ] Documentation & Setup Guide
