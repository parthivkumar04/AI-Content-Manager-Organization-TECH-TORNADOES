import { useState, useEffect, useCallback } from "react";

/**
 * Custom hook for managing filter state with URL persistence
 * Supports deep linking and browser history
 */
export function useFilterState(initialFilters = {}) {
    const [filters, setFilters] = useState(() => {
        // Try to load filters from URL on mount
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const urlFilters = {};

            // Parse types
            const types = params.get("types");
            if (types) {
                urlFilters.types = types.split(",");
            }

            // Parse languages
            const languages = params.get("languages");
            if (languages) {
                urlFilters.languages = languages.split(",");
            }

            // Parse tags
            const tags = params.get("tags");
            if (tags) {
                urlFilters.tags = tags.split(",");
            }

            // Parse sources
            const sources = params.get("sources");
            if (sources) {
                urlFilters.sources = sources.split(",");
            }

            // Parse date range
            const dateRange = params.get("dateRange");
            if (dateRange) {
                urlFilters.dateRange = dateRange;
            }

            // Parse custom dates
            const customDateFrom = params.get("customDateFrom");
            if (customDateFrom) {
                urlFilters.customDateFrom = customDateFrom;
            }

            const customDateTo = params.get("customDateTo");
            if (customDateTo) {
                urlFilters.customDateTo = customDateTo;
            }

            // Merge with initial filters
            return { ...initialFilters, ...urlFilters };
        }

        return initialFilters;
    });

    // Update URL when filters change
    useEffect(() => {
        if (typeof window === "undefined") {return;}

        const params = new URLSearchParams();

        // Add types to URL
        if (filters.types?.length > 0) {
            params.set("types", filters.types.join(","));
        }

        // Add languages to URL
        if (filters.languages?.length > 0) {
            params.set("languages", filters.languages.join(","));
        }

        // Add tags to URL
        if (filters.tags?.length > 0) {
            params.set("tags", filters.tags.join(","));
        }

        // Add sources to URL
        if (filters.sources?.length > 0) {
            params.set("sources", filters.sources.join(","));
        }

        // Add date range to URL
        if (filters.dateRange && filters.dateRange !== "all") {
            params.set("dateRange", filters.dateRange);
        }

        // Add custom dates to URL
        if (filters.customDateFrom) {
            params.set("customDateFrom", filters.customDateFrom);
        }

        if (filters.customDateTo) {
            params.set("customDateTo", filters.customDateTo);
        }

        // Update URL without page reload
        const newUrl = params.toString()
            ? `${window.location.pathname}?${params.toString()}`
            : window.location.pathname;

        window.history.replaceState({}, "", newUrl);
    }, [filters]);

    // Update filters
    const updateFilters = useCallback((newFilters) => {
        setFilters(newFilters);
    }, []);

    // Clear all filters
    const clearFilters = useCallback(() => {
        setFilters({
            types: [],
            languages: [],
            tags: [],
            sources: [],
            dateRange: "all",
        });
    }, []);

    // Remove specific filter
    const removeFilter = useCallback((filterType, value) => {
        setFilters(prev => {
            const newFilters = { ...prev };

            if (Array.isArray(newFilters[filterType])) {
                newFilters[filterType] = newFilters[filterType].filter(
                    item => item !== value
                );
            } else {
                delete newFilters[filterType];
            }

            return newFilters;
        });
    }, []);

    // Check if any filters are active
    const hasActiveFilters = useCallback(() => {
        return (
            (filters.types?.length > 0) ||
            (filters.languages?.length > 0) ||
            (filters.tags?.length > 0) ||
            (filters.sources?.length > 0) ||
            (filters.dateRange && filters.dateRange !== "all")
        );
    }, [filters]);

    // Count active filters
    const activeFilterCount = useCallback(() => {
        let count = 0;
        if (filters.types?.length) {count += filters.types.length;}
        if (filters.languages?.length) {count += filters.languages.length;}
        if (filters.tags?.length) {count += filters.tags.length;}
        if (filters.sources?.length) {count += filters.sources.length;}
        if (filters.dateRange && filters.dateRange !== "all") {count += 1;}
        return count;
    }, [filters]);

    return {
        filters,
        updateFilters,
        clearFilters,
        removeFilter,
        hasActiveFilters: hasActiveFilters(),
        activeFilterCount: activeFilterCount(),
    };
}
