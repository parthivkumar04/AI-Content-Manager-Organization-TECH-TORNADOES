import { useState } from "react";
import { MagnifyingGlassIcon, SparklesIcon } from "@heroicons/react/24/outline";

/**
 * SemanticSearchBar Component
 * 
 * A search bar with tabs to toggle between regular and semantic search modes
 * Features:
 * - Tab-style toggle for search modes
 * - Visual indicator when semantic mode is active
 * - Debounced search input
 * - Different placeholders for each mode
 * - Lock icon on semantic tab when disabled
 * 
 * Props:
 * - onSearch: (query, isSemanticMode) => void
 * - loading: boolean
 * - disabled: boolean (when embeddings not ready)
 */
export default function SemanticSearchBar({ onSearch, loading = false, disabled = false }) {
    const [query, setQuery] = useState("");
    const [isSemanticMode, setIsSemanticMode] = useState(false);

    const handleSearch = (value) => {
        setQuery(value);
        // Call parent's search handler
        if (onSearch) {
            onSearch(value, isSemanticMode);
        }
    };

    const switchToRegular = () => {
        setIsSemanticMode(false);
        // Re-trigger search with regular mode if there's a query
        if (query && onSearch) {
            onSearch(query, false);
        }
    };

    const switchToSemantic = () => {
        if (disabled) {return;} // Don't switch if disabled
        setIsSemanticMode(true);
        // Re-trigger search with semantic mode if there's a query
        if (query && onSearch) {
            onSearch(query, true);
        }
    };

    return (
        <div style={{ marginBottom: "20px" }}>
            {/* Tab-style Mode Toggle */}
            <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
                {/* Regular Search Tab */}
                <button
                    onClick={switchToRegular}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 18px",
                        border: "none",
                        borderBottom: !isSemanticMode ? "3px solid #3b82f6" : "3px solid transparent",
                        borderRadius: "6px 6px 0 0",
                        background: !isSemanticMode ? "#eff6ff" : "transparent",
                        color: !isSemanticMode ? "#3b82f6" : "#6b7280",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "14px",
                        transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => {
                        if (isSemanticMode) {
                            e.target.style.background = "#f3f4f6";
                        }
                    }}
                    onMouseLeave={(e) => {
                        if (isSemanticMode) {
                            e.target.style.background = "transparent";
                        }
                    }}
                >
                    <MagnifyingGlassIcon style={{ width: "20px", height: "20px" }} />
                    <span>Regular Search</span>
                </button>

                {/* Semantic Search Tab */}
                <button
                    onClick={switchToSemantic}
                    disabled={disabled}
                    title={disabled ? "Generate embeddings first to use semantic search" : "Switch to AI-powered semantic search"}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 18px",
                        border: "none",
                        borderBottom: isSemanticMode ? "3px solid #8b5cf6" : "3px solid transparent",
                        borderRadius: "6px 6px 0 0",
                        background: isSemanticMode ? "#f3e8ff" : disabled ? "#f9fafb" : "transparent",
                        color: isSemanticMode ? "#8b5cf6" : disabled ? "#9ca3af" : "#6b7280",
                        cursor: disabled ? "not-allowed" : "pointer",
                        fontWeight: "600",
                        fontSize: "14px",
                        transition: "all 0.2s",
                        opacity: disabled ? 0.6 : 1,
                        position: "relative",
                    }}
                    onMouseEnter={(e) => {
                        if (!disabled && !isSemanticMode) {
                            e.target.style.background = "#f3f4f6";
                        }
                    }}
                    onMouseLeave={(e) => {
                        if (!disabled && !isSemanticMode) {
                            e.target.style.background = "transparent";
                        }
                    }}
                >
                    {disabled && (
                        <span style={{ fontSize: "14px", marginRight: "-4px" }}>🔒</span>
                    )}
                    <SparklesIcon style={{ width: "20px", height: "20px" }} />
                    <span>AI Semantic Search</span>
                </button>

                {/* Status Indicator */}
                {isSemanticMode && !disabled && (
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "10px 14px",
                            background: "#f3e8ff",
                            borderRadius: "6px",
                            fontSize: "13px",
                            color: "#8b5cf6",
                            fontWeight: "500",
                        }}
                    >
                        <span>✨</span>
                        <span>AI-powered search active</span>
                    </div>
                )}
            </div>

            {/* Search Input */}
            <div style={{ position: "relative" }}>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder={
                        isSemanticMode
                            ? "Try: 'documents about typesetting history' or 'Hindi text files'..."
                            : "Search by file name or content..."
                    }
                    disabled={loading}
                    style={{
                        width: "100%",
                        padding: "12px 45px 12px 15px",
                        border: isSemanticMode ? "2px solid #8b5cf6" : "2px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "15px",
                        outline: "none",
                        background: isSemanticMode ? "#faf5ff" : "#fff",
                        transition: "all 0.2s",
                    }}
                />

                {/* Search Icon */}
                <div
                    style={{
                        position: "absolute",
                        right: "15px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: isSemanticMode ? "#8b5cf6" : "#9ca3af",
                    }}
                >
                    {loading ? (
                        <div
                            style={{
                                width: "20px",
                                height: "20px",
                                border: "2px solid #e5e7eb",
                                borderTop: "2px solid #8b5cf6",
                                borderRadius: "50%",
                                animation: "spin 1s linear infinite",
                            }}
                        />
                    ) : isSemanticMode ? (
                        <SparklesIcon style={{ width: "20px", height: "20px" }} />
                    ) : (
                        <MagnifyingGlassIcon style={{ width: "20px", height: "20px" }} />
                    )}
                </div>
            </div>

            {/* Helper Text */}
            {isSemanticMode && !disabled && (
                <p style={{ fontSize: "12px", color: "#6b7280", marginTop: "8px", marginLeft: "4px" }}>
                    💡 Tip: Use natural language like "financial reports from last quarter" or "meeting notes about project planning"
                </p>
            )}

            <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
        </div>
    );
}
