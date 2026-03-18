const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');

// Import Routes
const guestRoutes = require('./routes/guest');
const adminRoutes = require('./routes/admin');
const verifyRoutes = require('./routes/verify');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api/guests', guestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/gate', verifyRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'Welcome to the Cloud QR Gate Pass System API', docs: '/health' });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
