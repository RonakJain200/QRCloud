const express = require('express');
const router = express.Router();
const { db, admin } = require('../firebase-config');
const { verifyToken } = require('../services/jwt_service');

// Verify QR Token
router.post('/verify', async (req, res) => {
    try {
        const scannerKey = req.headers['x-scanner-api-key'];
        const validKey = process.env.SCANNER_API_KEY;

        if (!scannerKey || scannerKey !== validKey) {
            console.warn(`Unauthorized scan attempt from ${req.ip}`);
            return res.status(401).json({ error: 'Unauthorized: Invalid Scanner API Key' });
        }

        const { token } = req.body;
        if (!token) return res.status(400).json({ error: 'No token provided' });

        // 1. Verify JWT Signature and Expiry
        const decoded = verifyToken(token);
        if (!decoded) {
            await logEvent(null, 'denied', 'Invalid or expired JWT signature');
            return res.status(401).json({ access: 'DENIED', reason: 'Invalid or expired token' });
        }

        // 2. Check if token exists and is not used in Firebase
        const qrSnapshot = await db.collection('qr_tokens')
            .where('jwt_token', '==', token)
            .limit(1)
            .get();

        if (qrSnapshot.empty) {
            await logEvent(decoded.request_id, 'denied', 'Token not found in database');
            return res.status(404).json({ access: 'DENIED', reason: 'Token not recognized' });
        }

        const qrDoc = qrSnapshot.docs[0];
        const qrData = qrDoc.data();

        // Handle fully processed tokens or legacy tokens
        const isScannedOut = qrData.scanned_out;
        const isScannedIn = qrData.scanned_in || qrData.used; // legacy fallback
        
        if (isScannedOut) {
            await logEvent(decoded.request_id, 'denied', 'Token already checked out');
            return res.status(403).json({ access: 'DENIED', reason: 'Token already checked out' });
        }

        // Double check time (safety) - only restrict check-in if expired. Allow check-out if expired while inside.
        if (!isScannedIn && qrData.expires_at.toDate() < new Date()) {
            await logEvent(decoded.request_id, 'denied', 'Token expired in database before scan in');
            return res.status(401).json({ access: 'DENIED', reason: 'Token expired' });
        }

        // 3. Check-In / Check-Out Logic
        if (!isScannedIn) {
            // Check-In
            await db.collection('qr_tokens').doc(qrDoc.id).update({ 
                scanned_in: true, 
                scan_in_time: admin.firestore.Timestamp.fromDate(new Date()) 
            });
            await logEvent(decoded.request_id, 'granted', 'Scan In');

            res.json({
                access: 'GRANTED',
                guest_name: decoded.guest_name,
                request_id: decoded.request_id,
                action: 'CHECK_IN'
            });
        } else {
            // Check-Out
            const scanInTime = qrData.scan_in_time ? qrData.scan_in_time.toDate() : new Date(); // fallback if missing
            const timeInMs = new Date() - scanInTime;
            const timeInMins = Math.max(0, Math.floor(timeInMs / 60000));
            
            // fetch guest to know type
            const guestDoc = await db.collection('guests').doc(decoded.request_id).get();
            const guestType = guestDoc.exists ? guestDoc.data().type : 'guest';
            
            let overstayMessage = "";
            let logReason = `Scan Out (Duration: ${timeInMins} min)`;
            
            const limit = qrData.time_limit || 15;
            if (guestType === 'delivery' && timeInMins > limit) {
                overstayMessage = `OVERSTAY WARNING: Exceeded ${limit} min limit by ${timeInMins - limit} mins`;
                logReason += ` - ${overstayMessage}`;
            }

            await db.collection('qr_tokens').doc(qrDoc.id).update({ 
                scanned_out: true, 
                scan_out_time: admin.firestore.Timestamp.fromDate(new Date()),
                total_duration_mins: timeInMins
            });
            
            await logEvent(decoded.request_id, 'granted', logReason);

            res.json({
                access: 'GRANTED',
                guest_name: decoded.guest_name,
                request_id: decoded.request_id,
                action: 'CHECK_OUT',
                duration: timeInMins,
                warning: overstayMessage || undefined
            });
        }

    } catch (error) {
        console.error('Verification error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

async function logEvent(requestId, result, reason) {
    try {
        await db.collection('gate_logs').add({
            request_id: requestId,
            scan_time: admin.firestore.Timestamp.fromDate(new Date()),
            result: result,
            reason: reason,
            device_id: 'GATE_01' // Standard gate ID
        });
    } catch (err) {
        console.error('Logging failed:', err);
    }
}

module.exports = router;
