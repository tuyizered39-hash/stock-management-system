// =====================================================
// EXPRESS SERVER ENTRY POINT
// Handles middleware, routing, and server initialization
// =====================================================

const express = require('express');
const cors = require('cors');
require('dotenv').config();
console.log('🔥🔥🔥 SERVER.JS IS LOADING! 🔥🔥🔥');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const importRoutes = require('./routes/importRoutes');
const exportRoutes = require('./routes/exportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const employeeRoutes = require('./routes/employeeRoutes'); // ✅ NEW: Employee Management

// Initialize Express App
const app = express();

// =====================================================
// 1. MIDDLEWARE
// =====================================================

// CORS Configuration (Allow ALL origins for local development)
app.use(cors());

// Parse incoming JSON requests
app.use(express.json());

// Parse URL-encoded data (for form submissions)
app.use(express.urlencoded({ extended: true }));

// Request logger (Simple console log for incoming requests)
app.use((req, res, next) => {
    console.log(`📥 [${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// =====================================================
// 2. BASIC ROUTES
// =====================================================

// Root route (Health check)
app.get('/', (req, res) => {
    res.json({ 
        message: 'Stock Management System API is running',
        version: '1.0.0',
        status: 'online',
        timestamp: new Date().toISOString()
    });
});

// API Health check (Useful for Vercel monitoring)
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'API is healthy' });
});

// =====================================================
// 3. API ROUTES (MVC Routing)
// =====================================================

app.use('/api/auth', authRoutes);           // Authentication (Login, Register, Profile)
app.use('/api/products', productRoutes);    // Product CRUD operations
app.use('/api/imports', importRoutes);      // Import transactions
app.use('/api/exports', exportRoutes);      // Export transactions
app.use('/api/dashboard', dashboardRoutes); // Dashboard statistics
app.use('/api/reports', reportRoutes);      // Report generation
app.use('/api/employees', employeeRoutes); 



//  ADD THIS TEMPORARY TEST ROUTE 👇
app.get('/api/test', (req, res) => {
    res.json({ message: 'SUCCESS! The server is reading this file!' });
});// ✅ NEW: Employee Management (SuperManager Only)

// =====================================================
// 4. ERROR HANDLING
// =====================================================

// 404 Handler (Route not found)
app.use((req, res) => {
    res.status(404).json({ 
        error: 'Route not found',
        message: `The endpoint ${req.originalUrl} does not exist.`
    });
});

// Global Error Handler (Catches all unhandled errors)
app.use((err, req, res, next) => {
    console.error('🔥 Global Error:', err.message);
    
    // PostgreSQL specific error handling
    if (err.code === '23505') {
        return res.status(409).json({ error: 'Duplicate entry. This record already exists.' });
    }
    if (err.code === '23503') {
        return res.status(400).json({ error: 'Invalid reference. Related record does not exist.' });
    }

    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        // Only show stack trace in development mode
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// =====================================================
// 5. SERVER INITIALIZATION
// =====================================================

// Export the app for Vercel Serverless (DO NOT REMOVE)
module.exports = app;

// Start local development server
// Import the database pool
const { pool } = require('./config/db');

// Start local development server
const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'production') {
    
    // 🧪 FORCE DATABASE CONNECTION TEST ON STARTUP
    pool.query('SELECT NOW()', (err, res) => {
        if (err) {
            console.error('❌ DATABASE CONNECTION FAILED:', err.message);
        } else {
            console.log('✅ DATABASE CONNECTED SUCCESSFULLY at:', res.rows[0].now);
        }
    });

    app.listen(PORT, () => {
        console.log(`\n🚀 ==========================================`);
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`🚀 Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`🚀 ==========================================\n`);
    });
}