import express from 'express';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All activity routes require authentication
router.use(authenticate);

/**
 * POST /api/activities/log
 * Log a user activity
 */
router.post('/log', async (req, res) => {
  try {
    const { type, message, metadata } = req.body;
    const activityLogger = (await import('../services/activityLogger.js')).default;
    
    await activityLogger.log({
      type,
      message,
      user: req.user.username,
      userId: req.user.id,
      metadata
    });
    
    res.json({
      success: true,
      message: 'Activity logged'
    });
  } catch (error) {
    console.error('Error logging activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to log activity',
      error: error.message
    });
  }
});

export default router;
