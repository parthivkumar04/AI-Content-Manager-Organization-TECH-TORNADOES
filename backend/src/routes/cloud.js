import express from 'express';
import CloudSource from '../models/CloudSource.js';
import {
  getAuthUrl,
  getTokensFromCode,
  listDriveFiles,
  getFileContent,
  getFileMetadata,
  getAllFilesRecursive,
} from '../services/googleDrive.js';
import { snapshotSync } from '../services/cloudSync.js';
import CloudFile from '../models/CloudFile.js';

const router = express.Router();

// Utility: consistent error response
function errorResponse(res, statusCode, message, error = null) {
  console.error(`[Cloud Error] ${message}:`, error);
  return res.status(statusCode).json({
    success: false,
    message,
    error: error?.message || String(error)
  });
}

// Get Google OAuth URL
router.get('/google/auth-url', (req, res) => {
  try {
    const authUrl = getAuthUrl();
    res.json({ success: true, authUrl });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to generate auth URL', error);
  }
});

// Google OAuth callback
router.get('/google/callback', async (req, res) => {
  const { code } = req.query;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  if (!code) {
    return res.redirect(`${frontendUrl}/sources?google_auth=error&message=No+code`);
  }

  try {
    const tokens = await getTokensFromCode(code);
    const params = new URLSearchParams({
      google_auth: 'success',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || '',
    });
    res.redirect(`${frontendUrl}/sources?${params}`);
  } catch (error) {
    console.error('[OAuth] Callback error:', error);
    res.redirect(`${frontendUrl}/sources?google_auth=error&message=${encodeURIComponent(error.message)}`);
  }
});

// Create cloud source connection
router.post('/sources', async (req, res) => {
  console.log('[Cloud] 📡 Create source request received');
  const { userId, accessToken, refreshToken } = req.body;

  if (!userId || !accessToken) {
    console.log('[Cloud] ❌ Missing userId or accessToken');
    return errorResponse(res, 400, 'Missing userId or accessToken');
  }

  try {
    const cloudSource = new CloudSource({
      userId: String(userId),
      accessToken,
      refreshToken,
    });

    await cloudSource.save();
    console.log(`[Cloud] ✅ Created source ${cloudSource._id} for user ${userId}`);
    
    // Log the activity
    try {
      const activityLogger = (await import('../services/activityLogger.js')).default;
      await activityLogger.log({
        type: 'source_added',
        message: `Added cloud source (Google Drive)`,
        user: userId,
        userId: userId,
        metadata: { sourceId: cloudSource._id }
      });
      console.log('[Cloud] 📝 Source creation activity logged');
    } catch (logError) {
      console.error('[Cloud] ❌ Failed to log activity:', logError);
    }
    
    res.status(201).json({ success: true, source: cloudSource });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to create cloud source', error);
  }
});

// Get user's cloud sources
router.get('/sources/:userId', async (req, res) => {
  try {
    const sources = await CloudSource.find({ userId: String(req.params.userId) });
    console.log(`[Cloud] Found ${sources.length} source(s) for user ${req.params.userId}`);
    res.json({ success: true, sources });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to fetch sources', error);
  }
});

// List files/folders in a Drive folder
router.get('/sources/:sourceId/files', async (req, res) => {
  const { sourceId } = req.params;
  const { folderId } = req.query;

  try {
    const source = await CloudSource.findById(sourceId);
    if (!source) {return errorResponse(res, 404, 'Source not found');}

    const files = await listDriveFiles(source.accessToken, source.refreshToken, folderId || source.folderId);
    res.json({ success: true, files });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to list files', error);
  }
});

// Get all files recursively from selected folder (with limit)
router.get('/sources/:sourceId/files/all', async (req, res) => {
  const { sourceId } = req.params;
  const { folderId, limit } = req.query;

  try {
    const source = await CloudSource.findById(sourceId);
    if (!source) {return errorResponse(res, 404, 'Source not found');}

    // Limit to prevent overwhelming the browser
    const maxFiles = limit ? parseInt(limit) : 20;
    const files = await getAllFilesRecursive(source.accessToken, source.refreshToken, folderId || source.folderId, maxFiles);

    // Update file count in database (non-blocking)
    try {
      source.fileCount = files.length;
      await source.save();
    } catch (err) {
      console.warn('Failed to update file count:', err.message);
    }

    res.json({ success: true, files, limited: files.length >= maxFiles });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to get files recursively', error);
  }
});

