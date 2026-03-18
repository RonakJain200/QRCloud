const axios = require('axios');

async function testSuperAdmin() {
    console.log("--- Starting Super Admin Approval Test ---");

    try {
        // 1. Login as the newly elevated Super Admin
        console.log("1. Logging in as super admin...");
        const loginRes = await axios.post('http://localhost:5000/api/admin/auth/login', {
            email: "test.admin@qrcloud.com",
            password: "password123"
        });
        const token = loginRes.data.token;
        console.log("Login success. Token received.");

        // 2. Fetch all admins
        console.log("\n2. Fetching all admins...");
        const adminsRes = await axios.get('http://localhost:5000/api/admin/all-admins', {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`Found ${adminsRes.data.length} admins.`);

        // 3. Create a pending admin
        console.log("\n3. Creating a new pending admin to approve...");
        const randomEmail = `pending_${Math.floor(Math.random() * 10000)}@qrcloud.com`;
        const signupRes = await axios.post('http://localhost:5000/api/admin/auth/signup', {
            name: "Pending Admin",
            email: randomEmail,
            password: "password123"
        });
        const pendingId = signupRes.data.id;
        console.log(`Pending admin created with ID: ${pendingId}`);

        // 4. Approve the pending admin
        console.log("\n4. Approving the pending admin...");
        const approveRes = await axios.post(`http://localhost:5000/api/admin/manage-admins/${pendingId}/status`, {
            status: "approved"
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log("Approval result:", approveRes.data.message);

        // 5. Verify the pending admin can now login
        console.log("\n5. Verifying the newly approved admin can login...");
        const newLogin = await axios.post('http://localhost:5000/api/admin/auth/login', {
            email: randomEmail,
            password: "password123"
        });
        console.log("Login success for newly approved admin! Flow verified.");

    } catch (err) {
        console.error("Test failed:", err.response?.data || err.message);
    }
}

testSuperAdmin();
