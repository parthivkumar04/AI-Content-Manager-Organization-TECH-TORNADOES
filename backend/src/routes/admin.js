import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { permit } from '../middleware/roles.js';
import { ROLES } from '../utils/permissions.js';
import healthMonitor from '../services/healthMonitor.js';

const router = express.Router();

// All admin routes require authentication and Admin role
router.use(authenticate);
router.use(permit(ROLES.ADMIN));

/**
 * GET /api/admin
 * Test endpoint for admin access
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to admin panel',
    user: req.user
  });
});

/**
 * GET /api/admin/whoami
 * Debug endpoint to check current user's token info
 */
router.get('/whoami', (req, res) => {
  res.json({
    success: true,
    message: 'Token information',
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role
    },
    permissions: {
      canAccessAdmin: req.user.role === ROLES.ADMIN,
      currentRole: req.user.role,
      requiredRole: ROLES.ADMIN
    },
    hint: req.user.role !== ROLES.ADMIN 
      ? 'Your role may have been updated in the database. Please log out and log in again to refresh your token.'
      : 'You have admin access!'
  });
});

/**
 * GET /api/admin/health/overview
 * Get overall system health status
 */
router.get('/health/overview', async (req, res) => {
  try {
    const health = await healthMonitor.getSystemHealth();
    
    res.json({
      success: true,
      data: {
        timestamp: health.timestamp,
        status: health.status,
        healthScore: health.healthScore,
        summary: {
          connectors: {
            total: health.connectors.length,
            active: health.connectors.filter(c => c.status === 'active').length,
            inactive: health.connectors.filter(c => c.status === 'inactive').length,
            error: health.connectors.filter(c => c.status === 'error').length
          },
          models: {
            total: health.models.length,
            loaded: health.models.filter(m => m.status === 'loaded').length,
            failed: health.models.filter(m => m.status === 'failed').length
          },
          indexes: {
            total: health.indexes.length,
            healthy: health.indexes.filter(i => i.status === 'healthy').length,
            needsAttention: health.indexes.filter(i => i.status === 'needs_attention').length
          }
        }
      }
    });
  } catch (error) {
    console.error('Error fetching health overview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch health overview',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/health/connectors
 * Get detailed connector health status
 */
router.get('/health/connectors', async (req, res) => {
  try {
    const health = await healthMonitor.getSystemHealth();
    
    res.json({
      success: true,
      data: health.connectors
    });
  } catch (error) {
    console.error('Error fetching connector health:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch connector health',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/health/models
 * Get detailed model health status
 */
router.get('/health/models', async (req, res) => {
  try {
    const health = await healthMonitor.getSystemHealth();
    
    res.json({
      success: true,
      data: health.models
    });
  } catch (error) {
    console.error('Error fetching model health:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch model health',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/health/indexes
 * Get detailed index health status
 */
router.get('/health/indexes', async (req, res) => {
  try {
    const health = await healthMonitor.getSystemHealth();
    
    res.json({
      success: true,
      data: health.indexes
    });
  } catch (error) {
    console.error('Error fetching index health:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch index health',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/connectors/:id/test
 * Test a specific connector
 */
router.post('/connectors/:id/test', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await healthMonitor.testConnector(id);
    
    res.json({
      success: result.success,
      message: result.message,
      data: result
    });
  } catch (error) {
    console.error('Error testing connector:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to test connector',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/connectors/:id/restart
 * Restart a specific connector
 */
router.post('/connectors/:id/restart', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await healthMonitor.restartConnector(id);
    
    // Clear cache after restart attempt
    healthMonitor.clearCache();
    
    res.json({
      success: result.success,
      message: result.message,
      data: result
    });
  } catch (error) {
    console.error('Error restarting connector:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to restart connector',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/models/:id/reload
 * Reload a specific model
 */
router.post('/models/:id/reload', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await healthMonitor.reloadModel(id);
    
    // Clear cache after reload
    healthMonitor.clearCache();
    
    res.json({
      success: result.success,
      message: result.message,
      data: result
    });
  } catch (error) {
    console.error('Error reloading model:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reload model',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/indexes/:id/rebuild
 * Rebuild a specific index
 */
router.post('/indexes/:id/rebuild', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await healthMonitor.rebuildIndex(id);
    
    // Clear cache after rebuild
    healthMonitor.clearCache();
    
    res.json({
      success: result.success,
      message: result.message,
      data: result
    });
  } catch (error) {
    console.error('Error rebuilding index:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to rebuild index',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/health/refresh
 * Force refresh health data (clear cache)
 */
router.post('/health/refresh', async (req, res) => {
  try {
    healthMonitor.clearCache();
    const health = await healthMonitor.getSystemHealth();
    
    res.json({
      success: true,
      message: 'Health data refreshed',
      data: health
    });
  } catch (error) {
    console.error('Error refreshing health data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh health data',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/activities
 * Get recent activities
 */
router.get('/activities', async (req, res) => {
  try {
    const { limit = 50, type } = req.query;
    const activityLogger = (await import('../services/activityLogger.js')).default;
    
    const activities = await activityLogger.getRecent(parseInt(limit), type);
    
    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch activities',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/test-activity
 * Add a test activity (for testing purposes)
 */
router.post('/test-activity', async (req, res) => {
  try {
    const activityLogger = (await import('../services/activityLogger.js')).default;
    
    await activityLogger.log({
      type: 'source_added',
      message: `Added source "test-documents" (10 files)`,
      user: req.user.username,
      userId: req.user.id
    });
    
    res.json({
      success: true,
      message: 'Test activity added'
    });
  } catch (error) {
    console.error('Error adding test activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add test activity',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/stats
 * Get quick statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const activityLogger = (await import('../services/activityLogger.js')).default;
    const Activity = (await import('../models/Activity.js')).default;
    const User = (await import('../models/User.js')).default;
    
    // Get total events
    const totalEvents = await Activity.countDocuments();
    
    // Get unique users count
    const uniqueUsers = await User.countDocuments();
    
    // Get recent login activities to count active users
    const recentLogins = await Activity.find({
      type: 'user_login',
      timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    }).distinct('user');
    
    const activeUsers = recentLogins.length;
    
    res.json({
      success: true,
      data: {
        totalEvents,
        uniqueUsers,
        activeUsers,
        systemUptime: process.uptime ? `${Math.floor(process.uptime() / 3600)}h ${Math.floor((process.uptime() % 3600) / 60)}m` : 'N/A'
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch stats',
      error: error.message
    });
  }
});

export default router;
