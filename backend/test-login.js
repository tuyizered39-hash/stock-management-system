async function testLogin() {
    const baseUrl = 'http://localhost:5000/api/auth';
    
    console.log('🔐 Testing login with existing admin...\n');
    
    try {
        const res = await fetch(`${baseUrl}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                emailOrUsername: 'admin@warehouse.com',
                password: 'admin123'
            })
        });
        
        const result = await res.json();
        
        console.log('✅ Status Code:', res.status);
        console.log('📦 Response:', JSON.stringify(result, null, 2));
        
        if (res.status === 200) {
            console.log('\n🎉 LOGIN SUCCESSFUL!');
            console.log('🔑 Your JWT Token is ready!');
        } else {
            console.log('\n❌ Login failed. The password might be different.');
            console.log('💡 We will reset the password in the database next.');
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testLogin();