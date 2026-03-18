const { db, admin } = require('./firebase-config');

async function initializeCollections() {
    try {
        console.log("🚀 Initializing Firestore collections...");

        // 1. Add a Super Admin (Required for PART 3)
        // Replace with your actual email if you want to test login later
        const adminEmail = "admin@example.com";
        const adminRef = db.collection('admins').doc('initial_super_admin');
        await adminRef.set({
            name: "System Super Admin",
            email: adminEmail,
            role: "super_admin",
            created_at: admin.firestore.Timestamp.now()
        });
        console.log(`✅ Collection 'admins' initialized with sample Super Admin: ${adminEmail}`);

        // 2. Add a sample Guest Request (PART 1)
        const guestRef = db.collection('guests').doc('sample_request');
        await guestRef.set({
            name: "John Doe",
            phone: "1234567890",
            reason: "Maintenance check",
            status: "pending",
            requested_at: admin.firestore.Timestamp.now()
        });
        console.log("✅ Collection 'guests' initialized with sample request.");

        // 3. Create dummy entries for other collections to ensure they exist
        // (Note: Firestore collections are implicit, but adding a doc makes them visible in the UI)

        await db.collection('qr_tokens').doc('init').set({ _init: true });
        await db.collection('gate_logs').doc('init').set({ _init: true });

        console.log("✅ Collections 'qr_tokens' and 'gate_logs' initialized.");

        // Cleanup init docs
        await db.collection('qr_tokens').doc('init').delete();
        await db.collection('gate_logs').doc('init').delete();

        console.log("\n✨ Database setup complete!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Setup failed:", error.message);
        process.exit(1);
    }
}

initializeCollections();
