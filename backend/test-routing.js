const axios = require('axios');

async function testGuestRouting() {
    console.log("--- Starting Guest Routing Test ---");
    let superAdminToken;
    let newAdminToken;
    let newAdminId;
    let targetHostId;

    try {
        // 1. Log in as Super Admin
        console.log("1. Logging in as super admin...");
        const loginRes = await axios.post('http://localhost:5000/api/admin/auth/login', {
            email: "admin@example.com",
            password: "supersecurepassword"
        });
        superAdminToken = loginRes.data.token;
        console.log("Super Admin Login success.");

        // 2. Fetch Hosts (should succeed and get at least 1 host)
        console.log("\n2. Fetching available hosts for a guest...");
        const hostsRes = await axios.get('http://localhost:5000/api/guests/host-admins');
        console.log(`Found ${hostsRes.data.length} available hosts:`, hostsRes.data.map(h => h.name));
        targetHostId = hostsRes.data[0].id; // Pick the first host (Super Admin)

        // 3. Create a Guest Request pointing to the targetHost
        console.log("\n3. Creating new Guest Request directed at:", hostsRes.data[0].name);
        const requestRes = await axios.post('http://localhost:5000/api/guests/requests', {
            name: "Test Visitor",
            phone: "999-888-7777",
            reason: "Testing targeted host routing",
            hostId: targetHostId,
            hostName: hostsRes.data[0].name
        });
        const requestId = requestRes.data.id;
        console.log("Guest Request successfully created with ID:", requestId);

        // 4. Create another Regular Admin 
        console.log("\n4. Creating a separate Regular Admin named Bob...");
        const randomEmail = `bob_${Math.floor(Math.random() * 10000)}@qrcloud.com`;
        const signupRes = await axios.post('http://localhost:5000/api/admin/auth/signup', {
            name: "Bob regular",
            email: randomEmail,
            password: "password123"
        });
        newAdminId = signupRes.data.id;

        // Super admin approves Bob
        await axios.post(`http://localhost:5000/api/admin/manage-admins/${newAdminId}/status`, {
            status: "approved"
        }, {
            headers: { Authorization: `Bearer ${superAdminToken}` }
        });

        // 5. Login as Bob
        const bobLogin = await axios.post('http://localhost:5000/api/admin/auth/login', {
            email: randomEmail,
            password: "password123"
        });
        newAdminToken = bobLogin.data.token;
        console.log("Bob (Regular Admin) Logged in.");

        // 6. Verify Bob CANNOT see the request meant for the Super Admin
        console.log("\n6. Checking Bob's dashboard for pending requests...");
        const bobRequests = await axios.get('http://localhost:5000/api/admin/requests', {
            headers: { Authorization: `Bearer ${newAdminToken}` }
        });
        console.log(`Bob sees ${bobRequests.data.length} requests.`);
        if (bobRequests.data.length > 0) {
            console.error("❌ FAILED: Bob saw a request that wasn't his!");
        } else {
            console.log("✅ SUCCESS: Bob's dashboard is empty.");
        }

        // 7. Verify Super Admin CAN see the request
        console.log("\n7. Checking Super Admin dashboard for requests...");
        const superRequests = await axios.get('http://localhost:5000/api/admin/all-requests', {
            headers: { Authorization: `Bearer ${superAdminToken}` }
        });
        const found = superRequests.data.find(r => r.id === requestId);
        if (found) {
            console.log(`✅ SUCCESS: Request found in Super Admin global log. Host is listed as: ${found.hostName}`);
        } else {
            console.error("❌ FAILED: Super Admin could not find the global request.");
        }

    } catch (err) {
        console.error("Test failed:", err.response?.data || err.message);
    }
}

testGuestRouting();
