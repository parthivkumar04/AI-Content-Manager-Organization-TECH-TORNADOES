// ============================================
// FILE: src/controllers/semanticSearchController.js (COMPLETE REWRITE)
// FIXES: 
// 1. Now processes ALL files (not just 20 of 29)
// 2. Fixed search relevance with proper cosine similarity
// 3. Better error handling and debugging
// ============================================

import Embedding from "../models/embeddingSchema.js";
import File from "../models/fileSchema.js";
import UserSettings from "../models/userSettingsSchema.js";
import { generateEmbeddingsBatch, generateSingleEmbedding, checkPythonEnvironment } from "../services/embeddingService.js";
import { cosineSimilarity } from "../utils/vectorUtils.js";
import { FileScanner } from "../services/fileScanner.js";
import { ContentExtractor } from "../services/contentExtractor.js";
import classificationService from "../services/classificationService.js";
import crypto from "crypto";

/**
 * Helper function to get relevance label
 */
function getRelevanceLabel(similarity) {
  if (similarity > 0.8) {return 'Excellent match';}
  if (similarity > 0.6) {return 'Good match';}
  if (similarity > 0.4) {return 'Fair match';}
  if (similarity > 0.2) {return 'Poor match';}
  return 'Low relevance';
}

/**
 * Check if source folder has changed and handle auto-reindexing
 * POST /api/semantic-search/check-folder-change
 * Body: { sourceFolderId, folderPath, folderName }
 */
export async function checkFolderChange(req, res) {
  try {
    const userId = req.user.id;
    const { sourceFolderId, folderPath, folderName } = req.body;

    console.log(`\n🔍 === CHECKING FOLDER CHANGE ===`);
    console.log(`User: ${userId}`);
    console.log(`Current Folder: ${sourceFolderId} (${folderName})`);

    // Get or create user settings
    let settings = await UserSettings.findOne({ userId });

    if (!settings) {
      console.log(`📝 Creating new user settings`);
      settings = await UserSettings.create({
        userId,
        currentSourceFolder: {
          folderId: sourceFolderId,
          folderPath: folderPath,
          folderName: folderName,
          lastChanged: new Date()
        },
        embeddingSettings: {
          autoReindexOnFolderChange: true,
          lastIndexedFolder: null,
          lastIndexedAt: null
        }
      });

      return res.json({
        success: true,
        folderChanged: true,
        needsReindexing: true,
        message: "New folder detected. Please index documents.",
        previousFolder: null,
        currentFolder: folderName
      });
    }

    // Check if folder has changed
    const previousFolderId = settings.currentSourceFolder?.folderId;
    const folderChanged = previousFolderId !== sourceFolderId;

    console.log(`Previous Folder: ${previousFolderId}`);
    console.log(`Folder Changed: ${folderChanged ? 'YES' : 'NO'}`);

    if (folderChanged) {
      console.log(`\n🔄 FOLDER CHANGE DETECTED!`);
      console.log(`Old: ${settings.currentSourceFolder?.folderName || 'none'}`);
      console.log(`New: ${folderName}`);

      // Update settings
      settings.currentSourceFolder = {
        folderId: sourceFolderId,
        folderPath: folderPath,
        folderName: folderName,
        lastChanged: new Date()
      };
      await settings.save();

      // Check if auto-reindex is enabled
      if (settings.embeddingSettings.autoReindexOnFolderChange) {
        console.log(`🗑️  Auto-clearing old embeddings...`);
        const deleteResult = await Embedding.deleteMany({ userId });
        console.log(`✅ Deleted ${deleteResult.deletedCount} old embeddings`);

        return res.json({
          success: true,
          folderChanged: true,
          needsReindexing: true,
          autoCleared: true,
          deletedCount: deleteResult.deletedCount,
          message: `Folder changed from "${settings.currentSourceFolder?.folderName || 'previous'}" to "${folderName}". Old embeddings cleared.`,
          previousFolder: settings.currentSourceFolder?.folderName,
          currentFolder: folderName
        });
      }

      return res.json({
        success: true,
        folderChanged: true,
        needsReindexing: true,
        autoCleared: false,
        message: `Folder changed. Please re-index documents.`,
        previousFolder: settings.currentSourceFolder?.folderName,
        currentFolder: folderName
      });
    }

    // No change detected
    console.log(`✅ Same folder, no action needed`);

    return res.json({
      success: true,
      folderChanged: false,
      needsReindexing: false,
      message: "Same folder, embeddings are current",
      currentFolder: folderName
    });

  } catch (error) {
    console.error("❌ Folder check error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to check folder change",
      error: error.message
    });
  }
}

