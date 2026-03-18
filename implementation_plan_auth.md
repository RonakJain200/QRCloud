# Admin Authentication & Super Admin Management Plan

This plan outlines the steps to add secure login/signup for admins and a management layer for Super Admins.

## User Review Required
> [!IMPORTANT]
> - New admins will be created with `status: "pending"` by default.
> - Only a `super_admin` will be able to log into the Super Admin Dashboard and approve these accounts.
> - We will use Firebase Auth for secure login and Firestore for storing additional user roles/status.

## Proposed Changes

### 1. Backend: Authentication & Management
#### [MODIFY] [admin.js](file:///c:/Users/My%20PC/Desktop/QRCloud/backend/routes/admin.js)
- Add `/auth/signup` and `/auth/login` endpoints.
- Update `/manage-admins` to allow Super Admin to toggle `approved` status.
- Add middleware to check for `super_admin` role for specific routes.

#### [MODIFY] [server.js](file:///c:/Users/My%20PC/Desktop/QRCloud/backend/server.js)
- Integrate the updated admin routes and potentially a new auth route.

### 2. Frontend: Auth Pages & Super Admin UI
#### [NEW] [login/page.js](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/src/app/login/page.js)
- Beautiful dark-themed login form for admins.

#### [NEW] [signup/page.js](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/src/app/signup/page.js)
- Signup form for new admins.

#### [MODIFY] [super-admin/page.js](file:///c:/Users/My%20PC/Desktop/QRCloud/frontend/src/app/super-admin/page.js)
- Enhance the interface to list pending admin signups.
- Add "Approve" and "Edit Role" buttons for Super Admin.

## Verification Plan
### Automated Tests
- Script to simulate admin signup and verify `pending` status in Firestore.
- Script to elevate a user to `super_admin` for testing.

### Manual Verification
- Sign up as a new admin and verify access is restricted until Super Admin approval.
- Log in as Super Admin and approve the new admin account.
