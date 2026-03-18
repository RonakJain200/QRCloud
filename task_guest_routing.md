# Task: Guest Request Routing to Specific Admin

## Phase 1: Backend Updates
- [x] Add `/api/guests/host-admins` endpoint to fetch available hosts (admins).
- [x] Update `POST /api/guests/request` to accept and validate a `hostId` (the selected admin's ID).
- [x] Update the Guest Request creation logic to save `hostId` and `hostName` in the Firestore document.
- [x] Update `GET /api/admin/all-requests` to show ALL requests to Super Admins, but ONLY requests matching their `hostId` to regular Admins.
- [x] Ensure request approval/rejection endpoints log which Admin approved the request.

## Phase 2: Frontend Guest Flow Updates
- [x] On the Landing Page Request Form (`src/app/page.js`), fetch the list of approved admins from the new backend endpoint.
- [x] Add a Dropdown/Select field to the form for "Select Host / Admin".
- [x] Update form submission logic to include the selected `hostId`.

## Phase 3: Frontend Admin/Super Admin Dashboard Updates
- [x] Admin Dashboard (`/admin`): Verify the table only displays requests directed to the logged-in admin.
- [x] Super Admin Dashboard (`/super-admin`): Update the Guest Requests table to display a new column "Requested Host" (showing who the guest selected) and "Approved By" (showing which admin actually approved/rejected it).
