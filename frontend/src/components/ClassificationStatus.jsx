import React, { useState } from "react";
import { classifyBatch } from "../api/classificationApi";

/**
 * ClassificationStatus Component
 * 
 * Shows classification statistics and provides batch classification UI
 * 
 * Props:
 * - documents: array - Array of documents to classify
 * - onClassificationComplete: function - Callback when classification completes
 */
export default function ClassificationStatus({ documents = [], onClassificationComplete }) {
    const [classifying, setClassifying] = useState(false);
    const [progress, setProgress] = useState(null);
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);

    // Calculate statistics
    const stats = {
        total: documents.length,
        classified: documents.filter(d => d.category && d.category !== "Uncategorized").length,
        unclassified: documents.filter(d => !d.category || d.category === "Uncategorized").length,
    };

    const handleClassifyAll = async () => {
        if (stats.unclassified === 0) {
            alert("All documents are already classified!");
            return;
        }

        setClassifying(true);
        setError(null);
        setResults(null);

        try {
            // Get unclassified document IDs
            const unclassifiedDocs = documents.filter(
                d => !d.category || d.category === "Uncategorized"
            );
            const documentIds = unclassifiedDocs.map(d => d.name || d.fileName || d.id);

            console.log(`Classifying ${documentIds.length} documents...`);

            // Simulate progress (since backend doesn't send progress updates yet)
            let currentProgress = 0;
            const progressInterval = setInterval(() => {
                currentProgress += 10;
                if (currentProgress <= 90) {
                    setProgress({
                        current: Math.floor((currentProgress / 100) * documentIds.length),
                        total: documentIds.length,
                    });
                }
            }, 500);

            const response = await classifyBatch(documentIds);

            clearInterval(progressInterval);

            if (response.success) {
                setProgress({
                    current: documentIds.length,
                    total: documentIds.length,
                });
                setResults(response.results);

                // Notify parent component
                if (onClassificationComplete) {
                    onClassificationComplete(response.results);
                }

                // Auto-hide results after 5 seconds
                setTimeout(() => {
                    setResults(null);
                    setProgress(null);
                }, 5000);
            } else {
                setError(response.message || "Classification failed");
            }
        } catch (err) {
            console.error("Error classifying documents:", err);
            setError(err.message || "Failed to classify documents");
        } finally {
            setClassifying(false);
        }
    };

    // Success state
    if (results) {
        return (
            <div
                style={{
                    background: "#dcfce7",
                    border: "1px solid #86efac",
                    borderRadius: "8px",
                    padding: "16px",
                    marginBottom: "20px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <span style={{ fontSize: "24px" }}>✅</span>
                    <div>
                        <div style={{ color: "#16a34a", fontWeight: "600", fontSize: "15px" }}>
                            Classification Complete!
                        </div>
                        <div style={{ color: "#15803d", fontSize: "13px", marginTop: "2px" }}>
                            Processed {results.processed} of {results.total} documents
                        </div>
                    </div>
                </div>
                {results.failed > 0 && (
                    <div style={{ fontSize: "12px", color: "#15803d", marginTop: "8px" }}>
                        ⚠️ {results.failed} documents failed to classify
                    </div>
                )}
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div
                style={{
                    background: "#fee2e2",
                    border: "1px solid #fecaca",
                    borderRadius: "8px",
                    padding: "16px",
                    marginBottom: "20px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <span style={{ fontSize: "24px" }}>⚠️</span>
                    <div>
                        <div style={{ color: "#dc2626", fontWeight: "600", fontSize: "15px" }}>
                            Classification Failed
                        </div>
                        <div style={{ color: "#991b1b", fontSize: "13px", marginTop: "2px" }}>
                            {error}
                        </div>
                    </div>
                </div>
                <button
                    onClick={handleClassifyAll}
                    style={{
                        marginTop: "8px",
                        padding: "6px 12px",
                        background: "#dc2626",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "13px",
                        fontWeight: "500",
                        cursor: "pointer",
                    }}
                >
                    Try Again
                </button>
            </div>
        );
    }

    // Classifying state
    if (classifying && progress) {
        return (
            <div
                style={{
                    background: "#dbeafe",
                    border: "1px solid #93c5fd",
                    borderRadius: "8px",
                    padding: "16px",
                    marginBottom: "20px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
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
                    <div>
                        <div style={{ color: "#1e40af", fontWeight: "600", fontSize: "15px" }}>
                            Classifying Documents...
                        </div>
                        <div style={{ color: "#1e3a8a", fontSize: "13px", marginTop: "2px" }}>
                            {progress.current} of {progress.total} documents
                        </div>
                    </div>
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
        );
    }

    // Default state - show stats and classify button
    return (
        <div
            style={{
                background: stats.unclassified > 0 ? "#fef3c7" : "#d1fae5",
                border: `1px solid ${stats.unclassified > 0 ? "#fde047" : "#6ee7b7"}`,
                borderRadius: "8px",
                padding: "16px",
                marginBottom: "20px",
            }}
        >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "24px" }}>
                        {stats.unclassified > 0 ? "📊" : "✅"}
                    </span>
                    <div>
                        <div
                            style={{
                                color: stats.unclassified > 0 ? "#92400e" : "#065f46",
                                fontWeight: "600",
                                fontSize: "15px",
                            }}
                        >
                            {stats.unclassified > 0
                                ? `${stats.unclassified} Documents Need Classification`
                                : "All Documents Classified"}
                        </div>
                        <div
                            style={{
                                color: stats.unclassified > 0 ? "#78350f" : "#047857",
                                fontSize: "13px",
                                marginTop: "2px",
                            }}
                        >
                            {stats.classified} classified, {stats.unclassified} unclassified
                        </div>
                    </div>
                </div>

                {stats.unclassified > 0 && (
                    <button
                        onClick={handleClassifyAll}
                        disabled={classifying}
                        style={{
                            padding: "8px 16px",
                            background: "#f59e0b",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            fontSize: "14px",
                            fontWeight: "600",
                            cursor: classifying ? "not-allowed" : "pointer",
                            opacity: classifying ? 0.6 : 1,
                            whiteSpace: "nowrap",
                        }}
                    >
                        🤖 Classify All
                    </button>
                )}
            </div>
        </div>
    );
}
