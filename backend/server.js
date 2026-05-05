const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');

// Import Routes
const guestRoutes = require('./routes/guest');
const adminRoutes = require('./routes/admin');
const verifyRoutes = require('./routes/verify');

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middleware
app.use(helmet());

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: { error: 'Too many requests, please try again later.' }
});

// Apply rate limiter to all routes
app.use(limiter);

// Middleware
const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:3000' // Always allow local dev
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl) 
        // OR if the origin is in our allowed list
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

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
