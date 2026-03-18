const axios = require('axios');

async function testAuth() {
    console.log("--- Starting Admin Auth Test ---");

    try {
        // 1. Signup a new admin
        console.log("1. Signing up new admin...");
        const signupRes = await axios.post('http://localhost:5000/api/admin/auth/signup', {
            name: "Test Admin",
            email: "test.admin@qrcloud.com",
            password: "password123"
        });
        console.log("Signup success:", signupRes.data);

        // 2. Try to login immediately (Should fail because pending)
        console.log("\n2. Attempting to login (Expected to fail)...");
        try {
            await axios.post('http://localhost:5000/api/admin/auth/login', {
                email: "test.admin@qrcloud.com",
                password: "password123"
            });
            console.log("ERROR: Login succeeded but it should have failed!");
        } catch (err) {
            console.log("Login failed as expected:", err.response?.data?.error);
        }

    } catch (err) {
        console.error("Test failed:", err.response?.data || err.message);
    }
}

testAuth();
