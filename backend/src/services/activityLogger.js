import Activity from '../models/Activity.js';

/**
 * Activity Logger Service
 * Logs user activities to the database
 */
class ActivityLogger {
  /**
   * Log an activity
   * @param {Object} params - Activity parameters
   * @param {string} params.type - Activity type
   * @param {string} params.message - Activity message
   * @param {string} params.user - Username
   * @param {string} params.userId - User ID
   * @param {Object} params.metadata - Additional metadata
   */
  async log({ type, message, user, userId, metadata = {} }) {
    try {
      const activity = new Activity({
        type,
        message,
        user,
        userId,
        metadata,
        timestamp: new Date()
      });

      await activity.save();
      console.log('[Activity Logger] Logged activity:', type, '-', message);
      return activity;
    } catch (error) {
      console.error('[Activity Logger] Error logging activity:', error);
      // Don't throw - logging failures shouldn't break the app
      return null;
    }
  }

  /**
   * Get recent activities
   * @param {number} limit - Number of activities to fetch
   * @param {string} type - Filter by activity type (optional)
   */
  async getRecent(limit = 50, type = null) {
    try {
      const query = type ? { type } : {};
      const activities = await Activity.find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return activities;
    } catch (error) {
      console.error('[Activity Logger] Error fetching activities:', error);
      return [];
    }
  }

  /**
   * Get activities by user
   * @param {string} username - Username to filter by
   * @param {number} limit - Number of activities to fetch
   */
  async getByUser(username, limit = 50) {
    try {
      const activities = await Activity.find({ user: username })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return activities;
    } catch (error) {
      console.error('[Activity Logger] Error fetching user activities:', error);
      return [];
    }
  }

  /**
   * Delete old activities (cleanup)
   * @param {number} daysToKeep - Number of days to keep activities
   */
  async cleanup(daysToKeep = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await Activity.deleteMany({
        timestamp: { $lt: cutoffDate }
      });

      console.log(`[Activity Logger] Cleaned up ${result.deletedCount} old activities`);
      return result.deletedCount;
    } catch (error) {
      console.error('[Activity Logger] Error cleaning up activities:', error);
      return 0;
    }
  }
}

// Export singleton instance
export default new ActivityLogger();
