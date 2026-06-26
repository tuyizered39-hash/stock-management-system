// =====================================================
// DATABASE CONNECTION TEST FILE
// Run: node test-db.js
// =====================================================

require('dotenv').config();
const { Client } = require('pg');

async function testDatabase() {
    console.log('🔍 Testing Neon Database Connection...\n');
    console.log('⏳ This may take 30-60 seconds if project is sleeping...\n');
    
    // Create a client with extended timeouts for Neon
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: 60000, // 60 seconds
        ssl: {
            rejectUnauthorized: false
        }
    });

    try {
        // Test 1: Connect to database
        console.log('1️⃣  Connecting to database...');
        await client.connect();
        console.log('   ✅ Connected successfully!\n');

        // Test 2: Check database time
        console.log('2️⃣  Testing basic query...');
        const timeResult = await client.query('SELECT NOW() as current_time, version() as version');
        console.log('   ✅ Query successful!');
        console.log('   🕐 Database time:', timeResult.rows[0].current_time);
        console.log('   📦 PostgreSQL version:', timeResult.rows[0].version.split(' ')[0], '\n');

        // Test 3: Check if tables exist
        console.log('3️⃣  Checking tables...');
        const tablesResult = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);
        
        if (tablesResult.rows.length === 0) {
            console.log('   ⚠️  No tables found. Run schema.sql first!');
        } else {
            console.log('   ✅ Found', tablesResult.rows.length, 'tables:');
            tablesResult.rows.forEach(row => {
                console.log(`      - ${row.table_name}`);
            });
        }

        // Test 4: Check zones seed data
        console.log('\n4️⃣  Checking seed data (zones)...');
        const zonesResult = await client.query('SELECT name, display_order FROM zones ORDER BY display_order');
        
        if (zonesResult.rows.length === 0) {
            console.log('   ⚠️  No zones found. Run schema.sql first!');
        } else {
            console.log('   ✅ Zones loaded:');
            zonesResult.rows.forEach(row => {
                console.log(`      ${row.display_order}. ${row.name}`);
            });
        }

        // Test 5: Check categories seed data
        console.log('\n5️⃣  Checking seed data (categories)...');
        const categoriesResult = await client.query('SELECT name FROM categories ORDER BY id');
        
        if (categoriesResult.rows.length === 0) {
            console.log('   ⚠️  No categories found. Run schema.sql first!');
        } else {
            console.log('   ✅ Categories loaded:');
            categoriesResult.rows.forEach(row => {
                console.log(`      - ${row.name}`);
            });
        }

        console.log('\n🎉 All database tests PASSED!');
        console.log('✅ Your Neon database is ready for the backend!\n');
        
    } catch (error) {
        console.error('\n❌ Database test failed:', error.message);
        console.error('\n💡 Troubleshooting steps:');
        console.error('   1. Check DATABASE_URL in .env file');
        console.error('   2. Verify it ends with ?sslmode=require');
        console.error('   3. Go to Neon SQL Editor and run: SELECT 1;');
        console.error('   4. Wait 10 seconds, then run this test again');
        console.error('   5. Check your internet connection');
    } finally {
        await client.end();
        console.log('🔌 Connection closed');
    }
}

// Run the test
testDatabase();