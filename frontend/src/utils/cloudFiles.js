// ============================================================
// CLOUD FILE UTILITIES — FIXED VERSION WITH AUTH HEADERS
// ============================================================

import { calculateHash, calculateSimHash } from './duplicate.js';
import { franc } from 'franc';
import { loadModule } from 'cld3-asm';

function cleanText(text) {
  return text?.replace(/\s+/g, ' ').trim() || '';
}

function authHeaders() {
  const token = localStorage.getItem('authToken');
  return {
    'Authorization': `Bearer ${token}`
  };
}

/* ============================================================
   1) Fetch cloud sources with AUTH
============================================================ */
export async function getCloudSources(userId) {
  try {
    const res = await fetch(
      `http://localhost:5050/api/cloud/sources/${userId}`,
      { headers: authHeaders() }
    );

    const data = await res.json();
    return data?.sources || [];
  } catch (err) {
    console.error('❌ Failed fetching cloud sources:', err);
    return [];
  }
}

/* ============================================================
   2) Fetch metadata with AUTH
============================================================ */
export async function getCloudFilesMetadata(sourceId, folderId) {
  try {
    const url = `http://localhost:5050/api/cloud/sources/${sourceId}/files/all?folderId=${encodeURIComponent(folderId)}`;

    const res = await fetch(url, { headers: authHeaders() });
    const data = await res.json();

    return data?.files || [];
  } catch (err) {
    console.error('❌ Failed fetching cloud files:', err);
    return [];
  }
}

/* ============================================================
   3) Fetch cloud file content with AUTH (with timeout)
============================================================ */
export async function getCloudFileContent(sourceId, fileId) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

    const res = await fetch(
      `http://localhost:5050/api/cloud/files/${sourceId}/${fileId}/content`,
      {
        headers: {
          ...authHeaders(),
          'Accept': 'text/plain'
        },
        signal: controller.signal
      }
    );

    clearTimeout(timeoutId);
    return await res.text();
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('❌ Cloud file content fetch timeout');
      throw new Error('Request timed out');
    }
    console.error('❌ Failed fetching cloud file content:', err);
    return '';
  }
}

/* ============================================================
   4) Parse metadata from text content (SAME AS LOCAL FILES)
============================================================ */
function parseMetadata(text) {
  const metadata = {
    tags: [],
    source: null,
    category: null,
    language: null
  };

  if (!text) {return metadata;}

  const lines = text.split(/\r?\n/);

  for (const line of lines.slice(0, 50)) {
    const trimmed = line.trim();

    // TAGS: tag1, tag2, tag3
    if (/^TAGS?:/i.test(trimmed)) {
      const tagsPart = trimmed.replace(/^TAGS?:/i, '').trim();
      metadata.tags = tagsPart
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);
    }

    // SOURCE: source_name
    if (/^SOURCE:/i.test(trimmed)) {
      metadata.source = trimmed.replace(/^SOURCE:/i, '').trim();
    }

    // CATEGORY: category_name
    if (/^CATEGORY:/i.test(trimmed)) {
      metadata.category = trimmed.replace(/^CATEGORY:/i, '').trim();
    }

    // LANGUAGE: language_name
    if (/^LANGUAGE:/i.test(trimmed)) {
      metadata.language = trimmed.replace(/^LANGUAGE:/i, '').trim();
    }
  }

  return metadata;
}

