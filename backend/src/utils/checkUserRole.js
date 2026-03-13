import mongoose from 'mongoose';
import User from '../models/User.js';
import { ROLES } from './permissions.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Utility script to check and update user roles
 * Usage: node src/utils/checkUserRole.js <username> [newRole]
 */

const checkAndUpdateRole = async (username, newRole = null) => {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-cmo';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Find user
    const user = await User.findOne({ username });
    
    if (!user) {
      console.error(`❌ User "${username}" not found`);
      process.exit(1);
    }

    console.log('\n📋 Current User Info:');
    console.log('  Username:', user.username);
    console.log('  Current Role:', user.role);
    console.log('  User ID:', user._id);
    console.log('  Created:', user.createdAt);
    console.log('  Updated:', user.updatedAt);

    // Update role if provided
    if (newRole) {
      if (!Object.values(ROLES).includes(newRole)) {
        console.error(`\n❌ Invalid role: ${newRole}`);
        console.log('Valid roles:', Object.values(ROLES).join(', '));
        process.exit(1);
      }

      user.role = newRole;
      await user.save();
      
      console.log(`\n✅ Role updated to: ${newRole}`);
      console.log('\n⚠️  IMPORTANT: User must log out and log in again for changes to take effect!');
      console.log('   The JWT token contains the role, so a new token must be generated.');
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
  console.log('Usage: node src/utils/checkUserRole.js <username> [newRole]');
  console.log('\nExamples:');
  console.log('  node src/utils/checkUserRole.js admin');
  console.log('  node src/utils/checkUserRole.js admin admin');
  console.log('  node src/utils/checkUserRole.js john power_user');
  console.log('\nAvailable roles:', Object.values(ROLES).join(', '));
  process.exit(1);
}

const [username, newRole] = args;
checkAndUpdateRole(username, newRole);
