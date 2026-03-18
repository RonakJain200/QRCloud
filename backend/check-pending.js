const { db } = require('./firebase-config');

async function checkPendingRequests() {
    try {
        const snapshot = await db.collection('guests')
            .where('status', '==', 'pending')
            .get();

        console.log(`Found ${snapshot.size} pending requests.`);
        snapshot.forEach(doc => {
            console.log(`ID: ${doc.id}, Data:`, doc.data());
        });
        process.exit(0);
    } catch (error) {
        console.error("Error checking requests:", error.message);
        process.exit(1);
    }
}

checkPendingRequests();