/* ============================================================
   5) Process cloud file - LIGHTWEIGHT (like local files)
   Only fetches metadata, content loaded on-demand
============================================================ */
export function processCloudFile(file, sourceId) {
  try {
    // DO NOT fetch content here - too slow for many files
    // Just return metadata like local files do

    return {
      name: file.name,
      type: file.mimeType,
      sizeKB: file.size ? (file.size / 1024).toFixed(2) : 'Unknown',
      created: file.createdTime
        ? new Date(file.createdTime).toLocaleString()
        : 'Unknown',
      language: 'Unknown', // Will be detected when content is loaded
      textSnippet: 'Click to view content...', // Placeholder
      fullText: '', // Will be loaded on-demand

      // Default metadata (will be parsed when content loads)
      tags: [],
      source: 'Google Drive',
      category: null,

      fingerprint: {
        hash: '',
        simhash: ''
      },

      isCloudFile: true,
      cloudFileId: file.id,
      sourceId,
      sourceName: 'Google Drive',
      meta: {
        name: file.name,
        size: file.size,
        type: file.mimeType,
        lastModified: file.modifiedTime ? new Date(file.modifiedTime).getTime() : Date.now()
      }
    };
  } catch (err) {
    console.error('❌ Cloud file processing error:', err);
    return null;
  }
}

/* ============================================================
   6) Load cloud file content on-demand (when user clicks)
============================================================ */
export async function loadCloudFileContent(file) {
  try {
    if (!file.isCloudFile || !file.sourceId || !file.cloudFileId) {
      return file;
    }

    // Fetch content
    const raw = await getCloudFileContent(file.sourceId, file.cloudFileId);
    const text = cleanText(raw);

    // Parse metadata from content
    const parsedMetadata = parseMetadata(text);

    let detectedLang = parsedMetadata.language || 'English';

    // Detect language if not in metadata
    if (!parsedMetadata.language && text.length > 10) {
      const sample = text.slice(0, 5000);

      const map = {
        en: 'English', fr: 'French', es: 'Spanish', de: 'German',
        hi: 'Hindi', kan: 'Kannada', it: 'Italian', pt: 'Portuguese',
        ru: 'Russian', zh: 'Chinese', ja: 'Japanese', kor: 'Korean',
        ko: 'Korean'
      };

      // CLD3
      try {
        const cldFactory = await loadModule();
        if (cldFactory?.create) {
          const cld = await cldFactory.create();
          const result = cld.findLanguage(sample);
          if (result?.language && result.probability > 0.6) {
            detectedLang = map[result.language] || result.language;
          }
          if (cld.dispose) {cld.dispose();}
        }
      } catch {
        // Language detection failed, continue with default
      }

      // franc fallback
      if (detectedLang === 'English') {
        const code = franc(sample);
        const francMap = {
          eng: 'English', fra: 'French', spa: 'Spanish', deu: 'German',
          hin: 'Hindi', kan: 'Kannada', ita: 'Italian', por: 'Portuguese',
          rus: 'Russian', zho: 'Chinese', jpn: 'Japanese', kor: 'Korean'
        };
        if (francMap[code]) {detectedLang = francMap[code];}
      }
    }

    const visibleText = text.length > 500 ? text.slice(0, 500) + '...' : text;

    // Return updated file with content
    return {
      ...file,
      language: detectedLang,
      textSnippet: visibleText,
      fullText: text,
      tags: parsedMetadata.tags,
      source: parsedMetadata.source || 'Google Drive',
      category: parsedMetadata.category,
      fingerprint: {
        hash: calculateHash(text),
        simhash: calculateSimHash(text)
      },
      contentLoaded: true
    };
  } catch (err) {
    console.error('❌ Error loading cloud file content:', err);
    return file;
  }
}

/* ============================================================
   5) Load all cloud files with AUTH
============================================================ */
export async function loadAllCloudFilesForUser(userId) {
  const sources = await getCloudSources(userId);
  const allProcessed = [];

  for (const src of sources) {
    if (!src.connected) {continue;}

    const folderId = src.folderId || 'root';
    const files = await getCloudFilesMetadata(src._id, folderId);

    const textFiles = files.filter((f) =>
      (f.mimeType?.includes('text') ||
       f.name?.endsWith('.txt') ||
       f.name?.endsWith('.md') ||
       f.name?.endsWith('.csv')) &&
      f.mimeType !== 'application/vnd.google-apps.folder'
    );

    for (const f of textFiles) {
      const processed = await processCloudFile(f, src._id);
      if (processed) {allProcessed.push(processed);}
    }
  }

  return allProcessed;
}