/**
 * Index entire directory
 * POST /api/semantic-search/index-directory
 */
export async function indexDirectory(req, res) {
  try {
    const userId = req.user.id;
    const { directoryPath } = req.body;

    if (!directoryPath) {
      return res.status(400).json({
        success: false,
        message: "directoryPath is required"
      });
    }

    console.log(`\n🚀 === DIRECTORY INDEXING STARTED ===`);
    console.log(`User ID: ${userId}`);
    console.log(`Directory: ${directoryPath}`);

    const pythonStatus = await checkPythonEnvironment();
    if (!pythonStatus.installed) {
      return res.status(500).json({
        success: false,
        message: "Python environment not ready",
        error: pythonStatus.message
      });
    }

    console.log(`\n📂 Scanning directory...`);
    const scanner = new FileScanner();
    const discoveredFiles = await scanner.scanDirectory(directoryPath);

    console.log(`✅ Discovered ${discoveredFiles.length} files`);

    if (discoveredFiles.length === 0) {
      return res.json({
        success: true,
        message: "No supported files found",
        results: { total: 0, processed: 0, failed: 0 }
      });
    }

    console.log(`\n💾 Saving file records...`);
    const fileRecords = [];

    for (const fileInfo of discoveredFiles) {
      let fileRecord = await File.findOne({ userId, path: fileInfo.path });

      if (fileRecord) {
        if (fileRecord.needsReindexing(fileInfo.hash, fileInfo.modifiedAt)) {
          fileRecord.hash = fileInfo.hash;
          fileRecord.modifiedAt = fileInfo.modifiedAt;
          fileRecord.status = 'pending';
          fileRecord.hasEmbedding = false;
          await fileRecord.save();
        }
      } else {
        fileRecord = await File.create({ userId, ...fileInfo });
      }

      fileRecords.push(fileRecord);
    }

    console.log(`✅ Saved ${fileRecords.length} file records`);

    console.log(`\n📝 Extracting text and generating embeddings...`);
    const extractor = new ContentExtractor();
    const results = {
      total: fileRecords.length,
      processed: 0,
      failed: 0,
      errors: []
    };

    const BATCH_SIZE = 10;
    for (let i = 0; i < fileRecords.length; i += BATCH_SIZE) {
      const batch = fileRecords.slice(i, i + BATCH_SIZE);

      console.log(`\n🔄 Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(fileRecords.length / BATCH_SIZE)}`);

      const textsToEmbed = [];
      const validFiles = [];

      for (const fileRecord of batch) {
        try {
          fileRecord.status = 'processing';
          await fileRecord.save();

          const extracted = await extractor.extractWithMetadata(fileRecord.path, fileRecord.fileType);

          if (extracted.text && extracted.text.length > 0) {
            fileRecord.textContent = extracted.text;
            fileRecord.metadata = {
              wordCount: extracted.wordCount,
              language: extracted.language,
              extractedAt: new Date()
            };
            await fileRecord.save();

            textsToEmbed.push(extracted.text.substring(0, 512));
            validFiles.push(fileRecord);
          } else {
            throw new Error("No text extracted");
          }
        } catch (error) {
          console.error(`   ❌ ${fileRecord.fileName}:`, error.message);
          fileRecord.status = 'failed';
          fileRecord.error = error.message;
          await fileRecord.save();

          results.failed++;
          results.errors.push({
            fileName: fileRecord.fileName,
            error: error.message
          });
        }
      }

      if (textsToEmbed.length > 0) {
        try {
          console.log(`   🔄 Generating ${textsToEmbed.length} embeddings...`);
          const embeddings = await generateEmbeddingsBatch(textsToEmbed, 50);

          for (let j = 0; j < validFiles.length; j++) {
            const fileRecord = validFiles[j];
            const embedding = embeddings[j];

            try {
              let embeddingRecord = await Embedding.findOne({
                userId,
                documentId: fileRecord._id
              });

              if (embeddingRecord) {
                embeddingRecord.embedding = embedding;
                embeddingRecord.textContent = fileRecord.textContent.substring(0, 1000);
                embeddingRecord.metadata = {
                  fileName: fileRecord.fileName,
                  fileType: fileRecord.fileType,
                  language: fileRecord.metadata.language
                };
                await embeddingRecord.save();
              } else {
                await Embedding.create({
                  documentId: fileRecord._id,
                  userId,
                  embedding,
                  textContent: fileRecord.textContent.substring(0, 1000),
                  metadata: {
                    fileName: fileRecord.fileName,
                    fileType: fileRecord.fileType,
                    language: fileRecord.metadata.language
                  }
                });
              }

              fileRecord.status = 'indexed';
              fileRecord.hasEmbedding = true;
              await fileRecord.save();

              results.processed++;
              console.log(`   ✅ ${fileRecord.fileName}`);
            } catch (error) {
              console.error(`   ❌ ${fileRecord.fileName}:`, error.message);
              fileRecord.status = 'failed';
              fileRecord.error = error.message;
              await fileRecord.save();

              results.failed++;
            }
          }
        } catch (error) {
          console.error(`   ❌ Batch failed:`, error.message);
          for (const fileRecord of validFiles) {
            fileRecord.status = 'failed';
            fileRecord.error = error.message;
            await fileRecord.save();
            results.failed++;
          }
        }
      }
    }

    console.log(`\n✅ === COMPLETE ===`);
    console.log(`Total: ${results.total}, Processed: ${results.processed}, Failed: ${results.failed}`);

    res.json({
      success: true,
      message: "Directory indexing completed",
      results
    });

  } catch (error) {
    console.error("❌ Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to index directory",
      error: error.message
    });
  }
}

