// Global Jest teardown - runs once after all test suites
import mongoose from 'mongoose';

export default async function globalTeardown() {
  // Force close all mongoose connections
  await mongoose.disconnect();
  
  // Wait for cleanup
  await new Promise(resolve => setTimeout(resolve, 500));
}