// Incremental (snapshot) sync: detect new/changed/deleted
router.post('/sources/:sourceId/sync', async (req, res) => {
  const { sourceId } = req.params;
  const { limit, recursive } = req.body || {};
  try {
    const result = await snapshotSync(sourceId, { limit, recursive });
    res.json(result);
  } catch (error) {
    return errorResponse(res, 500, 'Failed to sync source', error);
  }
});

// View stored snapshot for a source (paginated)
router.get('/sources/:sourceId/snapshot', async (req, res) => {
  const { sourceId } = req.params;
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const pageSize = Math.min(Math.max(parseInt(req.query.pageSize || '50', 10), 1), 200);

  try {
    const filter = { sourceId };
    const total = await CloudFile.countDocuments(filter);
    const items = await CloudFile
      .find(filter)
      .sort({ deleted: 1, name: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize);

    res.json({ success: true, page, pageSize, total, items });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to fetch snapshot', error);
  }
});

// Get file content
router.get('/files/:sourceId/:fileId/content', async (req, res) => {
  const { sourceId, fileId } = req.params;

  try {
    const source = await CloudSource.findById(sourceId);
    if (!source) {return errorResponse(res, 404, 'Source not found');}

    const metadata = await getFileMetadata(source.accessToken, source.refreshToken, fileId);
    if (metadata.mimeType) {res.setHeader('Content-Type', metadata.mimeType);}

    const content = await getFileContent(source.accessToken, source.refreshToken, fileId);
    res.send(content);
  } catch (error) {
    return errorResponse(res, 500, 'Failed to get file content', error);
  }
});

// Get file metadata
router.get('/files/:sourceId/:fileId/metadata', async (req, res) => {
  const { sourceId, fileId } = req.params;

  try {
    const source = await CloudSource.findById(sourceId);
    if (!source) {return errorResponse(res, 404, 'Source not found');}

    const metadata = await getFileMetadata(source.accessToken, source.refreshToken, fileId);
    res.json({ success: true, metadata });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to get file metadata', error);
  }
});

// Update cloud source (select folder)
router.patch('/sources/:sourceId', async (req, res) => {
  const { sourceId } = req.params;
  const { folderId, folderName, fileCount } = req.body;

  if (!folderId) {return errorResponse(res, 400, 'folderId required');}

  try {
    const source = await CloudSource.findByIdAndUpdate(
      sourceId,
      { folderId, folderName: folderName || 'Selected Folder', fileCount: fileCount || 0 },
      { new: true }
    );

    if (!source) {return errorResponse(res, 404, 'Source not found');}

    console.log(`[Cloud] Updated source ${sourceId}: folder=${folderId}, name=${folderName}`);
    res.json({ success: true, source });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to update source', error);
  }
});

// Delete cloud source
router.delete('/sources/:sourceId', async (req, res) => {
  console.log('[Cloud] 📡 Delete source request received for:', req.params.sourceId);
  try {
    const source = await CloudSource.findById(req.params.sourceId);
    const sourceName = source?.folderName || 'Cloud source';
    const userId = source?.userId;
    
    await CloudSource.findByIdAndDelete(req.params.sourceId);
    console.log(`[Cloud] ✅ Deleted source ${req.params.sourceId}`);
    
    // Log the activity
    try {
      const activityLogger = (await import('../services/activityLogger.js')).default;
      await activityLogger.log({
        type: 'source_deleted',
        message: `Deleted cloud source "${sourceName}"`,
        user: userId || 'unknown',
        userId: userId,
        metadata: { sourceId: req.params.sourceId }
      });
      console.log('[Cloud] 📝 Source deletion activity logged');
    } catch (logError) {
      console.error('[Cloud] ❌ Failed to log activity:', logError);
    }
    
    res.json({ success: true, message: 'Source deleted' });
  } catch (error) {
    return errorResponse(res, 500, 'Failed to delete source', error);
  }
});

// Debug endpoint (development only)
if (process.env.NODE_ENV !== 'production') {
  router.get('/debug/source/:id', async (req, res) => {
    try {
      const doc = await CloudSource.findById(req.params.id);
      res.json({ success: !!doc, doc });
    } catch (error) {
      return errorResponse(res, 500, 'Debug failed', error);
    }
  });

  router.get('/debug/user/:userId', async (req, res) => {
    try {
      const docs = await CloudSource.find({ userId: String(req.params.userId) });
      res.json({ success: true, count: docs.length, docs });
    } catch (error) {
      return errorResponse(res, 500, 'Debug failed', error);
    }
  });
}

export default router;