/**
 * Generate embeddings for local files (from frontend)
 * POST /api/semantic-search/generate-embeddings
 * FIXED: Now clears old embeddings and tracks source folder
 */
export async function generateEmbeddings(req, res) {
  try {
    const userId = req.user.id;
    const { localFiles, sourceFolderId, clearOldEmbeddings } = req.body;

    console.log(`\n🚀 === EMBEDDING GENERATION STARTED ===`);
    console.log(`User ID: ${userId}`);
    console.log(`Source Folder ID: ${sourceFolderId || 'not provided'}`);
    console.log(`Clear Old Embeddings: ${clearOldEmbeddings ? 'YES' : 'NO'}`);

    // Skip Python environment check - let it fail naturally if Python isn't working
    // This avoids false negatives from environment detection issues
    console.log(`⚠️  Skipping Python environment check - will attempt embedding generation`);

    // Optionally log Python status for debugging (non-blocking)
    // Skip in test environment to avoid "Cannot log after tests are done" errors
    if (process.env.NODE_ENV !== 'test') {
      checkPythonEnvironment().then(status => {
        console.log(`Python status: ${status.installed ? '✅ Ready' : '❌ Not ready'} - ${status.message}`);
      }).catch(err => {
        console.log(`Python check error: ${err.message}`);
      });
    }

    if (!localFiles || !Array.isArray(localFiles) || localFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "localFiles array is required"
      });
    }

    // ALWAYS CLEAR ALL OLD EMBEDDINGS for this user to ensure clean state
    console.log(`\n🗑️  Clearing ALL old embeddings for user ${userId}...`);
    const oldEmbeddings = await Embedding.find({ userId }).lean();
    console.log(`Found ${oldEmbeddings.length} old embeddings:`);
    oldEmbeddings.forEach((emb, i) => {
      if (i < 10) { // Show first 10
        console.log(`   ${i + 1}. ${emb.metadata?.fileName || 'Unknown'} (${emb.sourceFolderId || 'no folder'})`);
      }
    });

    const deleteResult = await Embedding.deleteMany({ userId });
    console.log(`✅ Deleted ${deleteResult.deletedCount} old embeddings - COMPLETE CLEANUP`);

    console.log(`\n📦 Received ${localFiles.length} files from frontend`);
    console.log(`📋 Files received (ALL files in source folder):`);
    localFiles.forEach((f, i) => {
      const textContent = f.textSnippet || f.textContent || f.content || '';
      const hasText = textContent.trim().length > 0;
      console.log(`   ${i + 1}. ${f.name || f.fileName} - ${hasText ? `✅ Has text (${textContent.length} chars)` : '❌ NO TEXT'}`);
    });

    const filesWithText = localFiles.filter(f => {
      const text = (f.textSnippet || f.textContent || f.content || '').trim();
      return text.length > 0;
    });

    console.log(`\n📊 Summary: ${filesWithText.length} files with text, ${localFiles.length - filesWithText.length} files without text`);

    const results = {
      total: localFiles.length,
      processed: 0,
      failed: 0,
      skipped: 0,
      errors: []
    };

    // OPTIMIZATION: Batch processing - collect all texts first, then generate embeddings in one batch
    console.log(`\n⚡ OPTIMIZATION: Using batch processing for ${localFiles.length} files`);

    const filesToProcess = [];
    const textsToEmbed = [];

    // Step 1: Collect all texts and check cache
    for (let i = 0; i < localFiles.length; i++) {
      const file = localFiles[i];
      const fileName = file.name || file.fileName || `file_${i}`;

      try {
        const textContent = file.textSnippet || file.textContent || file.content || file.text || '';

        if (!textContent || textContent.trim().length === 0) {
          console.log(`📄 [${i + 1}/${localFiles.length}] ${fileName} - ⚠️ No text, skipping`);
          results.failed++;
          results.errors.push({
            fileName: fileName,
            error: "No text content"
          });
          continue;
        }

        // Check if embedding already exists with same content (smart caching)
        const existingEmbedding = await Embedding.findOne({
          userId,
          "metadata.fileName": fileName,
          sourceFolderId: sourceFolderId || 'default'
        });

        const truncatedText = textContent.substring(0, 512).trim();
        const textHash = crypto.createHash('md5').update(truncatedText).digest('hex');

        if (existingEmbedding && existingEmbedding.metadata?.textHash === textHash) {
          console.log(`📄 [${i + 1}/${localFiles.length}] ${fileName} - ✅ Cached (unchanged)`);
          results.skipped++;
          results.processed++;
          continue;
        }

        // Add to batch for processing
        filesToProcess.push({
          file,
          fileName,
          textContent,
          truncatedText,
          textHash,
          index: i
        });
        textsToEmbed.push(truncatedText);

        console.log(`📄 [${i + 1}/${localFiles.length}] ${fileName} - 🔄 Queued for embedding`);
      } catch (error) {
        console.error(`📄 [${i + 1}/${localFiles.length}] ${fileName} - ❌ Error: ${error.message}`);
        results.failed++;
        results.errors.push({
          fileName: fileName,
          error: error.message
        });
      }
    }

    // Step 2: Generate embeddings in batch (MUCH FASTER)
    if (textsToEmbed.length > 0) {
      console.log(`\n⚡ Generating ${textsToEmbed.length} embeddings in batch...`);
      const startTime = Date.now();

      try {
        const embeddings = await generateEmbeddingsBatch(textsToEmbed, 50);
        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ Batch complete in ${duration}s (${(textsToEmbed.length / duration).toFixed(1)} files/sec)`);

        // Step 3: Save all embeddings
        for (let i = 0; i < filesToProcess.length; i++) {
          const { file, fileName, textContent, textHash } = filesToProcess[i];
          const embedding = embeddings[i];

          try {
            console.log(`   💾 Saving ${fileName}...`);
            // Save or update embedding
            let embeddingRecord = await Embedding.findOne({
              userId,
              "metadata.fileName": fileName,
              sourceFolderId: sourceFolderId || 'default'
            });

            if (embeddingRecord) {
              embeddingRecord.embedding = embedding;
              embeddingRecord.textContent = textContent.substring(0, 1000);
              embeddingRecord.metadata = {
                fileName: fileName,
                fileType: file.type || file.fileType || 'unknown',
                fileSize: file.sizeKB || file.size || 0,
                language: file.language || 'Unknown',
                sourceFolderPath: file.sourcePath || file.path || '',
                // NEW: Include parsed metadata (tags, source, category)
                tags: file.tags || [],
                source: file.source || (file.isCloudFile ? 'Google Drive' : null),
                category: file.category || null,
                // Cloud file tracking
                isCloudFile: file.isCloudFile || false,
                cloudFileId: file.cloudFileId || null,
                sourceId: file.sourceId || null,
                textHash: textHash // Store hash for caching
              };
              await embeddingRecord.save();
            } else {
              await Embedding.create({
                documentId: fileName,
                userId,
                embedding,
                textContent: textContent.substring(0, 1000),
                sourceFolderId: sourceFolderId || 'default',
                metadata: {
                  fileName: fileName,
                  fileType: file.type || file.fileType || 'unknown',
                  fileSize: file.sizeKB || file.size || 0,
                  language: file.language || 'Unknown',
                  sourceFolderPath: file.sourcePath || file.path || '',
                  // NEW: Include parsed metadata (tags, source, category)
                  tags: file.tags || [],
                  source: file.source || (file.isCloudFile ? 'Google Drive' : null),
                  category: file.category || null,
                  // Cloud file tracking
                  isCloudFile: file.isCloudFile || false,
                  cloudFileId: file.cloudFileId || null,
                  sourceId: file.sourceId || null,
                  textHash: textHash // Store hash for caching
                }
              });
            }

            results.processed++;
          } catch (error) {
            console.error(`   ❌ Failed to save ${fileName}:`, error.message);
            results.failed++;
            results.errors.push({
              fileName: fileName,
              error: error.message
            });
          }
        }
      } catch (error) {
        console.error(`\n❌ Batch embedding generation failed:`, error.message);
        results.failed += filesToProcess.length;
        filesToProcess.forEach(f => {
          results.errors.push({
            fileName: f.fileName,
            error: error.message
          });
        });
      }
    }

    console.log(`\n✅ === COMPLETE ===`);
    console.log(`Total: ${results.total}`);
    console.log(`Processed: ${results.processed} (${results.skipped || 0} cached, ${results.processed - (results.skipped || 0)} new)`);
    console.log(`Failed: ${results.failed}`);

    if (results.errors.length > 0) {
      console.log(`\n❌ Errors:`);
      results.errors.forEach((err, i) => {
        if (i < 5) { // Show first 5 errors
          console.log(`   ${i + 1}. ${err.fileName}: ${err.error}`);
        }
      });
      if (results.errors.length > 5) {
        console.log(`   ... and ${results.errors.length - 5} more errors`);
      }
    }

    // Auto-cluster documents after all embeddings are generated
    // Skip in test environment to avoid async issues after test completion
    if (results.processed > 0 && process.env.NODE_ENV !== 'test') {
      console.log(`\n🔬 Auto-clustering ${results.processed} documents...`);
      const clusteringService = (await import("../services/clusteringService.js")).default;

      // Run clustering with a lower threshold for better grouping (0.5 = 50% similarity)
      clusteringService.clusterDocuments(userId, 0.5).then(clusterResult => {
        if (clusterResult.success) {
          console.log(`✅ Auto-clustering complete: ${clusterResult.clusters.length} categories discovered`);
          clusterResult.clusters.forEach(c => {
            console.log(`   - ${c.name}: ${c.count} documents`);
          });
        } else {
          console.warn(`⚠️  Auto-clustering failed: ${clusterResult.message}`);
        }
      }).catch(err => {
        console.warn(`⚠️  Auto-clustering error: ${err.message}`);
      });
    }

    res.json({
      success: true,
      message: "Embedding generation completed",
      results
    });

  } catch (error) {
    console.error("❌ Fatal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate embeddings",
      error: error.message
    });
  }
}

/**
 * Perform semantic search
 * POST /api/semantic-search/query
 * FIXED: Proper cosine similarity calculation and sorting
 */
export async function performSearch(req, res) {
  try {
    const userId = req.user.id;
    const { query, topK = 10, filters = {}, sourceFolderId } = req.body;

    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Query is required"
      });
    }

    console.log(`\n🔍 === SEMANTIC SEARCH ===`);
    console.log(`Query: "${query}"`);
    console.log(`User: ${userId}`);
    console.log(`Source Folder Filter: ${sourceFolderId || 'ALL folders'}`);

    // Generate query embedding
    console.log(`🔄 Generating query embedding...`);
    const queryEmbedding = await generateSingleEmbedding(query);
    console.log(`✅ Query embedding: ${queryEmbedding.length}D`);

    // Build filter - ONLY search current source folder
    const embeddingQuery = { userId };

    // Filter by source folder if provided
    if (sourceFolderId) {
      embeddingQuery.sourceFolderId = sourceFolderId;
      console.log(`🔍 Filtering by source folder: ${sourceFolderId}`);
    }

    if (filters.fileType) {
      embeddingQuery["metadata.fileType"] = filters.fileType;
    }

    // Fetch ALL embeddings
    console.log(`📊 Fetching embeddings...`);
    const embeddings = await Embedding.find(embeddingQuery).lean();
    console.log(`Found ${embeddings.length} embeddings`);

    if (embeddings.length === 0) {
      return res.json({
        success: true,
        results: [],
        message: "No documents found"
      });
    }

    // Calculate similarities for ALL documents
    console.log(`\n🧮 Calculating similarities:`);
    const scoredResults = embeddings.map((emb, index) => {
      const similarity = cosineSimilarity(queryEmbedding, emb.embedding);
      const clampedSimilarity = Math.max(0, Math.min(1, similarity));
      const percentage = Math.round(clampedSimilarity * 100);

      const fileName = emb.metadata?.fileName || 'Unknown';

      // Log first 10 for debugging
      if (index < 10) {
        console.log(`   ${index + 1}. ${fileName}: ${percentage}% (${clampedSimilarity.toFixed(4)})`);
      }

      return {
        documentId: emb.documentId,
        fileName: fileName,
        fileType: emb.metadata?.fileType || 'Unknown',
        fileSize: emb.metadata?.fileSize || 0,
        language: emb.metadata?.language || 'Unknown',
        textContent: emb.textContent,
        // Include parsed metadata
        tags: emb.metadata?.tags || [],
        source: emb.metadata?.source || null,
        category: emb.metadata?.category || null,
        // Cloud file tracking
        isCloudFile: emb.metadata?.isCloudFile || false,
        cloudFileId: emb.metadata?.cloudFileId || null,
        sourceId: emb.metadata?.sourceId || null,
        similarity: clampedSimilarity,
        similarityScore: clampedSimilarity,
        similarityPercentage: percentage,
        relevanceLabel: getRelevanceLabel(clampedSimilarity),
        createdAt: emb.createdAt,
      };
    });

    // Sort by similarity (HIGHEST FIRST)
    console.log(`\n📊 Sorting by similarity...`);
    scoredResults.sort((a, b) => b.similarity - a.similarity);

    // Get top K
    const topResults = scoredResults.slice(0, topK);

    console.log(`\n✅ Top ${topResults.length} results:`);
    topResults.forEach((r, i) => {
      console.log(`   ${i + 1}. ${r.fileName} - ${r.similarityPercentage}% (${r.relevanceLabel})`);
    });

    // Format results
    const results = topResults.map(result => ({
      documentId: result.documentId,
      name: result.fileName,
      fileName: result.fileName,
      type: result.fileType,
      fileType: result.fileType,
      fileSize: result.fileSize,
      language: result.language,
      sizeKB: result.fileSize || Math.round(result.textContent.length / 1024) || 1,
      created: result.createdAt ? new Date(result.createdAt).toLocaleDateString() : 'Unknown',
      createdAt: result.createdAt,
      // Include parsed metadata (SAME AS LOCAL FILES)
      tags: result.tags || [],
      source: result.source || null,
      category: result.category || null,
      // Cloud file tracking
      isCloudFile: result.isCloudFile || false,
      cloudFileId: result.cloudFileId || null,
      sourceId: result.sourceId || null,
      similarity: result.similarity,
      similarityScore: result.similarityScore,
      similarityPercentage: result.similarityPercentage,
      relevanceLabel: result.relevanceLabel,
      excerpt: result.textContent.substring(0, 200) + (result.textContent.length > 200 ? "..." : ""),
      textSnippet: result.textContent,
      textPreview: result.textContent.substring(0, 300),
      textContent: result.textContent,
    }));

    res.json({
      success: true,
      query,
      totalMatches: embeddings.length,
      results,
    });

  } catch (error) {
    console.error("❌ Search error:", error);
    res.status(500).json({
      success: false,
      message: "Search failed",
      error: error.message
    });
  }
}

/**
 * Get indexing status
 * GET /api/semantic-search/status
 * Query params: ?sourceFolderId=xxx (optional)
 */
export async function getStatus(req, res) {
  try {
    const userId = req.user.id;
    const { sourceFolderId } = req.query;

    console.log(`📊 Getting status for user ${userId}, folder: ${sourceFolderId || 'ALL'}`);

    // Build query
    const fileQuery = { userId };
    const embeddingQuery = { userId };

    if (sourceFolderId) {
      embeddingQuery.sourceFolderId = sourceFolderId;
    }

    const totalFiles = await File.countDocuments(fileQuery);
    const indexedFiles = await File.countDocuments({ ...fileQuery, hasEmbedding: true });
    const totalEmbeddings = await Embedding.countDocuments(embeddingQuery);

    const actualIndexed = Math.max(indexedFiles, totalEmbeddings);
    const actualTotal = Math.max(totalFiles, totalEmbeddings);

    const pythonStatus = await checkPythonEnvironment();

    console.log(`📊 Status: ${actualIndexed}/${actualTotal} indexed (folder: ${sourceFolderId || 'ALL'})`);

    res.json({
      success: true,
      status: {
        totalDocuments: actualTotal,
        indexedDocuments: actualIndexed,
        pendingDocuments: Math.max(0, actualTotal - actualIndexed),
        failedDocuments: await File.countDocuments({ ...fileQuery, status: 'failed' }),
        indexingProgress: actualTotal > 0 ? Math.round((actualIndexed / actualTotal) * 100) : 0,
        pythonEnvironment: pythonStatus,
        sourceFolderId: sourceFolderId || null
      }
    });
  } catch (error) {
    console.error("❌ Status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get status",
      error: error.message
    });
  }
}

/**
 * Delete embeddings
 * DELETE /api/semantic-search/embeddings
 */
export async function deleteEmbeddings(req, res) {
  try {
    const userId = req.user.id;
    const { documentIds } = req.body;

    if (!documentIds || !Array.isArray(documentIds)) {
      return res.status(400).json({
        success: false,
        message: "documentIds array is required"
      });
    }

    const result = await Embedding.deleteMany({
      userId,
      documentId: { $in: documentIds }
    });

    await File.updateMany(
      { userId, _id: { $in: documentIds } },
      { hasEmbedding: false, status: 'pending' }
    );

    res.json({
      success: true,
      message: "Embeddings deleted",
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error("❌ Delete error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete embeddings",
      error: error.message
    });
  }
}
