require('dotenv').config();
const { Client } = require('pg');

async function testDirectConnection() {
    console.log('🔍 Testing direct database connection...\n');
    
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: 15000, // 15 seconds to connect
        query_timeout: 15000,           // 15 seconds per query
        ssl: { rejectUnauthorized: false }
    });

    try {
        console.log('1️⃣ Connecting to Neon...');
        await client.connect();
        console.log('   ✅ Connected!\n');

        console.log('2️⃣ Running simple query...');
        const res1 = await client.query('SELECT NOW() as time');
        console.log('   ✅ Time:', res1.rows[0].time, '\n');

        console.log('3️⃣ Checking existing admins...');
        const res2 = await client.query('SELECT email, username FROM admins');
        console.log('   ✅ Found admins:', res2.rows.length);
        res2.rows.forEach(r => console.log('      -', r.email));
        console.log();

        console.log('4️⃣ Testing insert (rolling back)...');
        await client.query('BEGIN');
        await client.query("INSERT INTO admins (fullname, username, email, password) VALUES ('test', 'test', 'test@test.com', 'test')");
        await client.query('ROLLBACK');
        console.log('   ✅ Insert and rollback successful!\n');

        console.log('🎉 All direct database tests PASSED!');
        console.log('💡 If this works but the server hangs, the issue is the connection pool in db.js.');
        
    } catch (err) {
        console.error('\n❌ Direct test FAILED:', err.message);
        console.error('\n💡 This confirms your network is blocking or dropping the database connection.');
        console.error('💡 You must switch to a different Wi-Fi network (like a mobile hotspot) to use this app.');
    } finally {
        await client.end();
    }
}

testDirectConnection();