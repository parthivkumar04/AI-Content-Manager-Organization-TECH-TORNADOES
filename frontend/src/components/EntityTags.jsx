import React, { useState } from "react";

/**
 * EntityTags Component
 * 
 * Displays NER entity tags (persons, orgs, dates, locations) in red color
 * Shows first 4-5 tags with "..." to expand and see all
 * 
 * Props:
 * - entities: Array of entity objects { type, value, icon }
 * - maxVisible: Maximum number of tags to show initially (default: 4)
 */
export default function EntityTags({ entities = [], maxVisible = 4 }) {
    const [showAll, setShowAll] = useState(false);

    if (!entities || entities.length === 0) {
        return null;
    }

    const visibleEntities = showAll ? entities : entities.slice(0, maxVisible);
    const hasMore = entities.length > maxVisible;

    return (
        <div style={{ marginTop: "8px", display: "flex", flexWrap: "wrap", gap: "4px", alignItems: "center" }}>
            {visibleEntities.map((entity, idx) => (
                <span
                    key={idx}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "2px",
                        background: "#ffebee",
                        color: "#c62828",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "500",
                        border: "1px solid #ef9a9a",
                    }}
                    title={`${entity.type}: ${entity.value}`}
                >
                    <span style={{ fontSize: "10px" }}>{entity.icon}</span>
                    <span>{entity.value}</span>
                </span>
            ))}

            {hasMore && !showAll && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        setShowAll(true);
                    }}
                    style={{
                        background: "transparent",
                        border: "none",
                        color: "#c62828",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: "600",
                        padding: "2px 4px",
                    }}
                    title={`Show ${entities.length - maxVisible} more entities`}
                >
                    +{entities.length - maxVisible} more...
                </button>
            )}

            {showAll && hasMore && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        setShowAll(false);
                    }}
                    style={{
                        background: "transparent",
                        border: "none",
                        color: "#c62828",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: "600",
                        padding: "2px 4px",
                    }}
                >
                    Show less
                </button>
            )}
        </div>
    );
}
