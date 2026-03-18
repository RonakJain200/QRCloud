const { db } = require('./firebase-config');
const bcrypt = require('bcryptjs');

async function fixSuperAdmin() {
    try {
        console.log("Fixing Super Admin account...");
        const adminEmail = "admin@example.com";
        const password = "supersecurepassword"; 
        
        const hashedPassword = await bcrypt.hash(password, 10);

        const adminRef = db.collection('admins').doc('initial_super_admin');
        await adminRef.set({
            name: "System Super Admin",
            email: adminEmail,
            password: hashedPassword,
            role: "super_admin",
            status: "approved"
        }, { merge: true });

        console.log(`✅ Super Admin created/updated.`);
        console.log(`Email: ${adminEmail}`);
        console.log(`Password: ${password}`);
        
    } catch (error) {
        console.error("❌ Failed to update Super Admin:", error.message);
    }
}

fixSuperAdmin();
