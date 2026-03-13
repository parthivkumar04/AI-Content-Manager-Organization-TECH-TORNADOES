import React from "react";

/**
 * CategoryBadge Component
 * 
 * Displays a category with optional confidence indicator
 * 
 * Props:
 * - category: string - Category name
 * - confidence: number - Confidence score (0-1, optional)
 * - color: string - Badge color (hex code, optional)
 * - editable: boolean - Show edit button (default false)
 * - onEdit: function - Callback when edit is clicked
 * - size: string - 'small' | 'medium' | 'large' (default 'medium')
 */
export default function CategoryBadge({
    category,
    confidence,
    color = "#3b82f6",
    editable = false,
    onEdit,
    size = "medium"
}) {
    if (!category || category === "Uncategorized") {
        return (
            <span
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: size === "small" ? "2px 6px" : size === "large" ? "6px 12px" : "4px 8px",
                    background: "#f3f4f6",
                    color: "#6b7280",
                    borderRadius: "4px",
                    fontSize: size === "small" ? "11px" : size === "large" ? "14px" : "12px",
                    fontWeight: "500",
                }}
            >
                <span>📂</span>
                <span>Uncategorized</span>
            </span>
        );
    }

    const showConfidence = confidence !== undefined && confidence !== null;
    const confidencePercentage = showConfidence ? Math.round(confidence * 100) : 0;

    return (
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: size === "small" ? "2px 6px" : size === "large" ? "6px 12px" : "4px 8px",
                background: color + "20", // 20% opacity
                color: color,
                border: `1px solid ${color}40`,
                borderRadius: "4px",
                fontSize: size === "small" ? "11px" : size === "large" ? "14px" : "12px",
                fontWeight: "600",
            }}
        >
            <span>{category}</span>

            {showConfidence && (
                <span
                    style={{
                        fontSize: size === "small" ? "10px" : "11px",
                        opacity: 0.8,
                        fontWeight: "500",
                    }}
                    title={`${confidencePercentage}% confidence`}
                >
                    {confidencePercentage}%
                </span>
            )}

            {editable && onEdit && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onEdit();
                    }}
                    style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        padding: "0",
                        display: "flex",
                        alignItems: "center",
                        color: color,
                        fontSize: size === "small" ? "12px" : "14px",
                    }}
                    title="Change category"
                >
                    ✏️
                </button>
            )}
        </span>
    );
}
