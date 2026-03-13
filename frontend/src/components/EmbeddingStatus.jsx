import React, { useState, useEffect, useRef } from "react";
import { generateEmbeddings, getSearchStatus } from "../api/semanticSearchApi";

/**
 * EmbeddingStatus Component
 * 
 * Shows the status of document embeddings and provides UI to generate them
 * Features:
 * - Status banner showing indexed documents count
 * - Button to generate embeddings
 * - Progress indicator during generation
 * - Success/error messages
 * - Auto-refresh status after generation
 * 
 * Props:
 * - onStatusChange: (isReady: boolean) => void - Callback when status changes
 */
export default function EmbeddingStatus({ onStatusChange }) {
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [localFileCount, setLocalFileCount] = useState(0);

    // Track previous status to prevent unnecessary updates
    const prevStatusRef = useRef(null);

    // Fetch status on mount and periodically
    const fetchStatus = async () => {
        try {
            const response = await getSearchStatus();
            if (response.success) {
                const newStatus = response.status;

                // Only update if status actually changed
                const statusChanged = JSON.stringify(prevStatusRef.current) !== JSON.stringify(newStatus);

                if (statusChanged) {
                    setStatus(newStatus);
                    prevStatusRef.current = newStatus;

                    const isReady = newStatus?.indexedDocuments > 0;
                    if (onStatusChange) {
                        onStatusChange(isReady);
                    }
                }
            }
        } catch (err) {
            console.error("Failed to fetch embedding status:", err);
        } finally {
            setLoading(false);
        }
    };

    // Count local files ONLY (skip cloud to prevent freezing)
    const countLocalFiles = async () => {
        try {
            const { getAllFolderHandles } = await import("../utils/fsStorage");
            const currentUser = localStorage.getItem("authUser") || "guest";
            const savedSources = JSON.parse(localStorage.getItem(`localSources_${currentUser}`)) || [];
            const allowedIds = new Set(savedSources.map((s) => s.id));
            const allHandles = await getAllFolderHandles();
            const handles = (allHandles || []).filter((h) => allowedIds.has(h.id));
            
            let count = 0;
            for (const { handle } of handles) {
                try {
                    for await (const entry of handle.values()) {
                        if (entry.kind === "file" && !entry.name.startsWith(".DS_Store")) {
                            count++;
                        }
                    }
                } catch (err) {
                    console.warn("Folder not accessible:", handle.name, err);
                }
            }
            
            setLocalFileCount(count);
        } catch (err) {
            console.error("Error counting local files:", err);
            setLocalFileCount(0);
        }
    };

    // Check for folder changes DISABLED - was causing page freeze
    // This function was loading ALL files including cloud files with content
    const checkForFolderChange = async () => {
        // DISABLED to prevent page freeze
        // Folder change detection can be re-enabled later with optimization
        console.log('⚠️ Folder change detection disabled to prevent freezing');
        return;
    };

    useEffect(() => {
        // Check folder on mount
        checkForFolderChange();
        fetchStatus();
        countLocalFiles();

        // Refresh status every 30 seconds and check for folder changes
        const interval = setInterval(() => {
            // Only check if not currently generating to prevent flickering
            if (!generating) {
                checkForFolderChange();
                fetchStatus();
                // Only recount files if we don't have a count yet
                if (localFileCount === 0) {
                    countLocalFiles();
                }
            }
        }, 30000);
        return () => clearInterval(interval);
    }, [localFileCount, generating]);

    // Get local AND cloud files for embedding (COMBINED)
    const getLocalFilesForEmbedding = async () => {
        try {
            const { getAllFolderHandles } = await import("../utils/fsStorage");
            const { extractFileData } = await import("../utils/fileProcessor");


            const currentUser = localStorage.getItem("authUser") || "guest";
            const savedSources = JSON.parse(localStorage.getItem(`localSources_${currentUser}`)) || [];
            const allowedIds = new Set(savedSources.map((s) => s.id));
            const handles = (await getAllFolderHandles()).filter((h) => allowedIds.has(h.id));
            const results = [];
            let sourceFolderId = null;

            // ------------------------------------------
            // LOAD LOCAL FILES
            // ------------------------------------------
            for (const { handle, id } of handles) {
                try {
                    // Use the first folder's ID as the source folder ID
                    if (!sourceFolderId) {
                        sourceFolderId = id;
                    }

                    for await (const entry of handle.values()) {
                        if (entry.kind === "file" && !entry.name.startsWith(".DS_Store")) {
                            const info = await extractFileData(entry);
                            if (info) {
                                // Use fullText for embeddings (complete content), not textSnippet (truncated)
                                const textContent = info.fullText || info.textSnippet || info.textContent || info.content || '';

                                results.push({
                                    id: info.path || info.name,
                                    name: info.name,
                                    type: info.type,
                                    textSnippet: textContent,
                                    textContent: textContent,
                                    content: textContent,
                                    sizeKB: info.sizeKB,
                                    language: info.language,
                                    created: info.created,
                                    sourcePath: handle.name,
                                    hasText: textContent.length > 0,
                                    tags: info.tags || [],
                                    source: info.source,
                                    category: info.category,
                                    isCloudFile: false,
                                });

                                console.log(`📄 Local: ${info.name} - ${textContent.length > 0 ? `✅ Has text (${textContent.length} chars)` : '⚠️ No text'}`);
                            }
                        }
                    }
                } catch (err) {
                    console.warn("Folder not accessible:", handle.name, err);
                }
            }

            // ------------------------------------------
            // CLOUD FILES REMOVED FROM LIBRARY
            // Cloud files are managed through Dashboard only
            // ------------------------------------------
            console.log("ℹ️ Library only indexes local files. Use Dashboard for cloud files.");

            // Return ALL files (local + cloud) with source folder ID
            console.log(`Found ${results.length} total files (local + cloud) with text content`);
            return { files: results, sourceFolderId };
        } catch (error) {
            console.error("Error getting files for embedding:", error);
            return { files: [], sourceFolderId: null };
        }
    };

    // Handle embedding generation with batching to avoid timeout
    const handleGenerateEmbeddings = async () => {
        setGenerating(true);
        setError(null);
        setSuccess(false);

        try {
            // Get local files from Library
            const { files: localFiles, sourceFolderId } = await getLocalFilesForEmbedding();

            if (!localFiles || localFiles.length === 0) {
                setError("No local files found. Please add files in the Sources page first.");
                setGenerating(false);
                return;
            }

            console.log(`Processing ${localFiles.length} files in one batch`);
            console.log(`Source Folder ID: ${sourceFolderId}`);
            console.log(`🗑️  Will clear old embeddings before indexing new files`);

            // Update progress
            setProgress({
                current: 0,
                total: localFiles.length
            });

            // Send all files in one request - backend handles batching internally
            const response = await generateEmbeddings(null, localFiles, sourceFolderId, true);

            let totalProcessed = 0;
            let totalFailed = 0;
            const allErrors = [];

            if (response.success) {
                totalProcessed = response.results.processed;
                totalFailed = response.results.failed;
                if (response.results.errors) {
                    allErrors.push(...response.results.errors);
                }

                console.log(`✅ Complete: ${totalProcessed} processed, ${totalFailed} failed`);
            } else {
                console.error(`Embedding generation failed:`, response.message);
                totalFailed = localFiles.length;
            }

            // Final progress update
            setProgress({
                current: totalProcessed,
                total: localFiles.length,
            });

            if (totalProcessed > 0) {
                setSuccess(true);

                // Refresh status after generation
                setTimeout(() => {
                    fetchStatus();
                    countLocalFiles();
                    setSuccess(false);
                }, 3000);
            } else {
                setError(`Failed to process any files. ${allErrors.length} errors occurred.`);
            }

        } catch (err) {
            console.error("Embedding generation error:", err);
            setError(err.message || "An error occurred during embedding generation");
        } finally {
            setGenerating(false);
        }
    };

    if (loading) {
        return (
            <div
                style={{
                    background: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    padding: "12px 16px",
                    marginBottom: "20px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                }}
            >
                <div
                    style={{
                        width: "16px",
                        height: "16px",
                        border: "2px solid #e5e7eb",
                        borderTop: "2px solid #6b7280",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                    }}
                />
                <span style={{ color: "#6b7280", fontSize: "14px" }}>
                    Checking embedding status...
                </span>
            </div>
        );
    }

    const isReady = status?.indexedDocuments > 0;
    // Only show pending if there are actually pending documents (not just a mismatch in counts)
    const pendingDocs = (status?.pendingDocuments > 0 && status?.totalDocuments > status?.indexedDocuments)
        ? status.pendingDocuments
        : 0;

    // Success message
    if (success) {
        return (
            <div
                style={{
                    background: "#dcfce7",
                    border: "1px solid #86efac",
                    borderRadius: "8px",
                    padding: "12px 16px",
                    marginBottom: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "20px" }}>✅</span>
                    <div>
                        <div style={{ color: "#16a34a", fontWeight: "600", fontSize: "14px" }}>
                            Embeddings Generated Successfully!
                        </div>
                        <div style={{ color: "#15803d", fontSize: "13px", marginTop: "2px" }}>
                            Processed {progress?.current} of {progress?.total} documents
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Error message
    if (error) {
        return (
            <div
                style={{
                    background: "#fee2e2",
                    border: "1px solid #fecaca",
                    borderRadius: "8px",
                    padding: "12px 16px",
                    marginBottom: "20px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <span style={{ fontSize: "20px" }}>⚠️</span>
                    <div style={{ color: "#dc2626", fontWeight: "600", fontSize: "14px" }}>
                        Embedding Generation Failed
                    </div>
                </div>
                <div style={{ color: "#991b1b", fontSize: "13px", marginLeft: "30px" }}>
                    {error}
                </div>
                <button
                    onClick={handleGenerateEmbeddings}
                    disabled={generating}
                    style={{
                        marginTop: "10px",
                        marginLeft: "30px",
                        padding: "6px 12px",
                        background: "#dc2626",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "13px",
                        cursor: "pointer",
                        fontWeight: "500",
                    }}
                >
                    Try Again
                </button>
            </div>
        );
    }

    // Generating progress
    if (generating) {
        return (
            <div
                style={{
                    background: "#dbeafe",
                    border: "1px solid #93c5fd",
                    borderRadius: "8px",
                    padding: "12px 16px",
                    marginBottom: "20px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <div
                        style={{
                            width: "20px",
                            height: "20px",
                            border: "3px solid #bfdbfe",
                            borderTop: "3px solid #2563eb",
                            borderRadius: "50%",
                            animation: "spin 1s linear infinite",
                        }}
                    />
                    <div style={{ color: "#1e40af", fontWeight: "600", fontSize: "14px" }}>
                        Generating Embeddings...
                    </div>
                </div>
                {progress && (
                    <div style={{ marginLeft: "30px" }}>
                        <div style={{ color: "#1e3a8a", fontSize: "13px", marginBottom: "6px" }}>
                            Processing {progress.current} of {progress.total} documents
                        </div>
                        <div
                            style={{
                                width: "100%",
                                height: "6px",
                                background: "#bfdbfe",
                                borderRadius: "3px",
                                overflow: "hidden",
                            }}
                        >
                            <div
                                style={{
                                    width: `${(progress.current / progress.total) * 100}%`,
                                    height: "100%",
                                    background: "#2563eb",
                                    transition: "width 0.3s ease",
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // Not ready - show warning and generate button
    if (!isReady || pendingDocs > 0) {
        return (
            <div
                style={{
                    background: "#fef3c7",
                    border: "1px solid #fde047",
                    borderRadius: "8px",
                    padding: "12px 16px",
                    marginBottom: "20px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "20px" }}>⚠️</span>
                        <div>
                            <div style={{ color: "#92400e", fontWeight: "600", fontSize: "14px" }}>
                                {!isReady ? "Embeddings Not Generated" : `${pendingDocs} Documents Pending`}
                            </div>
                            <div style={{ color: "#78350f", fontSize: "13px", marginTop: "2px" }}>
                                {!isReady
                                    ? "Generate embeddings to enable AI semantic search"
                                    : `${status.indexedDocuments} documents indexed, ${pendingDocs} pending`}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleGenerateEmbeddings}
                        disabled={generating}
                        style={{
                            padding: "8px 16px",
                            background: "#f59e0b",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            fontSize: "14px",
                            fontWeight: "600",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                            transition: "background 0.2s",
                        }}
                        onMouseEnter={(e) => (e.target.style.background = "#d97706")}
                        onMouseLeave={(e) => (e.target.style.background = "#f59e0b")}
                    >
                        {!isReady ? "Generate Now" : "Update Embeddings"}
                    </button>
                </div>
            </div>
        );
    }

    // Ready - show success status
    // Use local file count if available, otherwise fall back to backend count
    const totalFiles = localFileCount > 0 ? localFileCount : status.totalDocuments;
    const indexedFiles = status.indexedDocuments;

    return (
        <div
            style={{
                background: "#d1fae5",
                border: "1px solid #6ee7b7",
                borderRadius: "8px",
                padding: "12px 16px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
            }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "20px" }}>✅</span>
                <div>
                    <div style={{ color: "#065f46", fontWeight: "600", fontSize: "14px" }}>
                        Semantic Search Ready
                    </div>
                    <div style={{ color: "#047857", fontSize: "13px", marginTop: "2px" }}>
                        {indexedFiles} of {totalFiles} documents indexed
                    </div>
                </div>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
                <button
                    onClick={() => {
                        fetchStatus();
                        countLocalFiles();
                    }}
                    style={{
                        padding: "6px 12px",
                        background: "transparent",
                        color: "#047857",
                        border: "1px solid #6ee7b7",
                        borderRadius: "6px",
                        fontSize: "13px",
                        cursor: "pointer",
                        fontWeight: "500",
                    }}
                >
                    Refresh Status
                </button>
                <button
                    onClick={handleGenerateEmbeddings}
                    disabled={generating}
                    style={{
                        padding: "6px 12px",
                        background: "#10b981",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "13px",
                        cursor: generating ? "not-allowed" : "pointer",
                        fontWeight: "500",
                        opacity: generating ? 0.6 : 1,
                    }}
                >
                    {generating ? "Updating..." : "Update Embeddings"}
                </button>
            </div>
        </div>
    );
}
