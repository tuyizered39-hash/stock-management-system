// =====================================================
// BULLETPROOF AUTHENTICATION TEST SCRIPT
// Run: node test-auth.js
// =====================================================

async function testAuth() {
    const baseUrl = 'http://localhost:5000/api/auth';

    // 1. TEST REGISTRATION
    console.log('🔍 Testing Registration...');
    const registerData = {
        fullname: "John Admin",
        username: "admin",
        phone: "+1234567890",
        email: "admin@warehouse.com",
        password: "admin123"
    };

    try {
        const regRes = await fetch(`${baseUrl}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(registerData) // Node handles JSON perfectly
        });
        const regResult = await regRes.json();
        
        console.log('✅ Register Status:', regRes.status);
        console.log('📦 Result:', regResult);
        
        if (regRes.status === 409) {
            console.log('⚠️  Note: Admin already exists in database. This is normal if you ran this before!');
        }
    } catch (err) {
        console.error('❌ Register Error:', err.message);
    }

    console.log('\n----------------------------------------\n');

    // 2. TEST LOGIN
    console.log('🔍 Testing Login...');
    const loginData = {
        emailOrUsername: "admin@warehouse.com",
        password: "admin123"
    };

    try {
        const loginRes = await fetch(`${baseUrl}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });
        const loginResult = await loginRes.json();
        
        console.log('✅ Login Status:', loginRes.status);
        console.log('📦 Result:', loginResult);
        
        if (loginResult.token) {
            console.log('\n🔑 YOUR JWT TOKEN (Save this for frontend testing):');
            console.log(loginResult.token);
        }
    } catch (err) {
        console.error('❌ Login Error:', err.message);
    }
}

// Run the tests
testAuth();