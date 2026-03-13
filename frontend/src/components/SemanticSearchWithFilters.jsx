import { useState, useEffect, useMemo } from "react";
import {
    MagnifyingGlassIcon,
    XMarkIcon,
    Bars3Icon,
} from "@heroicons/react/24/outline";
import "../styles/FacetedFilters.css";
import { useSemanticSearch } from "../hooks/useSemanticSearch";
import SemanticSearchResults from "./SemanticSearchResults";
import FacetedFilters from "./FacetedFilters";
import ActiveFilters from "./ActiveFilters";

/**
 * Semantic Search Component with Faceted Filtering
 * Provides natural language search with advanced filtering capabilities
 */
export default function SemanticSearchWithFilters({ onClose }) {
    const {
        query,
        results,
        loading,
        error,
        status,
        handleQueryChange,
        clearSearch,
        fetchStatus,
    } = useSemanticSearch();

    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [activeFilters, setActiveFilters] = useState({
        types: [],
        languages: [],
        tags: [],
        sources: [],
        dateRange: "all",
    });

    // Fetch status on mount
    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    // Apply client-side filtering to results
    const filteredResults = useMemo(() => {
        if (!results || results.length === 0) {return [];}

        return results.filter(result => {
            // Type filter
            if (activeFilters.types?.length > 0) {
                if (!activeFilters.types.includes(result.fileType)) {
                    return false;
                }
            }

            // Language filter
            if (activeFilters.languages?.length > 0) {
                if (!activeFilters.languages.includes(result.language)) {
                    return false;
                }
            }

            // Tags filter (OR logic within tags)
            if (activeFilters.tags?.length > 0) {
                const resultTags = result.tags || [];
                const hasMatchingTag = activeFilters.tags.some(tag =>
                    resultTags.includes(tag)
                );
                if (!hasMatchingTag) {
                    return false;
                }
            }

            // Source filter
            if (activeFilters.sources?.length > 0) {
                if (!activeFilters.sources.includes(result.source)) {
                    return false;
                }
            }

            // Date filter
            if (activeFilters.dateRange && activeFilters.dateRange !== "all") {
                const resultDate = new Date(result.createdAt);
                const now = new Date();

                if (activeFilters.dateRange === "custom") {
                    if (activeFilters.customDateFrom) {
                        const fromDate = new Date(activeFilters.customDateFrom);
                        if (resultDate < fromDate) {return false;}
                    }
                    if (activeFilters.customDateTo) {
                        const toDate = new Date(activeFilters.customDateTo);
                        toDate.setHours(23, 59, 59, 999);
                        if (resultDate > toDate) {return false;}
                    }
                } else if (activeFilters.dateFrom) {
                    const fromDate = new Date(activeFilters.dateFrom);
                    if (resultDate < fromDate) {return false;}
                }
            }

            return true;
        });
    }, [results, activeFilters]);

    // Handle filter changes
    const handleFilterChange = (newFilters) => {
        setActiveFilters(newFilters);
    };

    // Clear all filters
    const clearAllFilters = () => {
        setActiveFilters({
            types: [],
            languages: [],
            tags: [],
            sources: [],
            dateRange: "all",
        });
    };

    // Count active filters
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (activeFilters.types?.length) {count += activeFilters.types.length;}
        if (activeFilters.languages?.length) {count += activeFilters.languages.length;}
        if (activeFilters.tags?.length) {count += activeFilters.tags.length;}
        if (activeFilters.sources?.length) {count += activeFilters.sources.length;}
        if (activeFilters.dateRange && activeFilters.dateRange !== "all") {count += 1;}
        return count;
    }, [activeFilters]);

    return (
        <div className="faceted-search-overlay">
            <div className="faceted-search-modal">
                {/* Header */}
                <div className="faceted-search-header">
                    <div className="faceted-search-title">
                        <MagnifyingGlassIcon />
                        <h2>Semantic Search</h2>
                    </div>
                    <button onClick={onClose} className="faceted-search-close">
                        <XMarkIcon />
                    </button>
                </div>

                {/* Status Bar */}
                {status && (
                    <div className="faceted-search-status">
                        <span className="font-medium">{status.indexedDocuments}</span> of{" "}
                        <span className="font-medium">{status.totalDocuments}</span>{" "}
                        documents indexed
                        {status.pendingDocuments > 0 && (
                            <span className="text-orange">
                                ({status.pendingDocuments} pending)
                            </span>
                        )}
                    </div>
                )}

                {/* Search Input */}
                <div className="faceted-search-input-section">
                    <div className="faceted-search-input-wrapper">
                        <div className="faceted-search-input-container">
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => handleQueryChange(e.target.value)}
                                placeholder="Search using natural language (e.g., 'machine learning tutorials')"
                                className="faceted-search-input"
                            />
                            {query && (
                                <button onClick={clearSearch} className="faceted-search-clear">
                                    <XMarkIcon />
                                </button>
                            )}
                        </div>
                        {/* Mobile filter toggle */}
                        <button
                            onClick={() => setShowMobileFilters(!showMobileFilters)}
                            className="faceted-mobile-filter-toggle"
                        >
                            <Bars3Icon />
                            {activeFilterCount > 0 && (
                                <span className="faceted-mobile-filter-badge">
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="faceted-search-content">
                    {/* Filters Sidebar - Desktop */}
                    <div className="faceted-filters-sidebar">
                        <FacetedFilters
                            results={results}
                            activeFilters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onClearAll={clearAllFilters}
                        />
                    </div>

                    {/* Mobile Filters Drawer */}
                    {showMobileFilters && (
                        <div className="faceted-mobile-drawer-overlay">
                            <div className="faceted-mobile-drawer">
                                <div className="faceted-mobile-drawer-header">
                                    <h3 className="faceted-mobile-drawer-title">Filters</h3>
                                    <button
                                        onClick={() => setShowMobileFilters(false)}
                                        className="faceted-mobile-drawer-close"
                                    >
                                        <XMarkIcon />
                                    </button>
                                </div>
                                <FacetedFilters
                                    results={results}
                                    activeFilters={activeFilters}
                                    onFilterChange={handleFilterChange}
                                    onClearAll={clearAllFilters}
                                />
                            </div>
                        </div>
                    )}

                    {/* Results Area */}
                    <div className="faceted-results-area">
                        {/* Active Filters */}
                        {activeFilterCount > 0 && (
                            <div style={{ marginBottom: "16px" }}>
                                <ActiveFilters
                                    activeFilters={activeFilters}
                                    onRemoveFilter={handleFilterChange}
                                    onClearAll={clearAllFilters}
                                />
                            </div>
                        )}

                        {/* Results Count */}
                        {query && !loading && (
                            <div className="faceted-result-count">
                                Showing {filteredResults.length} of {results.length} results
                                {activeFilterCount > 0 && (
                                    <span>
                                        {" "}(with {activeFilterCount} filter
                                        {activeFilterCount !== 1 ? "s" : ""} applied)
                                    </span>
                                )}
                            </div>
                        )}

                        {/* Loading State */}
                        {loading && (
                            <div className="faceted-loading">
                                <div className="faceted-loading-spinner"></div>
                            </div>
                        )}

                        {/* Error State */}
                        {error && (
                            <div className="faceted-error">
                                <p className="faceted-error-title">Error</p>
                                <p className="faceted-error-message">{error}</p>
                            </div>
                        )}

                        {/* No Results State */}
                        {!loading && !error && query && filteredResults.length === 0 && (
                            <div className="faceted-empty">
                                <MagnifyingGlassIcon />
                                <p className="faceted-empty-title">No results found</p>
                                {activeFilterCount > 0 ? (
                                    <div>
                                        <p className="faceted-empty-message">
                                            Try removing some filters to see more results
                                        </p>
                                        <button
                                            onClick={clearAllFilters}
                                            className="faceted-empty-action"
                                        >
                                            Clear All Filters
                                        </button>
                                    </div>
                                ) : (
                                    <p className="faceted-empty-message">
                                        Try adjusting your search query
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Empty State */}
                        {!loading && !error && !query && (
                            <div className="faceted-empty">
                                <MagnifyingGlassIcon />
                                <p className="faceted-empty-title">Enter a search query to find documents</p>
                                <p className="faceted-empty-message">
                                    Use natural language to describe what you're looking for
                                </p>
                            </div>
                        )}

                        {/* Results */}
                        {!loading && !error && filteredResults.length > 0 && (
                            <SemanticSearchResults
                                results={filteredResults}
                                query={query}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
