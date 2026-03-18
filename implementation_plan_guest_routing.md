# Implementation Plan: Guest Request Routing to Specific Admin

## Goal
Update the Guest Request flow so that visitors must select a specific Admin (Host) when requesting a gate pass. The request will then only be visible to that specific Admin (and to all Super Admins). We will also track and display exactly which Admin approved or rejected the request.

## User Review Required
> [!IMPORTANT]
> - Do you want ONLY `approved` and `active` Admins to appear in the "Select Host" dropdown for guests? (Assuming yes)
> - Should Super Admins still be able to approve requests on behalf of an Admin if the Admin is unavailable? (Assuming yes, and we will track that the Super Admin was the approver).

## Proposed Flow

1. **Guest side**: When the Guest loads the Request Form, the frontend will fetch a list of all active/approved users (Admins) from a new public endpoint. The Guest selects their host from a dropdown and submits their request. The `hostId` is saved with the request.
2. **Admin Side**: When a regular Admin logs in, they will only see Guest Requests where `hostId` equals their own Admin ID.
3. **Super Admin Side**: A Super Admin can see ALL Guest Requests. The dashboard table will be updated to show exactly who the guest selected as their host, and a new trackable field showing who finalized (approved/rejected) the request.

## Proposed Changes

### Backend (Express API)

#### [NEW] `c:/Users/My PC/Desktop/QRCloud/backend/routes/guest.js`
- Create a new `GET /host-admins` endpoint that returns a list of approved admins (id, name, department) so the frontend dropdown can populate.
- Modify `POST /request` to accept and validate `hostId` and `hostName`. Save this directly into the new `guests` Firestore document.

#### [MODIFY] `c:/Users/My PC/Desktop/QRCloud/backend/routes/admin.js`
- Modify `GET /all-requests`:
  - If the user is a `super_admin`, return all requests as usual.
  - If the user is an `admin`, add a `.where('hostId', '==', req.user.id)` clause to only return requests directed to them.
- Modify `POST /approve-request/:id` and `POST /reject-request/:id`:
  - Update the firestore documents to append an `approvedBy` field containing the ID and Name of the `req.user` executing the action.

---

### Frontend (Next.js Application)

#### [MODIFY] `c:/Users/My PC/Desktop/QRCloud/frontend/src/app/page.js` (Landing Page)
- Add a `useEffect` to fetch the available host admins from `/api/guests/host-admins` on mount.
- Add a dropdown (`<select>`) field for "Who are you visiting?" directly in the central landing page form.
- Include the selected `hostId` and `hostName` in the payload sent to the backend `POST /request`.

#### [MODIFY] `c:/Users/My PC/Desktop/QRCloud/frontend/src/app/admin/page.js` (Admin Dashboard)
- No structural changes needed, as the backend will automatically filter the list based on their token.

#### [MODIFY] `c:/Users/My PC/Desktop/QRCloud/frontend/src/app/super-admin/page.js` (Super Admin Panel)
- Update the Guest Requests table columns to include:
  - "Host/Visiting": Shows the `hostName` the guest selected.
  - "Handled By": Shows the `approvedBy` field indicating which admin actually processed the approval/rejection.

## Verification Plan
### Automated Tests
- Test edge cases where an Admin tries to fetch or approve a request that wasn't assigned to them.
### Manual Verification
- Walk through the Guest Request page to ensure the admin dropdown correctly populates.
- Verify regular Admin dashboards only show their assigned requests.
- Verify the Super Admin dashboard shows all data including host and approver names.
