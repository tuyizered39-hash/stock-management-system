// =====================================================
// AUTHENTICATION MIDDLEWARE
// Verifies JWT token and attaches admin to request
// =====================================================

const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    // 1. Get token from Authorization header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'Access denied',
            message: 'No token provided. Please login.' 
        });
    }

    // 2. Extract token (remove "Bearer " prefix)
    const token = authHeader.replace('Bearer ', '');

    try {
        // 3. Verify token signature and expiration
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 4. Attach admin data to request object
        req.admin = decoded;
        
        // 5. Continue to the next middleware/controller
        next();
    } catch (error) {
        // Handle specific JWT errors
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                error: 'Token expired',
                message: 'Your session has expired. Please login again.' 
            });
        }
        
        return res.status(401).json({ 
            error: 'Invalid token',
            message: 'The token provided is not valid.' 
        });
    }
};

module.exports = authMiddleware;