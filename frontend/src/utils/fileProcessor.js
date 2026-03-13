import * as pdfjsLib from "pdfjs-dist/build/pdf";
import pdfWorker from "pdfjs-dist/build/pdf.worker?url";
import { loadModule } from "cld3-asm";
import { franc } from "franc";
import { calculateHash, calculateSimHash } from "./duplicate";
import { extractEntities, formatEntitiesForDisplay } from "./nerExtractor";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

function cleanText(raw) {
  if (!raw) {return "";}
  return raw
    .replace(/\b[0-9A-F]{8,}\b/gi, " ")
    .replace(/\b\d{6,}\b/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export async function extractFileData(entry) {
  try {
    const file = await entry.getFile();
    const fileName = file.name || "unknown";
    const ext = fileName.includes(".") ? fileName.split(".").pop().toLowerCase() : "";
    let type = file.type || "unknown";

    if ((type === "application/octet-stream" || type === "" || type === "unknown") && ext === "pdf") {
      type = "application/pdf";
    }

    const sizeKB = (file.size / 1024).toFixed(2);
    const created = file.lastModified ? new Date(file.lastModified).toLocaleString() : "Unknown";

    let text = "";
    if (type.includes("text") || ["txt", "csv", "json", "md"].includes(ext)) {
      text = await file.text();
      text = cleanText(text);
    } else if (ext === "pdf" || type.includes("pdf")) {
      text = await extractTextFromPDF(file);
    }

    let detectedLang = "English";
    try {
      if (type.startsWith("image/")) {
        detectedLang = "Image";
      } else if (text && text.trim().length > 10) {
        const sample = text.slice(0, 5000);

        const langMap = {
          en: "English",
          fr: "French",
          es: "Spanish",
          de: "German",
          hi: "Hindi",
          it: "Italian",
          pt: "Portuguese",
          ru: "Russian",
          zh: "Chinese",
          ja: "Japanese",
          ko: "Korean",
        };

        // 🧠 Language detection with franc (primary) and CLD3 (optional)
        let francLang = null;
        let cldLang = null, cldProb = 0;

        // Try franc first (more reliable in browser)
        try {
          const francCode = franc(sample);
          const francMap = {
            eng: "English",
            fra: "French",
            spa: "Spanish",
            deu: "German",
            hin: "Hindi",
            kan: "Kannada",
            ita: "Italian",
            por: "Portuguese",
            rus: "Russian",
            zho: "Chinese",
            jpn: "Japanese",
            kor: "Korean",
            und: "Unknown",
          };
          francLang = francMap[francCode] || "Unknown";
        } catch (e) {
          console.warn("franc failed:", e);
        }

        // Try CLD3 as secondary (optional enhancement)
        try {
          const cldModule = await loadModule();
          if (cldModule) {
            let cld = null;
            // Handle different module formats
            if (typeof cldModule.create === 'function') {
              cld = cldModule.create();
            } else if (typeof cldModule === 'function') {
              cld = await cldModule();
            }

            if (cld && typeof cld.findLanguage === 'function') {
              const result = cld.findLanguage(sample);
              if (result?.language) {
                cldLang = langMap[result.language] || result.language;
                cldProb = result.probability || 0;
              }
              if (typeof cld.dispose === 'function') {
                cld.dispose();
              }
            }
          }
        } catch (e) {
          // CLD3 is optional, silently fall back to franc
        }

        // ✅ Final decision logic
        if (cldLang && cldProb >= 0.7 && cldLang !== "Unknown") {
          detectedLang = cldLang;
        } else if (francLang && francLang !== "Unknown") {
          detectedLang = francLang;
        } else {
          detectedLang = "English";
        }
      }
    } catch (e) {
      console.warn("Language detection fallback:", e);
      detectedLang = "English";
    }

    const visibleText = text.length > 500 ? text.slice(0, 500) + "..." : text;

    // Parse metadata from text content (SAME AS CLOUD FILES)
    const parsedMetadata = parseMetadataFromText(text);

    // Extract named entities (NER)
    const entities = extractEntities(text);
    const formattedEntities = formatEntitiesForDisplay(entities);

    return {
      name: fileName,
      type,
      sizeKB,
      created,
      language: parsedMetadata.language || detectedLang,
      textSnippet: visibleText,
      fullText: text,
      // Include parsed metadata
      tags: parsedMetadata.tags,
      source: parsedMetadata.source,
      category: parsedMetadata.category,
      // Include NER entities
      entities: formattedEntities,
      fingerprint: {
        hash: calculateHash(text || ''),
        simhash: calculateSimHash(text || '')
      },
      meta: { name: fileName, type, size: file.size, lastModified: file.lastModified },
    };
  } catch (err) {
    console.error("Error processing file:", entry.name, err);
    return null;
  }
}

// Parse metadata from text content (exported for use in other files)
function parseMetadataFromText(text) {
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

async function extractTextFromPDF(file) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((s) => s.str).join(" ") + "\n";
    }
    return cleanText(text);
  } catch (err) {
    console.error("PDF extract error:", err);
    return "";
  }
}
