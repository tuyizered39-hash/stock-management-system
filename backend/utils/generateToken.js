// =====================================================
// JWT TOKEN GENERATOR
// Creates signed tokens for authenticated users
// =====================================================

const jwt = require('jsonwebtoken');

/**
 * Generate a JWT token for an admin
 * @param {string} id - Admin UUID
 * @param {string} username - Admin username
 * @returns {string} Signed JWT token
 */
const generateToken = (id, username) => {
    return jwt.sign(
        { id, username },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

module.exports = generateToken;