import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Seed sample activities for testing
 * Usage: node src/utils/seedActivities.js
 */

const sampleActivities = [
  {
    type: 'source_added',
    message: 'Added source "*test-documents*" (10 files)',
    user: 'admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 30) // 30 min ago
  },
  {
    type: 'source_deleted',
    message: 'Deleted source "*test-documents*"',
    user: 'admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 45) // 45 min ago
  },
  {
    type: 'user_login',
    message: 'User admin logged in',
    user: 'admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 120) // 2 hours ago
  },
  {
    type: 'user_logout',
    message: 'User admin logged out',
    user: 'guest',
    timestamp: new Date(Date.now() - 1000 * 60 * 180) // 3 hours ago
  },
  {
    type: 'source_added',
    message: 'Added source "*test-documents*" (10 files)',
    user: 'admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 240) // 4 hours ago
  },
  {
    type: 'file_uploaded',
    message: 'Uploaded 5 files to source "documents"',
    user: 'admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 300) // 5 hours ago
  },
  {
    type: 'connector_tested',
    message: 'Tested MongoDB connector - Success',
    user: 'admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 360) // 6 hours ago
  }
];

async function seedActivities() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-cmo';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Clear existing activities (optional)
    const deleteResult = await Activity.deleteMany({});
    console.log(`🗑️  Deleted ${deleteResult.deletedCount} existing activities`);

    // Insert sample activities
    const result = await Activity.insertMany(sampleActivities);
    console.log(`✅ Inserted ${result.length} sample activities`);

    // Display the activities
    console.log('\n📋 Sample Activities:');
    result.forEach((activity, index) => {
      console.log(`${index + 1}. [${activity.type}] ${activity.message} - by ${activity.user}`);
    });

    console.log('\n✅ Done! Refresh your Admin Console to see the activities.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

seedActivities();
