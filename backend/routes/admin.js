const express = require('express');
const router = express.Router();
const { db, admin } = require('../firebase-config');
const { generateToken } = require('../services/jwt_service');
const bcrypt = require('bcryptjs');
const { verifyToken } = require('../services/jwt_service');

// Middleware for requiring a valid admin token
const requireAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    
    if (!decoded) {
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    }
    
    req.admin = decoded;
    next();
};

// Middleware for requiring super_admin role
const requireSuperAdmin = (req, res, next) => {
    requireAuth(req, res, () => {
        if (req.admin.role !== 'super_admin') {
            return res.status(403).json({ error: 'Forbidden: Super Admin access required' });
        }
        next();
    });
};

router.use((req, res, next) => {
    console.log(`[Admin Router] ${req.method} ${req.url}`);
    next();
});

// Admin Signup
router.post('/auth/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

        const adminRef = db.collection('admins');
        const existing = await adminRef.where('email', '==', email).get();
        if (!existing.empty) return res.status(400).json({ error: 'Email already registered' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newAdmin = {
            name,
            email,
            password: hashedPassword,
            status: 'pending', // Requires Super Admin approval
            role: 'admin',
            created_at: admin.firestore.Timestamp.now()
        };

        const docRef = await adminRef.add(newAdmin);
        res.json({ id: docRef.id, message: 'Signup successful. Awaiting approval.' });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Admin Login
router.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const snapshot = await db.collection('admins').where('email', '==', email).get();

        if (snapshot.empty) return res.status(401).json({ error: 'Invalid credentials' });

        const adminDoc = snapshot.docs[0];
        const adminData = adminDoc.data();

        if (adminData.status !== 'approved') {
            return res.status(403).json({ error: 'Access denied. Account pending approval.' });
        }

        const isMatch = await bcrypt.compare(password, adminData.password);
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        const token = generateToken({
            id: adminDoc.id,
            email: adminData.email,
            role: adminData.role
        });

        res.json({ token, user: { id: adminDoc.id, name: adminData.name, role: adminData.role } });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all pending guest requests (filtered for current admin)
router.get('/requests', requireAuth, async (req, res) => {
    try {
        let query = db.collection('guests').where('status', '==', 'pending');

        if (req.admin.role !== 'super_admin') {
            query = query.where('hostId', '==', req.admin.id);
        }

        const snapshot = await query.get();

        const requests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(requests);
    } catch (error) {
        console.error('Error fetching requests:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Approve Request
router.post('/approve', requireAuth, async (req, res) => {
    try {
        const { request_id, time_limit } = req.body;
        if (!request_id) return res.status(400).json({ error: 'Missing request_id' });

        const guestRef = db.collection('guests').doc(request_id);
        const guestDoc = await guestRef.get();

        if (!guestDoc.exists) return res.status(404).json({ error: 'Request not found' });

        // Generate JWT
        const guestData = guestDoc.data();
        const token = generateToken({
            guest_name: guestData.name,
            phone_number: guestData.phone,
            request_id: request_id
        });

        const now = Math.floor(Date.now() / 1000);
        const expires = now + (30 * 60);

        const batch = db.batch();

        // Update guest status and track approver
        batch.update(guestRef, { 
            status: 'approved',
            approvedBy: req.admin.id,
            approvedByName: req.admin.name || "Unknown Admin"
        });

        // Create QR token entry
        const qrRef = db.collection('qr_tokens').doc();
        batch.set(qrRef, {
            request_id: request_id,
            jwt_token: token,
            issued_at: admin.firestore.Timestamp.fromDate(new Date()),
            expires_at: admin.firestore.Timestamp.fromDate(new Date(expires * 1000)),
            scanned_in: false,
            scanned_out: false,
            type: guestData.type || 'guest',
            time_limit: time_limit ? parseInt(time_limit) : 15,
            approved_by: req.admin.id,
            guest_name: guestData.name
        });

        await batch.commit();

        res.json({ message: 'Request approved', token });
    } catch (error) {
        console.error('Error approving request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get active deliveries for the current admin
router.get('/active-deliveries', requireAuth, async (req, res) => {
    try {
        const snapshot = await db.collection('qr_tokens')
            .where('approved_by', '==', req.admin.id)
            .where('type', '==', 'delivery')
            .where('scanned_in', '==', true)
            .where('scanned_out', '==', false)
            .get();

        const deliveries = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(deliveries);
    } catch (error) {
        console.error('Error fetching active deliveries:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Extend Delivery Time Limit
router.post('/extend-time', requireAuth, async (req, res) => {
    try {
        const { token_id, add_mins, reason } = req.body;
        if (!token_id || !add_mins) return res.status(400).json({ error: 'Missing parameters' });

        const tokenRef = db.collection('qr_tokens').doc(token_id);
        const tokenDoc = await tokenRef.get();
        if (!tokenDoc.exists) return res.status(404).json({ error: 'Token not found' });

        const newLimit = (tokenDoc.data().time_limit || 15) + parseInt(add_mins);
        await tokenRef.update({ time_limit: newLimit });

        // Log the extension
        await db.collection('gate_logs').add({
            request_id: tokenDoc.data().request_id,
            scan_time: admin.firestore.Timestamp.fromDate(new Date()),
            result: 'granted',
            reason: `Time limit extended by ${add_mins} mins. Reason: ${reason || 'Admin overrides'}`,
            device_id: 'SYSTEM_ADMIN'
        });

        res.json({ message: 'Time extended successfully', new_limit: newLimit });
    } catch (error) {
        console.error('Error extending time:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Reject Request
router.post('/reject', requireAuth, async (req, res) => {
    try {
        const { request_id } = req.body;
        await db.collection('guests').doc(request_id).update({ 
            status: 'rejected',
            rejectedBy: req.admin.id,
            rejectedByName: req.admin.name || "Unknown Admin"
        });
        res.json({ message: 'Request rejected' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// SUPER ADMIN: Get all requests (history)
router.get('/all-requests', requireSuperAdmin, async (req, res) => {
    try {
        const snapshot = await db.collection('guests').orderBy('requested_at', 'desc').get();
        const requests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// SUPER ADMIN: Get gate logs
router.get('/logs', requireSuperAdmin, async (req, res) => {
    try {
        const snapshot = await db.collection('gate_logs').orderBy('scan_time', 'desc').get();
        const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// SUPER ADMIN: Manage Admins (Approve/Update Role)
router.post('/manage-admins/:id/status', requireSuperAdmin, async (req, res) => {
    try {
        const { status } = req.body; // 'approved' or 'pending'
        await db.collection('admins').doc(req.params.id).update({ status });
        res.json({ message: `Admin status updated to ${status}` });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.post('/manage-admins/:id/role', requireSuperAdmin, async (req, res) => {
    try {
        const { role } = req.body; // 'admin' or 'super_admin'
        await db.collection('admins').doc(req.params.id).update({ role });
        res.json({ message: `Admin role updated to ${role}` });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// SUPER ADMIN: Delete Admin
router.delete('/manage-admins/:id', requireSuperAdmin, async (req, res) => {
    try {
        await db.collection('admins').doc(req.params.id).delete();
        res.json({ message: 'Admin deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Alias routes for underscore compatibility
router.post('/manage_admins/:id/status', requireSuperAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        await db.collection('admins').doc(req.params.id).update({ status });
        res.json({ message: `Admin status updated to ${status}` });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.post('/manage_admins/:id/role', requireSuperAdmin, async (req, res) => {
    try {
        const { role } = req.body;
        await db.collection('admins').doc(req.params.id).update({ role });
        res.json({ message: `Admin role updated to ${role}` });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// SUPER ADMIN: Get all admins
router.get('/all-admins', requireSuperAdmin, async (req, res) => {
    try {
        const snapshot = await db.collection('admins').get();
        const admins = snapshot.docs.map(doc => {
            const data = doc.data();
            delete data.password; // Don't send passwords
            return { id: doc.id, ...data };
        });
        res.json(admins);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
