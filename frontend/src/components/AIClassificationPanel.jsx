import React, { useState } from "react";
import { clusterDocuments } from "../api/classificationApi";
import CategoryBadge from "./CategoryBadge";

/**
 * AIClassificationPanel Component
 * 
 * Toggle button that opens a modal panel for AI classification
 * Similar to semantic search interface
 */
export default function AIClassificationPanel({ documents = [], embeddingsReady }) {
    const [isOpen, setIsOpen] = useState(false);
    const [classifying, setClassifying] = useState(false);
    const [clusters, setClusters] = useState(null);

    const handleClassify = async () => {
        if (!embeddingsReady) {
            alert("Please generate embeddings first!");
            return;
        }

        setClassifying(true);
        try {
            console.log("Starting clustering with improved grouping...");
            const response = await clusterDocuments(0.35); // Lower threshold = better grouping of similar files

            if (response.success) {
                console.log("Clustering successful:", response.clusters);
                setClusters(response.clusters);
                // Reload page to show updated categories
                setTimeout(() => window.location.reload(), 2000);
            }
        } catch (err) {
            console.error("Clustering error:", err);
            alert("Clustering failed: " + (err.message || "Unknown error"));
        } finally {
            setClassifying(false);
        }
    };

    // Calculate stats
    const stats = {
        total: documents.length,
        classified: documents.filter(d => d.category && d.category !== "Uncategorized").length,
        byCategory: {}
    };

    documents.forEach(d => {
        const cat = d.category || "Uncategorized";
        stats.byCategory[cat] = (stats.byCategory[cat] || 0) + 1;
    });

    const hasCategories = stats.classified > 0;

    return (
        <>
            {/* Toggle Button */}
            <div style={{ marginBottom: "20px" }}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    style={{
                        padding: "12px 20px",
                        background: isOpen ? "#3b82f6" : "white",
                        color: isOpen ? "white" : "#3b82f6",
                        border: "2px solid #3b82f6",
                        borderRadius: "8px",
                        fontSize: "15px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        transition: "all 0.2s",
                    }}
                >
                    <span>🏷️</span>
                    <span>AI Classification</span>
                    {hasCategories && (
                        <span style={{
                            background: isOpen ? "white" : "#3b82f6",
                            color: isOpen ? "#3b82f6" : "white",
                            padding: "2px 8px",
                            borderRadius: "12px",
                            fontSize: "12px",
                            marginLeft: "8px"
                        }}>
                            {Object.keys(stats.byCategory).length} categories
                        </span>
                    )}
                </button>
            </div>

            {/* Modal Panel */}
            {isOpen && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 9999,
                    }}
                    onClick={() => setIsOpen(false)}
                >
                    <div
                        style={{
                            background: "white",
                            borderRadius: "12px",
                            padding: "24px",
                            maxWidth: "600px",
                            width: "90%",
                            maxHeight: "80vh",
                            overflow: "auto",
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <span style={{ fontSize: "28px" }}>🏷️</span>
                                <div>
                                    <div style={{ fontWeight: "700", fontSize: "20px", color: "#1e40af" }}>
                                        AI Classification
                                    </div>
                                    <div style={{ fontSize: "14px", color: "#6b7280", marginTop: "4px" }}>
                                        Auto-discover categories using AI clustering
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                style={{
                                    background: "transparent",
                                    border: "none",
                                    fontSize: "24px",
                                    cursor: "pointer",
                                    color: "#6b7280",
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        {/* Content */}
                        {hasCategories ? (
                            <div
                                style={{
                                    background: "#f9fafb",
                                    borderRadius: "8px",
                                    padding: "20px",
                                    marginBottom: "20px",
                                }}
                            >
                                <div style={{ fontSize: "16px", fontWeight: "600", marginBottom: "16px", color: "#1e40af" }}>
                                    Discovered Categories ({Object.keys(stats.byCategory).length})
                                </div>

                                {/* Category list */}
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    {Object.entries(stats.byCategory)
                                        .sort((a, b) => b[1] - a[1])
                                        .map(([cat, count]) => (
                                            <div
                                                key={cat}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    padding: "12px 16px",
                                                    background: "white",
                                                    borderRadius: "8px",
                                                    border: "1px solid #e5e7eb",
                                                }}
                                            >
                                                <CategoryBadge category={cat} size="medium" />
                                                <span style={{ fontSize: "15px", fontWeight: "600", color: "#6b7280" }}>
                                                    {count} {count === 1 ? "document" : "documents"}
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        ) : (
                            <div
                                style={{
                                    background: "#f9fafb",
                                    borderRadius: "8px",
                                    padding: "40px 20px",
                                    marginBottom: "20px",
                                    textAlign: "center",
                                }}
                            >
                                <div style={{ fontSize: "64px", marginBottom: "16px" }}>📂</div>
                                <div style={{ fontSize: "18px", fontWeight: "600", color: "#6b7280", marginBottom: "8px" }}>
                                    No Categories Yet
                                </div>
                                <div style={{ fontSize: "14px", color: "#9ca3af" }}>
                                    Click "Classify" below to auto-discover categories from your documents
                                </div>
                            </div>
                        )}

                        {/* Actions */}
                        <button
                            onClick={handleClassify}
                            disabled={classifying || !embeddingsReady}
                            style={{
                                width: "100%",
                                padding: "14px",
                                background: embeddingsReady ? "#3b82f6" : "#9ca3af",
                                color: "white",
                                border: "none",
                                borderRadius: "8px",
                                fontSize: "16px",
                                fontWeight: "600",
                                cursor: embeddingsReady && !classifying ? "pointer" : "not-allowed",
                            }}
                        >
                            {classifying ? "🔄 Discovering Categories..." : embeddingsReady ? "🤖 Classify Documents" : "⚠️ Generate Embeddings First"}
                        </button>

                        {/* Results */}
                        {clusters && (
                            <div
                                style={{
                                    marginTop: "16px",
                                    padding: "12px",
                                    background: "#dcfce7",
                                    border: "1px solid #86efac",
                                    borderRadius: "8px",
                                    color: "#16a34a",
                                    fontSize: "14px",
                                    textAlign: "center",
                                }}
                            >
                                ✅ Discovered {clusters.length} categories! Refreshing...
                            </div>
                        )}

                        {!embeddingsReady && (
                            <div
                                style={{
                                    marginTop: "16px",
                                    padding: "12px",
                                    background: "#fef3c7",
                                    border: "1px solid #fde047",
                                    borderRadius: "8px",
                                    color: "#92400e",
                                    fontSize: "13px",
                                    textAlign: "center",
                                }}
                            >
                                ⚠️ Please generate embeddings first using the button above
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
