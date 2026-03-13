import React, { useState, useEffect } from "react";
import { getAllFolderHandles } from "../utils/fsStorage";
import { extractFileData } from "../utils/fileProcessor";
import { findDuplicates, hammingDistance } from "../utils/duplicate";

import SemanticSearchBar from "../components/SemanticSearchBar";
import SemanticSearchResultsDisplay from "../components/SemanticSearchResultsDisplay";
import EmbeddingStatus from "../components/EmbeddingStatus";
import AIClassificationPanel from "../components/AIClassificationPanel";
import CategoryBadge from "../components/CategoryBadge";
import EntityTags from "../components/EntityTags";
import { performSemanticSearch } from "../api/semanticSearchApi";
import { getCategories } from "../api/classificationApi";

export default function Library() {
  const [files, setFiles] = useState([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [langFilter, setLangFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [isSemanticMode, setIsSemanticMode] = useState(false);
  const [semanticResults, setSemanticResults] = useState([]);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState(null);
  const [embeddingsReady, setEmbeddingsReady] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState(null);

  const [preview, setPreview] = useState(null);
  const [categoriesList, setCategoriesList] = useState([]);

  // NEW: Pagination and loading states
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalFiles, setTotalFiles] = useState(0);
  const FILES_PER_PAGE = 50; // Increased to 50 total files

  const BACKEND = "http://localhost:5050";

  const handleEmbeddingStatusChange = (isReady) => {
    setEmbeddingsReady(isReady);
    if (!isReady && isSemanticMode) {setIsSemanticMode(false);}
  };

  // --------------------------------------------------
  // LOAD LOCAL + CLOUD FILES (OPTIMIZED WITH LIMIT)
  // --------------------------------------------------
  useEffect(() => {
    let stop = false;
    let loadTimeout;

    const load = async () => {
      setIsLoading(true);

      // Set a maximum timeout for the entire load operation
      loadTimeout = setTimeout(() => {
        if (!stop) {
          console.error("Library load timeout - forcing completion");
          setIsLoading(false);
          setFiles([]);
        }
      }, 20000); // 20 second maximum for entire load

      try {
        console.log("LOGGED USER:", JSON.parse(localStorage.getItem("user")));

        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        const userId =
          storedUser?.id || storedUser?._id || storedUser?.user_id || null;

        const currentUser =
          localStorage.getItem("authUser") || storedUser?.username || "guest";

        const savedSources =
          JSON.parse(localStorage.getItem(`localSources_${currentUser}`)) || [];

        const allowedIds = new Set(savedSources.map((s) => s.id));
        const handles = (await getAllFolderHandles()).filter((h) =>
          allowedIds.has(h.id)
        );

        const results = [];
        let fileCount = 0;
        const LIMIT = FILES_PER_PAGE; // Only load 10 files initially

        // ------------------------------------------
        // LOAD LOCAL FILES (LIMITED)
        // ------------------------------------------
        if (handles.length > 0) {
          for (const { handle } of handles) {
            if (fileCount >= LIMIT) {break;}

            try {
              for await (const entry of handle.values()) {
                if (fileCount >= LIMIT) {break;}

                if (entry.kind === "file" && !entry.name.startsWith(".DS_Store")) {
                  const info = await extractFileData(entry);
                  if (info) {
                    results.push(info);
                    fileCount++;
                  }
                }
              }
            } catch (err) {
              console.warn("Local folder inaccessible:", err);
            }
          }
        }

        // ------------------------------------------
        // LOAD CLOUD FILES (RECURSIVE, LIMITED TO 40)
        // ------------------------------------------
        if (userId) {
          try {
            const cloudResponse = await fetch(`http://localhost:5050/api/cloud/sources/${userId}`);
            const { sources: cloudSources } = await cloudResponse.json();

            if (cloudSources && cloudSources.length > 0) {
              for (const source of cloudSources) {
                if (fileCount >= LIMIT) {break;}

                // Only load if folder is selected
                if (source.folderId) {
                  try {
                    // Load all files recursively with limit
                    const remainingSlots = LIMIT - fileCount;
                    const filesResponse = await fetch(
                      `http://localhost:5050/api/cloud/sources/${source._id}/files/all?folderId=${source.folderId}&limit=${remainingSlots}`
                    );
                    const { files: cloudFiles } = await filesResponse.json();

                    console.log(`📁 Adding ${cloudFiles?.length || 0} cloud files from ${source.folderName || 'Google Drive'}`);

                    // Add cloud files (metadata only - fast loading)
                    for (const cloudFile of cloudFiles || []) {
                      if (fileCount >= LIMIT) {break;}

                      results.push({
                        name: cloudFile.name,
                        type: cloudFile.mimeType || 'unknown',
                        sizeKB: cloudFile.size ? (cloudFile.size / 1024).toFixed(2) : '0',
                        created: cloudFile.createdTime || 'Unknown',
                        language: 'English',
                        textSnippet: `Cloud file: ${cloudFile.name} (click to view)`,
                        fullText: '', // Loaded on demand
                        category: 'Cloud Document',
                        entities: [],
                        fingerprint: { hash: '', simhash: '' },
                        isCloudFile: true,
                        cloudFileId: cloudFile.id,
                        sourceId: source._id,
                      });

                      fileCount++;
                    }

                    console.log(`  ✅ Added ${cloudFiles?.length || 0} cloud files (metadata only - fast)`);
                  } catch (err) {
                    console.warn(`Failed to load files from cloud source ${source._id}:`, err);
                  }
                }
              }
            }
          } catch (err) {
            console.warn("Failed to load cloud sources:", err);
          }
        }

        setTotalFiles(fileCount);
        console.log(`✅ Loaded ${fileCount} files (${results.filter(f => f.isCloudFile).length} from cloud, limited to ${LIMIT})`);

        // ------------------------------------------
        // DUPLICATE DETECTION (only for local files with content)
        // ------------------------------------------
        let augmented = results.map((f) => ({ ...f }));

        // Only detect duplicates for files with actual content
        const filesWithContent = augmented.filter(f => f.fullText && f.fingerprint?.hash);

        for (let i = 0; i < augmented.length; i++) {
          const file = augmented[i];

          // Skip duplicate detection if no content yet (cloud files)
          if (!file.fullText || !file.fingerprint?.hash) {
            file.isExactDuplicate = false;
            file.duplicateOf = null;
            file.nearDuplicates = [];
            continue;
          }

          const others = filesWithContent.filter((_, idx) => idx !== i);
          const dup = findDuplicates(others, file.fingerprint, 3);

          file.isExactDuplicate = dup.exact.length > 0;
          file.duplicateOf = dup.exact.length ? dup.exact[0].name : null;

          file.nearDuplicates = dup.near.map((d) => ({
            name: d.name,
            similarity: `${(
              (1 -
                hammingDistance(
                  file.fingerprint.simhash,
                  d.fingerprint.simhash
                ) /
                64) *
              100
            ).toFixed(1)}%`,
          }));
        }

        // ------------------------------------------
        // CATEGORY MERGING (lightweight with timeout)
        // ------------------------------------------
        try {
          const controller = new AbortController();
          const catTimeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout

          const categoriesResponse = await getCategories();
          clearTimeout(catTimeoutId);

          if (categoriesResponse?.success) {
            setCategoriesList(categoriesResponse.categoriesList || []);
            const map = categoriesResponse.categories || {};
            augmented = augmented.map((f) => ({
              ...f,
              category: map[f.name] || f.category || "Uncategorized",
            }));
          }
        } catch (catErr) {
          if (catErr.name === 'AbortError') {
            console.warn("Category fetch timeout");
          } else {
            console.warn("Category fetch failed:", catErr);
          }
        }

        console.log(`📊 Final results: ${augmented.length} files total`);
        console.log(`   - Local files: ${augmented.filter(f => !f.isCloudFile).length}`);
        console.log(`   - Cloud files: ${augmented.filter(f => f.isCloudFile).length}`);

        if (!stop) {
          setFiles(augmented);
          console.log(`✅ Files set in state: ${augmented.length} files`);
        }
      } catch (err) {
        console.error("❌ Library load error:", err);
        // Set empty array on error so UI shows "no files" instead of loading forever
        if (!stop) {
          setFiles([]);
        }
      } finally {
        clearTimeout(loadTimeout);
        setIsLoading(false);
      }
    };

    load();

    // Reload ONLY when LOCAL sources change (not cloud to avoid lag)
    const onLocalChange = () => {
      if (!stop) {
        console.log("🔄 Local sources changed, reloading...");
        load();
      }
    };

    // Listen only to local source changes
    window.addEventListener("localSourcesChanged", onLocalChange);

    // Note: cloudSourcesChanged event is NOT listened to here
    // Cloud files are loaded once on mount, not refreshed automatically

    return () => {
      stop = true;
      clearTimeout(loadTimeout);
      window.removeEventListener("localSourcesChanged", onLocalChange);
    };
  }, []);

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------
  const handleSearch = async (searchQuery, isSemanticSearch) => {
    setQuery(searchQuery);
    setIsSemanticMode(isSemanticSearch);
    setSemanticError(null);

    if (debounceTimer) {clearTimeout(debounceTimer);}

    if (!searchQuery.trim()) {
      setSemanticResults([]);
      return;
    }

    if (isSemanticSearch && embeddingsReady) {
      const timer = setTimeout(async () => {
        setSemanticLoading(true);

        try {
          const response = await performSemanticSearch({
            query: searchQuery,
            topK: 20,
            filters: {
              ...(typeFilter !== "all" && { fileType: typeFilter }),
              ...(langFilter !== "all" && { language: langFilter }),
              ...(categoryFilter !== "all" && { category: categoryFilter }),
            },
          });

          if (response.success) {
            setSemanticResults(response.results || []);
          } else {
            setSemanticError(response.message);
          }
        } catch (err) {
          setSemanticError("Semantic search error");
        } finally {
          setSemanticLoading(false);
        }
      }, 500);

      setDebounceTimer(timer);
    }
  };

  // --------------------------------------------------
  // PREVIEW
  // --------------------------------------------------
  const openFile = (fileData) => {
    // Library only handles local files
    const file = {
      name: fileData.name,
      type: fileData.type,
      language: fileData.language,
      sizeKB: fileData.sizeKB,
      textSnippet:
        fileData.textSnippet ||
        fileData.fullText ||
        fileData.excerpt ||
        "No text available",
      category: fileData.category || "Uncategorized",
      isExactDuplicate: fileData.isExactDuplicate,
      duplicateOf: fileData.duplicateOf,
      nearDuplicates: fileData.nearDuplicates,
    };

    setPreview(
      <div style={{ display: "flex", gap: "20px", maxHeight: "90vh" }}>
        <div style={{ flex: 3, overflowY: "auto" }}>
          <pre style={{ whiteSpace: "pre-wrap" }}>{file.textSnippet}</pre>
        </div>

        <div style={{ flex: 1, background: "#f8f8f8", padding: "15px" }}>
          <h3>Metadata</h3>

          <p><b>Name:</b> {file.name}</p>
          <p><b>Type:</b> {file.type}</p>
          <p><b>Language:</b> {file.language}</p>
          <p><b>Size:</b> {file.sizeKB} KB</p>
          <p><b>Category:</b> {file.category}</p>

          {file.isExactDuplicate && (
            <p style={{ color: "red" }}>
              ⚠ Exact duplicate of {file.duplicateOf}
            </p>
          )}

          {file.nearDuplicates?.length > 0 && (
            <>
              <b>Similar files:</b>
              <ul>
                {file.nearDuplicates.map((x, i) => (
                  <li key={i}>{x.name} ({x.similarity})</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    );
  };

  // --------------------------------------------------
  // FILTERS
  // --------------------------------------------------
  const filtered = files.filter((f) => {
    const q = query.toLowerCase();

    // Check if query matches NER entity tags
    const matchesEntities = f.entities && f.entities.length > 0 &&
      f.entities.some(entity => entity.value.toLowerCase().includes(q));

    const matchesText =
      f.name.toLowerCase().includes(q) ||
      f.textSnippet.toLowerCase().includes(q) ||
      matchesEntities; // Include NER tag search

    const matchesType =
      typeFilter === "all" || f.type?.includes(typeFilter);

    const matchesLang =
      langFilter === "all" ||
      f.language?.toLowerCase().includes(langFilter.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" ||
      (f.category || "Uncategorized") === categoryFilter;

    return matchesText && matchesType && matchesLang && matchesCategory;
  });

  // --------------------------------------------------
  // UI
  // --------------------------------------------------
  return (
    <div style={{ display: "flex", gap: "20px" }}>
      <div style={{ flex: 3 }}>
        <h1>Library</h1>

        <EmbeddingStatus onStatusChange={handleEmbeddingStatusChange} />
        <SemanticSearchBar
          onSearch={handleSearch}
          loading={semanticLoading}
          disabled={!embeddingsReady}
        />
        <AIClassificationPanel
          documents={files}
          embeddingsReady={embeddingsReady}
        />

        {isLoading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                border: "4px solid #f3f3f3",
                borderTop: "4px solid #3498db",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                margin: "0 auto 20px",
              }}
            />
            <p>Loading files... (showing first {FILES_PER_PAGE} for performance)</p>
          </div>
        ) : isSemanticMode && query ? (
          semanticLoading ? (
            <p>Searching…</p>
          ) : (
            <SemanticSearchResultsDisplay
              results={semanticResults}
              onFileClick={openFile}
            />
          )
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <p>
                {filtered.length} matching files
                {totalFiles >= FILES_PER_PAGE && (
                  <span style={{ color: "#666", fontSize: "0.9em" }}>
                    {" "}(showing first {FILES_PER_PAGE} for performance)
                  </span>
                )}
              </p>
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
                <p>No files found. Add files in the Sources page.</p>
              </div>
            ) : (
              <div className="grid">
                {filtered.map((file, i) => (
                  <div
                    className="card"
                    key={i}
                    onClick={() => openFile(file)}
                    style={{ cursor: "pointer" }}
                  >
                    <h3 
                      style={{ 
                        overflow: "hidden", 
                        textOverflow: "ellipsis", 
                        whiteSpace: "nowrap" 
                      }}
                      title={file.name}
                    >
                      {file.name}
                    </h3>
                    <CategoryBadge
                      category={file.category || "Uncategorized"}
                      size="small"
                    />

                    {/* Entity Tags (NER) */}
                    {file.entities && file.entities.length > 0 && (
                      <EntityTags entities={file.entities} maxVisible={4} />
                    )}

                    {file.isExactDuplicate && (
                      <div
                        style={{
                          background: "#ffdddd",
                          padding: "4px",
                          borderRadius: "4px",
                          marginTop: "6px",
                        }}
                      >
                        ⚠ Duplicate of {file.duplicateOf}
                      </div>
                    )}

                    <p>Type: {file.type}</p>
                    <p>Language: {file.language}</p>
                    <p>{file.textSnippet}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Filters */}
      <div
        style={{
          flex: 1,
          background: "#f8f8f8",
          padding: "10px",
          borderRadius: "6px",
        }}
      >
        <h3>Filters</h3>

        <label>File Type:</label>
        <select
          data-testid="type-filter"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">All</option>
          <option value="text">Text</option>
          <option value="pdf">PDF</option>
        </select>

        <label style={{ marginTop: 10 }}>Language:</label>
        <select
          data-testid="language-filter"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
        >
          <option value="all">All</option>
          <option value="eng">English</option>
          <option value="hin">Hindi</option>
          <option value="kan">Kannada</option>
          <option value="deu">German</option>
        </select>

        <label style={{ marginTop: 10 }}>Category:</label>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All</option>
          {[...new Set(files.map((f) => f.category || "Uncategorized"))]
            .sort()
            .map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
        </select>
      </div>

      {/* Preview Modal */}
      {preview && (
        <div
          onClick={() => setPreview(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              padding: 20,
              borderRadius: 8,
              maxWidth: "90%",
              maxHeight: "90%",
              overflow: "auto",
            }}
          >
            {preview}
          </div>
        </div>
      )}
    </div>
  );
}
