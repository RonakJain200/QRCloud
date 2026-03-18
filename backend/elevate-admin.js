const { db } = require('./firebase-config');

async function elevateUser() {
    try {
        const snapshot = await db.collection('admins').where('email', '==', 'test.admin@qrcloud.com').get();
        if (snapshot.empty) {
            console.log("No user found.");
            return;
        }

        const docId = snapshot.docs[0].id;
        await db.collection('admins').doc(docId).update({
            role: 'super_admin',
            status: 'approved'
        });

        console.log("Successfully elevated test.admin@qrcloud.com to super_admin and approved status.");
    } catch (err) {
        console.error("Error:", err);
    }
}

elevateUser();
