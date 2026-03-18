const { db } = require('./firebase-config');

async function testConnection() {
    try {
        console.log("Attempting to connect to Firestore...");
        const collections = await db.listCollections();
        console.log("Successfully connected to Firestore!");
        console.log("Existing collections:", collections.map(c => c.id).join(', ') || "None yet (this is normal if it's a new project)");
        process.exit(0);
    } catch (error) {
        console.error("Firestore connection failed:", error.message);
        process.exit(1);
    }
}

testConnection();
