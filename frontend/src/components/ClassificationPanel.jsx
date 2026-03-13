import React, { useState, useEffect } from "react";
import { getSuggestions, classifyDocument, overrideCategory } from "../api/classificationApi";
import CategoryBadge from "./CategoryBadge";

/**
 * ClassificationPanel Component
 * 
 * Shows classification details for a document with suggestions and override options
 * 
 * Props:
 * - documentId: string - Document ID or filename
 * - currentCategory: string - Current category
 * - confidence: number - Current confidence score (optional)
 * - onCategoryChange: function - Callback when category changes
 */
export default function ClassificationPanel({
    documentId,
    currentCategory = "Uncategorized",
    confidence,
    onCategoryChange
}) {
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [reclassifying, setReclassifying] = useState(false);
    const [error, setError] = useState(null);
    const [showOverride, setShowOverride] = useState(false);
    const [newCategory, setNewCategory] = useState("");

    // Load suggestions on mount
    useEffect(() => {
        loadSuggestions();
    }, [documentId]);

    const loadSuggestions = async () => {
        if (!documentId) {return;}

        setLoading(true);
        setError(null);

        try {
            const response = await getSuggestions(documentId, 3);
            if (response.success) {
                setSuggestions(response.suggestions || []);
            }
        } catch (err) {
            console.error("Error loading suggestions:", err);
            setError("Failed to load suggestions");
        } finally {
            setLoading(false);
        }
    };

    const handleReclassify = async () => {
        setReclassifying(true);
        setError(null);

        try {
            const response = await classifyDocument(documentId);
            if (response.success) {
                if (onCategoryChange) {
                    onCategoryChange(response.category, response.confidence);
                }
                // Reload suggestions
                await loadSuggestions();
            }
        } catch (err) {
            console.error("Error reclassifying:", err);
            setError("Failed to reclassify document");
        } finally {
            setReclassifying(false);
        }
    };

    const handleOverride = async (category) => {
        try {
            const response = await overrideCategory(documentId, category);
            if (response.success) {
                if (onCategoryChange) {
                    onCategoryChange(category, null);
                }
                setShowOverride(false);
                setNewCategory("");
            }
        } catch (err) {
            console.error("Error overriding category:", err);
            setError("Failed to update category");
        }
    };

    const handleSuggestionClick = (suggestion) => {
        handleOverride(suggestion.category);
    };

    return (
        <div
            style={{
                background: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                padding: "16px",
            }}
        >
            <h3 style={{ margin: "0 0 12px 0", fontSize: "16px", fontWeight: "600" }}>
                🏷️ Classification
            </h3>

            {/* Current Category */}
            <div style={{ marginBottom: "16px" }}>
                <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "6px" }}>
                    Current Category
                </div>
                <CategoryBadge
                    category={currentCategory}
                    confidence={confidence}
                    size="large"
                />
            </div>

            {/* Suggestions */}
            {loading ? (
                <div style={{ textAlign: "center", padding: "20px", color: "#6b7280" }}>
                    Loading suggestions...
                </div>
            ) : suggestions.length > 0 ? (
                <div style={{ marginBottom: "16px" }}>
                    <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "8px" }}>
                        Alternative Suggestions
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        {suggestions.map((suggestion, index) => (
                            <button
                                key={index}
                                onClick={() => handleSuggestionClick(suggestion)}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "8px 12px",
                                    background: "#fff",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "13px",
                                    transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.background = "#f3f4f6";
                                    e.target.style.borderColor = "#3b82f6";
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.background = "#fff";
                                    e.target.style.borderColor = "#e5e7eb";
                                }}
                            >
                                <span style={{ fontWeight: "500" }}>{suggestion.category}</span>
                                <span style={{ color: "#6b7280", fontSize: "12px" }}>
                                    {suggestion.confidencePercentage}%
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            ) : null}

            {/* Actions */}
            <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button
                    onClick={handleReclassify}
                    disabled={reclassifying}
                    style={{
                        flex: 1,
                        padding: "8px 12px",
                        background: "#3b82f6",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "13px",
                        fontWeight: "500",
                        cursor: reclassifying ? "not-allowed" : "pointer",
                        opacity: reclassifying ? 0.6 : 1,
                    }}
                >
                    {reclassifying ? "Reclassifying..." : "🔄 Reclassify"}
                </button>

                <button
                    onClick={() => setShowOverride(!showOverride)}
                    style={{
                        flex: 1,
                        padding: "8px 12px",
                        background: "#fff",
                        color: "#3b82f6",
                        border: "1px solid #3b82f6",
                        borderRadius: "6px",
                        fontSize: "13px",
                        fontWeight: "500",
                        cursor: "pointer",
                    }}
                >
                    ✏️ Change
                </button>
            </div>

            {/* Manual Override Input */}
            {showOverride && (
                <div style={{ marginTop: "12px" }}>
                    <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="Enter category name..."
                        style={{
                            width: "100%",
                            padding: "8px 12px",
                            border: "1px solid #e5e7eb",
                            borderRadius: "6px",
                            fontSize: "13px",
                            marginBottom: "8px",
                        }}
                        onKeyPress={(e) => {
                            if (e.key === "Enter" && newCategory.trim()) {
                                handleOverride(newCategory.trim());
                            }
                        }}
                    />
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button
                            onClick={() => handleOverride(newCategory.trim())}
                            disabled={!newCategory.trim()}
                            style={{
                                flex: 1,
                                padding: "6px 12px",
                                background: "#10b981",
                                color: "white",
                                border: "none",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: "500",
                                cursor: newCategory.trim() ? "pointer" : "not-allowed",
                                opacity: newCategory.trim() ? 1 : 0.5,
                            }}
                        >
                            Save
                        </button>
                        <button
                            onClick={() => {
                                setShowOverride(false);
                                setNewCategory("");
                            }}
                            style={{
                                flex: 1,
                                padding: "6px 12px",
                                background: "#fff",
                                color: "#6b7280",
                                border: "1px solid #e5e7eb",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: "500",
                                cursor: "pointer",
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div
                    style={{
                        marginTop: "12px",
                        padding: "8px 12px",
                        background: "#fee2e2",
                        border: "1px solid #fecaca",
                        borderRadius: "6px",
                        color: "#dc2626",
                        fontSize: "12px",
                    }}
                >
                    {error}
                </div>
            )}
        </div>
    );
}
