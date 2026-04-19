const express = require('express');
const router = express.Router();
const { db } = require('../firebase-config');

// Fetch all approved Admins (Hosts) for the Guest selection dropdown
router.get('/host-admins', async (req, res) => {
    try {
        const adminsSnapshot = await db.collection('admins')
            .where('status', '==', 'approved')
            .get();

        const hosts = [];
        adminsSnapshot.forEach(doc => {
            const data = doc.data();
            hosts.push({
                id: doc.id,
                name: data.name,
                role: data.role // Can be admin or super_admin
            });
        });

        res.json(hosts);
    } catch (error) {
        console.error('Error fetching hosts:', error);
        res.status(500).json({ error: 'Failed to fetch available hosts' });
    }
});

// Submit Guest Request
router.post('/requests', async (req, res) => {
    try {
        const { name, phone, reason, hostId, hostName, type } = req.body;

        if (!name || !phone || !reason || !hostId || !hostName) {
            return res.status(400).json({ error: 'Missing required fields, including Host selection' });
        }

        const requestRef = await db.collection('guests').add({
            name,
            phone,
            reason,
            hostId,
            hostName,
            type: type || 'guest',
            status: 'pending',
            requested_at: new Date().toISOString()
        });

        res.status(201).json({
            message: 'Request submitted successfully',
            id: requestRef.id
        });
    } catch (error) {
        console.error('Error submitting request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get current request status
router.get('/requests/:id', async (req, res) => {
    try {
        const doc = await db.collection('guests').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Request not found' });
        }

        // Check if there is an associated QR token for approved requests
        let qrData = null;
        if (doc.data().status === 'approved') {
            const qrSnapshot = await db.collection('qr_tokens')
                .where('request_id', '==', req.params.id)
                .limit(1)
                .get();

            if (!qrSnapshot.empty) {
                qrData = qrSnapshot.docs[0].data();
            }
        }

        res.json({ ...doc.data(), qrData });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
