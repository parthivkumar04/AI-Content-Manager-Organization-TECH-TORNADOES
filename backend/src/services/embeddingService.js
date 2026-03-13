// ============================================
// FILE: src/services/embeddingService.js (MODIFIED)
// Changes: Added batch processing support and progress callbacks
// ============================================

import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Generate embeddings for an array of texts (supports batching)
 * MODIFIED: Now supports progress callbacks for batch processing
 * 
 * @param {string[]} texts - Array of text strings to embed
 * @param {function} progressCallback - Optional callback(current, total)
 * @returns {Promise<number[][]>} Array of embedding vectors
 */
export async function generateEmbeddings(texts, progressCallback = null) {
  return new Promise((resolve, reject) => {
    if (!Array.isArray(texts) || texts.length === 0) {
      return reject(new Error("texts must be a non-empty array"));
    }

    // Validate text count
    if (texts.length > 100) {
      return reject(new Error(`Too many texts: ${texts.length}. Maximum is 100 per batch`));
    }

    // Validate and clean text content
    const validTexts = texts.map(text => {
      if (typeof text !== 'string') {
        return String(text);
      }
      return text.trim() || "empty document";
    });

    // Path to Python script
    const pythonScript = path.join(__dirname, "../python/generate_embeddings.py");

    // Try python3 first (common on macOS), then python
    const pythonCmd = process.env.PYTHON_CMD || 'python3';

    console.log(`Using Python command: ${pythonCmd}`);
    console.log(`Python script path: ${pythonScript}`);

    // Spawn Python process with timeout
    // Remove shell: true to properly handle paths with spaces
    const pythonProcess = spawn(pythonCmd, [pythonScript], {
      timeout: 300000, // 5 minute timeout per batch
      env: { ...process.env } // Inherit all environment variables
    });

    let stdout = "";
    let stderr = "";
    let timeoutId = null;

    // Collect stdout data
    pythonProcess.stdout.on("data", (data) => {
      stdout += data.toString();

      // Try to parse progress updates from Python
      if (progressCallback) {
        try {
          const lines = stdout.split('\n');
          for (const line of lines) {
            if (line.includes('"progress":')) {
              const progressData = JSON.parse(line);
              if (progressData.progress) {
                progressCallback(progressData.progress.current, progressData.progress.total);
              }
            }
          }
        } catch (e) {
          // Ignore parsing errors for progress updates
        }
      }
    });

    // Collect stderr data
    pythonProcess.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    // Handle process completion
    pythonProcess.on("close", (code) => {
      if (timeoutId) {clearTimeout(timeoutId);}

      if (code !== 0) {
        console.error("Python process error:", stderr);
        return reject(new Error(`Python process exited with code ${code}: ${stderr}`));
      }

      try {
        // Get the last JSON line (final result)
        const lines = stdout.trim().split('\n');
        const lastLine = lines[lines.length - 1];
        const result = JSON.parse(lastLine);

        if (result.error) {
          return reject(new Error(result.error));
        }

        if (!result.success || !result.embeddings) {
          return reject(new Error("Invalid response from embedding service"));
        }

        resolve(result.embeddings);
      } catch (error) {
        console.error("Failed to parse Python output:", stdout);
        reject(new Error(`Failed to parse embedding response: ${error.message}`));
      }
    });

    // Handle process errors
    pythonProcess.on("error", (error) => {
      if (timeoutId) {clearTimeout(timeoutId);}
      reject(new Error(`Failed to start Python process: ${error.message}`));
    });

    // Add timeout handler
    timeoutId = setTimeout(() => {
      pythonProcess.kill();
      reject(new Error("Embedding generation timed out after 5 minutes"));
    }, 300000);

    // Send input data to Python process
    try {
      const input = JSON.stringify({ texts: validTexts });
      pythonProcess.stdin.write(input);
      pythonProcess.stdin.end();
    } catch (error) {
      if (timeoutId) {clearTimeout(timeoutId);}
      pythonProcess.kill();
      reject(new Error(`Failed to send data to Python process: ${error.message}`));
    }
  });
}

/**
 * Generate a single embedding for one text
 * 
 * @param {string} text - Text string to embed
 * @returns {Promise<number[]>} Embedding vector
 */
export async function generateSingleEmbedding(text) {
  const embeddings = await generateEmbeddings([text]);
  return embeddings[0];
}

/**
 * Generate embeddings in batches with progress tracking
 * NEW: Process large arrays of texts in manageable batches
 * 
 * @param {string[]} texts - Array of text strings
 * @param {number} batchSize - Size of each batch (default 50)
 * @param {function} progressCallback - Called with (processed, total)
 * @returns {Promise<number[][]>} Array of all embeddings
 */
export async function generateEmbeddingsBatch(texts, batchSize = 50, progressCallback = null) {
  const allEmbeddings = [];
  const totalTexts = texts.length;

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchEmbeddings = await generateEmbeddings(batch);
    allEmbeddings.push(...batchEmbeddings);

    if (progressCallback) {
      progressCallback(Math.min(i + batchSize, totalTexts), totalTexts);
    }
  }

  return allEmbeddings;
}

/**
 * Check if Python and required packages are installed
 * 
 * @returns {Promise<{installed: boolean, message: string}>}
 */
export async function checkPythonEnvironment() {
  return new Promise((resolve) => {
    // Try python3 first (common on macOS), then python
    const pythonCommands = ['python3', 'python'];
    let pythonCmd = null;

    const tryNextPython = (index) => {
      if (index >= pythonCommands.length) {
        resolve({
          installed: false,
          message: "Python is not installed or not in PATH",
        });
        return;
      }

      const cmd = pythonCommands[index];
      const pythonProcess = spawn(cmd, ["--version"]);

      pythonProcess.on("close", (code) => {
        if (code !== 0) {
          // Try next command
          tryNextPython(index + 1);
        } else {
          // Found working python command
          pythonCmd = cmd;

          // Check if sentence-transformers is installed
          const pipProcess = spawn(cmd, ["-c", "import sentence_transformers"]);

          pipProcess.on("close", (pipCode) => {
            if (pipCode !== 0) {
              resolve({
                installed: false,
                message: "Python is installed but sentence-transformers package is missing",
              });
            } else {
              resolve({
                installed: true,
                message: "Python environment is ready",
                pythonCommand: pythonCmd
              });
            }
          });

          pipProcess.on("error", () => {
            resolve({
              installed: false,
              message: "Python is installed but sentence-transformers package is missing",
            });
          });
        }
      });

      pythonProcess.on("error", () => {
        // Try next command
        tryNextPython(index + 1);
      });
    };

    tryNextPython(0);
  });
}
