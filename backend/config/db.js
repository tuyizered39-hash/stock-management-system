const { Pool } = require('pg');
require('dotenv').config();

// =====================================================
// SIMPLIFIED NEON CONNECTION POOL
// Matches the working direct connection configuration
// =====================================================
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 15000,  // 15 seconds (matches working test)
    query_timeout: 15000,            // 15 seconds per query
    ssl: { 
        rejectUnauthorized: false 
    },
    max: 10,                         // Reasonable pool size
    idleTimeoutMillis: 30000,        // 30 seconds
});

pool.on('connect', () => {
    console.log('✅ New database connection established');
});

pool.on('error', (err) => {
    console.error('❌ Database pool error:', err.message);
});

// =====================================================
// SIMPLE QUERY HELPER (No complex retry logic)
// =====================================================
const query = async (text, params) => {
    const start = Date.now();
    try {
        const result = await pool.query(text, params);
        const duration = Date.now() - start;
        console.log('📊 Query executed', { 
            text: text.substring(0, 50) + '...', 
            duration: `${duration}ms`, 
            rows: result.rowCount 
        });
        return result;
    } catch (error) {
        console.error('❌ Query error:', error.message);
        throw error;
    }
};

module.exports = {
    pool,
    query,
    close: async () => {
        await pool.end();
        console.log('🔌 Database pool closed');
    }
};