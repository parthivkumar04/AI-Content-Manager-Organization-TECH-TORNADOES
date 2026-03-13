/**
 * Utility functions for filtering search results
 */

/**
 * Apply faceted filters to search results
 * @param {Array} results - Array of search results
 * @param {Object} filters - Active filters object
 * @returns {Array} Filtered results
 */
export function applyFilters(results, filters) {
    if (!results || results.length === 0) {return [];}
    if (!filters || Object.keys(filters).length === 0) {return results;}

    return results.filter(result => {
        // Type filter (OR logic within types)
        if (filters.types?.length > 0) {
            if (!filters.types.includes(result.fileType)) {
                return false;
            }
        }

        // Language filter (OR logic within languages)
        if (filters.languages?.length > 0) {
            if (!filters.languages.includes(result.language)) {
                return false;
            }
        }

        // Tags filter (OR logic within tags - match any)
        if (filters.tags?.length > 0) {
            const resultTags = result.tags || [];
            const hasMatchingTag = filters.tags.some(tag =>
                resultTags.includes(tag)
            );
            if (!hasMatchingTag) {
                return false;
            }
        }

        // Source filter (OR logic within sources)
        if (filters.sources?.length > 0) {
            if (!filters.sources.includes(result.source)) {
                return false;
            }
        }

        // Date filter
        if (filters.dateRange && filters.dateRange !== "all") {
            const resultDate = new Date(result.createdAt);

            if (filters.dateRange === "custom") {
                // Custom date range
                if (filters.customDateFrom) {
                    const fromDate = new Date(filters.customDateFrom);
                    fromDate.setHours(0, 0, 0, 0);
                    if (resultDate < fromDate) {return false;}
                }
                if (filters.customDateTo) {
                    const toDate = new Date(filters.customDateTo);
                    toDate.setHours(23, 59, 59, 999);
                    if (resultDate > toDate) {return false;}
                }
            } else if (filters.dateFrom) {
                // Predefined date range
                const fromDate = new Date(filters.dateFrom);
                if (resultDate < fromDate) {return false;}
            }
        }

        return true;
    });
}

/**
 * Extract facets (unique values with counts) from results
 * @param {Array} results - Array of search results
 * @returns {Object} Facets object with counts
 */
export function extractFacets(results) {
    const facets = {
        types: {},
        languages: {},
        tags: {},
        sources: {},
    };

    if (!results || results.length === 0) {return facets;}

    results.forEach(result => {
        // Count types
        if (result.fileType) {
            facets.types[result.fileType] = (facets.types[result.fileType] || 0) + 1;
        }

        // Count languages
        if (result.language) {
            facets.languages[result.language] = (facets.languages[result.language] || 0) + 1;
        }

        // Count tags
        if (result.tags && Array.isArray(result.tags)) {
            result.tags.forEach(tag => {
                facets.tags[tag] = (facets.tags[tag] || 0) + 1;
            });
        }

        // Count sources
        if (result.source) {
            facets.sources[result.source] = (facets.sources[result.source] || 0) + 1;
        }
    });

    return facets;
}

/**
 * Get date range filter options
 * @returns {Array} Array of date range options
 */
export function getDateRangeOptions() {
    return [
        { value: "all", label: "All Time" },
        { value: "today", label: "Today" },
        { value: "week", label: "Last 7 Days" },
        { value: "month", label: "Last 30 Days" },
        { value: "6months", label: "Last 6 Months" },
        { value: "year", label: "Last Year" },
        { value: "custom", label: "Custom Range" },
    ];
}

/**
 * Calculate date from range
 * @param {string} range - Date range identifier
 * @returns {Date|null} Date object or null
 */
export function getDateFromRange(range) {
    const now = new Date();

    switch (range) {
        case "today":
            return new Date(now.setHours(0, 0, 0, 0));
        case "week":
            return new Date(now.setDate(now.getDate() - 7));
        case "month":
            return new Date(now.setMonth(now.getMonth() - 1));
        case "6months":
            return new Date(now.setMonth(now.getMonth() - 6));
        case "year":
            return new Date(now.setFullYear(now.getFullYear() - 1));
        case "all":
        default:
            return null;
    }
}

/**
 * Format filter label for display
 * @param {string} filterType - Type of filter
 * @param {string} value - Filter value
 * @returns {string} Formatted label
 */
export function formatFilterLabel(filterType, value) {
    const labels = {
        types: "Type",
        languages: "Language",
        tags: "Tag",
        sources: "Source",
        dateRange: "Date",
    };

    const prefix = labels[filterType] || filterType;

    if (filterType === "dateRange") {
        const dateLabels = {
            today: "Today",
            week: "Last 7 Days",
            month: "Last 30 Days",
            "6months": "Last 6 Months",
            year: "Last Year",
            custom: "Custom Range",
        };
        return `${prefix}: ${dateLabels[value] || value}`;
    }

    return `${prefix}: ${value}`;
}

/**
 * Debounce function for filter changes
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Sort facet entries by count (descending)
 * @param {Object} facets - Facets object
 * @returns {Array} Sorted array of [key, count] pairs
 */
export function sortFacetsByCount(facets) {
    return Object.entries(facets).sort(([, a], [, b]) => b - a);
}

/**
 * Check if filters are empty
 * @param {Object} filters - Filters object
 * @returns {boolean} True if no filters are active
 */
export function areFiltersEmpty(filters) {
    if (!filters) {return true;}

    return (
        (!filters.types || filters.types.length === 0) &&
        (!filters.languages || filters.languages.length === 0) &&
        (!filters.tags || filters.tags.length === 0) &&
        (!filters.sources || filters.sources.length === 0) &&
        (!filters.dateRange || filters.dateRange === "all")
    );
}

/**
 * Merge filters (useful for combining multiple filter sources)
 * @param {Object} filters1 - First filters object
 * @param {Object} filters2 - Second filters object
 * @returns {Object} Merged filters
 */
export function mergeFilters(filters1, filters2) {
    return {
        types: [...new Set([...(filters1.types || []), ...(filters2.types || [])])],
        languages: [...new Set([...(filters1.languages || []), ...(filters2.languages || [])])],
        tags: [...new Set([...(filters1.tags || []), ...(filters2.tags || [])])],
        sources: [...new Set([...(filters1.sources || []), ...(filters2.sources || [])])],
        dateRange: filters2.dateRange || filters1.dateRange || "all",
        dateFrom: filters2.dateFrom || filters1.dateFrom,
        customDateFrom: filters2.customDateFrom || filters1.customDateFrom,
        customDateTo: filters2.customDateTo || filters1.customDateTo,
    };
}
