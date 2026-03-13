import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Utility script to decode and verify JWT tokens
 * Usage: node src/utils/decodeToken.js <token>
 */

const decodeToken = (token) => {
  try {
    console.log('🔍 Decoding JWT Token...\n');

    // Decode without verification (to see payload even if expired)
    const decoded = jwt.decode(token, { complete: true });
    
    if (!decoded) {
      console.error('❌ Invalid token format');
      process.exit(1);
    }

    console.log('📋 Token Header:');
    console.log(JSON.stringify(decoded.header, null, 2));
    
    console.log('\n📋 Token Payload:');
    console.log(JSON.stringify(decoded.payload, null, 2));

    // Check expiration
    if (decoded.payload.exp) {
      const expirationDate = new Date(decoded.payload.exp * 1000);
      const now = new Date();
      const isExpired = expirationDate < now;
      
      console.log('\n⏰ Expiration:');
      console.log('  Expires at:', expirationDate.toLocaleString());
      console.log('  Status:', isExpired ? '❌ EXPIRED' : '✅ Valid');
      
      if (!isExpired) {
        const timeLeft = expirationDate - now;
        const daysLeft = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
        const hoursLeft = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        console.log(`  Time left: ${daysLeft} days, ${hoursLeft} hours`);
      }
    }

    // Verify signature if JWT_SECRET is available
    if (process.env.JWT_SECRET) {
      try {
        jwt.verify(token, process.env.JWT_SECRET);
        console.log('\n✅ Token signature is valid');
      } catch (verifyError) {
        console.log('\n❌ Token signature verification failed:', verifyError.message);
      }
    } else {
      console.log('\n⚠️  JWT_SECRET not found in environment, skipping signature verification');
    }

    console.log('\n✅ Done');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log('Usage: node src/utils/decodeToken.js <token>');
  console.log('\nExample:');
  console.log('  node src/utils/decodeToken.js eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...');
  console.log('\nYou can find your token in:');
  console.log('  - Browser localStorage (key: "token")');
  console.log('  - Browser DevTools > Application > Local Storage');
  console.log('  - Login response from /api/auth/login');
  process.exit(1);
}

const [token] = args;
decodeToken(token);
