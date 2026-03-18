const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'your-default-secret-key-change-this';

/**
 * Generates a JWT token for a guest request.
 * @param {Object} payload - guest_name, phone_number, request_id
 * @returns {string} - Signed JWT token
 */
const generateToken = (payload) => {
    return jwt.sign(
        {
            ...payload,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (30 * 60), // 30 minutes
        },
        JWT_SECRET
    );
};

/**
 * Verifies a JWT token.
 * @param {string} token 
 * @returns {Object|null} - Decoded payload or null if invalid
 */
const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (err) {
        console.error("JWT Verification failed:", err.message);
        return null;
    }
};

module.exports = {
    generateToken,
    verifyToken
};
