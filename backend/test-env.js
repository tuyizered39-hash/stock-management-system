require('dotenv').config();

console.log('🔍 Testing Environment Variables...\n');

console.log('DATABASE_URL:', process.env.DATABASE_URL ? '✅ Set' : '❌ Missing');
console.log('JWT_SECRET:', process.env.JWT_SECRET ? '✅ Set' : '❌ Missing');
console.log('PORT:', process.env.PORT || '5000');
console.log('NODE_ENV:', process.env.NODE_ENV || 'development');
console.log('FRONTEND_URL:', process.env.FRONTEND_URL || 'Not set');

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    console.log('\n⚠️  Some variables are missing. Check your .env file.');
    process.exit(1);
}

console.log('\n✅ All environment variables configured correctly!');