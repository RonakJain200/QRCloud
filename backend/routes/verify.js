const express = require('express');
const router = express.Router();
const { db, admin } = require('../firebase-config');
const { verifyToken } = require('../services/jwt_service');

// Verify QR Token
router.post('/verify', async (req, res) => {
    try {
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

        if (qrData.used) {
            await logEvent(decoded.request_id, 'denied', 'Token already used');
            return res.status(403).json({ access: 'DENIED', reason: 'Token already used' });
        }

        // Double check time (safety)
        if (qrData.expires_at.toDate() < new Date()) {
            await logEvent(decoded.request_id, 'denied', 'Token expired in database');
            return res.status(401).json({ access: 'DENIED', reason: 'Token expired' });
        }

        // 3. Mark token as used and Log Success
        await db.collection('qr_tokens').doc(qrDoc.id).update({ used: true });
        await logEvent(decoded.request_id, 'granted', 'Access granted');

        res.json({
            access: 'GRANTED',
            guest_name: decoded.guest_name,
            request_id: decoded.request_id
        });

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
