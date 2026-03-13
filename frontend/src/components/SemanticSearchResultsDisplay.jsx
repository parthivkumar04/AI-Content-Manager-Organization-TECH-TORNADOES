import React from "react";
import EntityTags from "./EntityTags";

/**
 * SemanticSearchResultsDisplay Component
 * 
 * Displays semantic search results in the same card layout as Library
 * Features:
 * - Similarity score badges (color-coded)
 * - Highlighted relevant text excerpts
 * - Same card layout as regular Library view
 * - Click to open document detail view
 * 
 * Props:
 * - results: Array of search results with similarity scores
 * - query: The search query string
 * - onFileClick: Callback function to handle file clicks (opens modal)
 */
export default function SemanticSearchResultsDisplay({ results, query, onFileClick }) {
    // Get color for similarity score
    const getScoreColor = (score) => {
        if (score >= 0.8) {return { bg: "#dcfce7", text: "#16a34a", label: "Excellent" };}
        if (score >= 0.6) {return { bg: "#d1fae5", text: "#059669", label: "Good" };}
        if (score >= 0.4) {return { bg: "#fef3c7", text: "#d97706", label: "Fair" };}
        if (score >= 0.2) {return { bg: "#fed7aa", text: "#c2410c", label: "Poor" };}
        return { bg: "#fee2e2", text: "#dc2626", label: "Low" };
    };

    const handleCardClick = (file) => {
        // Use the provided callback to open the file
        if (onFileClick) {
            onFileClick(file);
        } else {
            console.error("No onFileClick handler provided to SemanticSearchResultsDisplay");
        }
    };

    if (!results || results.length === 0) {
        return (
            <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                <p style={{ fontSize: "16px", marginBottom: "8px" }}>No results found for "{query}"</p>
                <p style={{ fontSize: "14px" }}>Try adjusting your search query or use different keywords</p>
            </div>
        );
    }

    return (
        <div>
            <p style={{ marginBottom: "15px", color: "#6b7280", fontSize: "14px" }}>
                Found {results.length} relevant document{results.length !== 1 ? "s" : ""} using AI semantic search
            </p>

            <div className="grid">
                {results.map((result, i) => {
                    const scoreInfo = getScoreColor(result.similarityScore || result.score || 0);

                    return (
                        <div
                            key={i}
                            className="card"
                            onClick={() => handleCardClick(result)}
                            style={{
                                cursor: "pointer",
                                position: "relative",
                                border: "2px solid #e5e7eb",
                                transition: "all 0.2s",
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = "#8b5cf6";
                                e.currentTarget.style.boxShadow = "0 4px 12px rgba(139, 92, 246, 0.15)";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = "#e5e7eb";
                                e.currentTarget.style.boxShadow = "none";
                            }}
                        >
                            {/* Similarity Score Badge - ENHANCED */}
                            <div
                                style={{
                                    position: "absolute",
                                    top: "10px",
                                    right: "10px",
                                    background: scoreInfo.bg,
                                    color: scoreInfo.text,
                                    padding: "8px 14px",
                                    borderRadius: "16px",
                                    fontSize: "13px",
                                    fontWeight: "600",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    gap: "2px",
                                    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                                    border: `2px solid ${scoreInfo.text}`,
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    <span style={{ fontSize: "18px" }}>⭐</span>
                                    <span style={{ fontSize: "18px", fontWeight: "700" }}>
                                        {result.similarityPercentage || Math.round((result.similarityScore || result.similarity || result.score || 0) * 100)}%
                                    </span>
                                </div>
                                <span style={{ fontSize: "10px", opacity: 0.9, fontWeight: "500" }}>
                                    {result.relevanceLabel || scoreInfo.label}
                                </span>
                            </div>

                            {/* File Name - FIXED OVERFLOW */}
                            <h3 style={{
                                marginTop: "8px",
                                marginBottom: "8px",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: "100%",
                            }}>
                                {result.fileName || result.name}
                            </h3>

                            {/* Metadata */}
                            <div style={{ display: "flex", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
                                <p style={{ margin: 0, fontSize: "13px" }}>
                                    <b>Type:</b> {result.fileType || result.type}
                                </p>
                                {(result.category || result.metadata?.category) && (
                                    <span
                                        style={{
                                            background: "#dbeafe",
                                            color: "#1e40af",
                                            padding: "2px 8px",
                                            borderRadius: "4px",
                                            fontSize: "12px",
                                            fontWeight: "500",
                                        }}
                                    >
                                        {result.category || result.metadata?.category}
                                    </span>
                                )}
                                {(result.language || result.metadata?.language) && (
                                    <p style={{ margin: 0, fontSize: "13px" }}>
                                        <b>Language:</b> {result.language || result.metadata?.language}
                                    </p>
                                )}
                            </div>

                            {/* Entity Tags (NER) */}
                            {result.entities && result.entities.length > 0 && (
                                <EntityTags entities={result.entities} maxVisible={4} />
                            )}

                            {/* Excerpt with highlighting - FIXED OVERFLOW */}
                            <p
                                style={{
                                    display: "-webkit-box",
                                    WebkitLineClamp: 3,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    fontSize: "14px",
                                    lineHeight: "1.5",
                                    color: "#374151",
                                    background: "#faf5ff",
                                    padding: "8px",
                                    borderRadius: "4px",
                                    border: "1px solid #e9d5ff",
                                    wordWrap: "break-word",
                                    wordBreak: "break-word",
                                    whiteSpace: "normal",
                                }}
                            >
                                {result.excerpt || result.textSnippet || result.textPreview || "No preview available"}
                            </p>

                            {/* Tags if available */}
                            {result.tags && result.tags.length > 0 && (
                                <div style={{ marginTop: "10px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                    {result.tags.slice(0, 3).map((tag, idx) => (
                                        <span
                                            key={idx}
                                            style={{
                                                background: "#f3f4f6",
                                                color: "#4b5563",
                                                padding: "2px 8px",
                                                borderRadius: "4px",
                                                fontSize: "11px",
                                            }}
                                        >
                                            #{tag}
                                        </span>
                                    ))}
                                    {result.tags.length > 3 && (
                                        <span style={{ fontSize: "11px", color: "#9ca3af" }}>
                                            +{result.tags.length - 3} more
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* Match Quality Indicator */}
                            <div
                                style={{
                                    marginTop: "10px",
                                    paddingTop: "10px",
                                    borderTop: "1px solid #e5e7eb",
                                    fontSize: "12px",
                                    color: scoreInfo.text,
                                    fontWeight: "500",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                }}
                            >
                                <span>🎯</span>
                                <span>{result.relevanceLabel || scoreInfo.label} match</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
