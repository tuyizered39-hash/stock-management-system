// =====================================================
// EXPRESS SERVER ENTRY POINT
// =====================================================

const express = require('express');
const cors = require('cors');
const path = require('path'); // ✅ ADD THIS LINE
require('dotenv').config();

// Import Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const importRoutes = require('./routes/importRoutes');
const exportRoutes = require('./routes/exportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

// Initialize Express App
const app = express();

// =====================================================
// 1. MIDDLEWARE
// =====================================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
    console.log(`📥 [${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// =====================================================
// 2. BASIC ROUTES
// =====================================================
app.get('/', (req, res) => {
    res.json({ 
        message: 'Stock Management System API is running',
        version: '1.0.0',
        status: 'online',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'API is healthy' });
});

// =====================================================
// 3. API ROUTES
// =====================================================
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/imports', importRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/employees', employeeRoutes);

// =====================================================
// 4. SERVE FRONTEND STATIC FILES (NEW!)
// =====================================================

// Serve all static files from the frontend folder
app.use(express.static(path.join(__dirname, '../frontend')));

// For any route that's not /api/*, serve index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/html/index.html'));
});

// =====================================================
// 5. ERROR HANDLING
// =====================================================

// 404 Handler for API routes only
app.use('/api/*', (req, res) => {
    res.status(404).json({ 
        error: 'API Route not found',
        message: `The API endpoint ${req.originalUrl} does not exist.`
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('🔥 Global Error:', err.message);
    
    if (err.code === '23505') {
        return res.status(409).json({ error: 'Duplicate entry. This record already exists.' });
    }
    if (err.code === '23503') {
        return res.status(400).json({ error: 'Invalid reference. Related record does not exist.' });
    }

    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// =====================================================
// 6. SERVER INITIALIZATION
// =====================================================
module.exports = app;

const { pool } = require('./config/db');
const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'production') {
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