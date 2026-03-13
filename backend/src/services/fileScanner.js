// ============================================
// FILE: src/services/fileScanner.js (CREATE NEW)
// Purpose: Recursively scan directories and discover ALL files
// ============================================

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

export class FileScanner {
  constructor(options = {}) {
    this.visitedPaths = new Set();
    this.supportedTypes = options.supportedTypes || ['.txt', '.md', '.pdf', '.docx', '.html', '.json'];
    this.maxFileSize = options.maxFileSize || 50 * 1024 * 1024; // 50MB default
    this.followSymlinks = options.followSymlinks || false;
  }

  /**
   * Scan directory recursively and return ALL files
   * @param {string} dirPath - Directory to scan
   * @param {function} progressCallback - Called with progress updates
   * @returns {Promise<Array>} Array of file info objects
   */
  async scanDirectory(dirPath, progressCallback = null) {
    const results = [];
    let scannedCount = 0;
    
    try {
      // Resolve real path to handle symlinks
      const realPath = await fs.realpath(dirPath);
      
      // Prevent circular references
      if (this.visitedPaths.has(realPath)) {
        console.warn(`⚠️  Skipping already visited path: ${realPath}`);
        return results;
      }
      
      this.visitedPaths.add(realPath);
      
      // Read directory entries
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        try {
          // Skip hidden files and directories
          if (entry.name.startsWith('.')) {
            continue;
          }
          
          // Skip node_modules and common build directories
          if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') {
            continue;
          }
          
          // Handle symlinks
          if (entry.isSymbolicLink()) {
            if (!this.followSymlinks) {
              console.log(`Skipping symlink: ${fullPath}`);
              continue;
            }
            
            const linkTarget = await fs.readlink(fullPath);
            const resolvedPath = path.resolve(path.dirname(fullPath), linkTarget);
            
            // Check for circular symlinks
            if (this.visitedPaths.has(resolvedPath)) {
              console.warn(`⚠️  Skipping circular symlink: ${fullPath} -> ${resolvedPath}`);
              continue;
            }
          }
          
          // Recursively scan subdirectories
          if (entry.isDirectory()) {
            const subResults = await this.scanDirectory(fullPath, progressCallback);
            results.push(...subResults);
          } 
          // Process files
          else if (entry.isFile()) {
            const fileInfo = await this.getFileInfo(fullPath);
            
            if (this.isSupported(fileInfo)) {
              results.push(fileInfo);
              scannedCount++;
              
              // Report progress every 10 files
              if (progressCallback && scannedCount % 10 === 0) {
                progressCallback({
                  phase: 'scanning',
                  scannedFiles: scannedCount,
                  currentFile: fileInfo.fileName
                });
              }
            }
          }
        } catch (error) {
          console.error(`Error processing ${fullPath}:`, error.message);
          // Continue with other files even if one fails
        }
      }
    } catch (error) {
      console.error(`Error reading directory ${dirPath}:`, error.message);
    }
    
    return results;
  }

  /**
   * Get file information including hash
   * @param {string} filePath - Path to file
   * @returns {Promise<Object>} File info object
   */
  async getFileInfo(filePath) {
    const stats = await fs.stat(filePath);
    const hash = await this.calculateFileHash(filePath);
    
    return {
      path: filePath,
      fileName: path.basename(filePath),
      fileType: path.extname(filePath).toLowerCase(),
      size: stats.size,
      modifiedAt: stats.mtime,
      hash: hash,
      status: 'pending'
    };
  }

  /**
   * Calculate SHA256 hash of file content
   * @param {string} filePath - Path to file
   * @returns {Promise<string>} Hash string
   */
  async calculateFileHash(filePath) {
    try {
      const content = await fs.readFile(filePath);
      return crypto.createHash('sha256').update(content).digest('hex');
    } catch (error) {
      console.error(`Error calculating hash for ${filePath}:`, error.message);
      return null;
    }
  }

  /**
   * Check if file is supported and within size limits
   * @param {Object} fileInfo - File info object
   * @returns {boolean} True if file should be processed
   */
  isSupported(fileInfo) {
    // Check file type
    if (!this.supportedTypes.includes(fileInfo.fileType)) {
      return false;
    }
    
    // Check file size
    if (fileInfo.size > this.maxFileSize) {
      console.warn(`File too large: ${fileInfo.path} (${fileInfo.size} bytes)`);
      return false;
    }
    
    // Check if file has valid hash
    if (!fileInfo.hash) {
      return false;
    }
    
    return true;
  }

  /**
   * Reset visited paths (call between scans)
   */
  reset() {
    this.visitedPaths.clear();
  }
}
