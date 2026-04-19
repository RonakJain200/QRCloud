# Feature Update: Custom Delivery Limits and Overstay Tracking

## Summary of Changes

As per your latest requirements, the system has been updated to handle advanced, dynamic delivery times while strictly alerting the original approving admin.

1. **Custom Time Limits upon Approval**
   - **Frontend (`frontend/src/app/admin/page.js`)**: The Admin Dashboard now explicitly displays if an incoming request is a "Guest" or "Delivery". For deliveries, a new "Time Limit (Mins)" input appears (defaulting to 15), giving the Admin full control over how long that specific visit is allowed at approval time.
   - **Backend (`backend/routes/admin.js`)**: Modified the `/approve` endpoint to ingest this `time_limit` modifier and the `approved_by` marker to track *who* let the delivery guy in!

2. **Active Delivery Detection**
   - **Backend Integration**: Created `GET /active-deliveries` inside `admin.js`. This strictly polls for `qr_tokens` where `type === 'delivery'`, `scanned_in === true`, `scanned_out === false`, and `approved_by === req.admin.id`. This ensures the active session is ONLY queried and reported to the exact admin who authorized the drop-off.
   - **Frontend Dashboard Sections**: Implemented a real-time tracking banner under a new **"Active Deliveries"** section. These cards display exactly how long the delivery person has been authorized and their current running time inside the building!

3. **In-Flight Extensions & Overstay Protocol**
   - Before a limit is breached, the Admin can manually hit a quick **"+10 Mins"** module extension from the Active Deliveries card.
   - Once a limit is formally breached, a red pulsing **OVERSTAY ALERT** activates on the card.
   - It prompts: "Has the delivery person left? If not, why?", alongside an input text box to denote the *Reason for delay...*
   - Once the Admin provides the context, they can choose to **"Extend +15 Mins"** or **"Extend +30 Mins"**.
   - **Backend Extension (`POST /extend-time`)**: This endpoint successfully processes these interactions by bumping the token's `time_limit` upward and storing the Admin's justification string straight into `gate_logs` for robust security auditing!

4. **Dynamic Validation (`backend/routes/verify.js`)**
   - The validation route was updated to measure Scan-Outs dynamically via `qrData.time_limit` rather than fixed constants.

## Verification
1. Login to the **Admin Dashboard** and wait for a new **Delivery** request.
2. Edit the Time Limit to `1 minute`, then hit **Approve**.
3. Scan that token at the gate to start the timer.
4. Watch your Admin Dashboard! After one minute, the OVERSTAY ALERT container will visually trigger, asking you for context. Provide a reason, click +15 mins, and observe the alert resolving itself organically!
