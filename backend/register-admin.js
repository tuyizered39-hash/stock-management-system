async function registerAdmin() {
    const baseUrl = 'http://localhost:5000/api/auth';
    
    console.log('📝 Registering admin account...');
    console.log('⏳ This may take up to 30 seconds if database is waking up...\n');
    
    try {
        // Add timeout using AbortController
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
        
        const res = await fetch(`${baseUrl}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullname: "John Admin",
                username: "admin",
                phone: "+1234567890",
                email: "admin@warehouse.com",
                password: "admin123"
            }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        const result = await res.json();
        
        if (res.status === 201) {
            console.log('✅ Admin registered successfully!');
            console.log('🔑 Token:', result.token);
        } else if (res.status === 409) {
            console.log('⚠️  Admin already exists!');
            console.log('📦 Response:', result);
            console.log('\n💡 The admin exists but with a different password.');
            console.log('💡 We need to reset the password in the database.');
        } else {
            console.log('❌ Registration failed:', result);
        }
        
    } catch (error) {
        if (error.name === 'AbortError') {
            console.error('❌ Request timed out after 30 seconds');
            console.error('\n💡 This means the database is not responding.');
            console.error('💡 Check Window 1 (server terminal) for error messages.');
        } else {
            console.error('❌ Error:', error.message);
        }
    }
    
    console.log('\n✅ Script finished.');
}

registerAdmin();