import { XMarkIcon } from "@heroicons/react/24/outline";

/**
 * Active Filters Component
 * Displays currently active filters as removable chips
 */
export default function ActiveFilters({ activeFilters = {}, onRemoveFilter, onClearAll }) {
    // Generate filter chips
    const filterChips = [];

    // Type filters
    if (activeFilters.types?.length > 0) {
        activeFilters.types.forEach(type => {
            filterChips.push({
                key: `type-${type}`,
                label: `Type: ${type.toUpperCase()}`,
                onRemove: () => {
                    const newTypes = activeFilters.types.filter(t => t !== type);
                    onRemoveFilter({ ...activeFilters, types: newTypes });
                },
            });
        });
    }

    // Date range filter
    if (activeFilters.dateRange && activeFilters.dateRange !== "all") {
        const dateLabels = {
            today: "Today",
            week: "Last 7 Days",
            month: "Last 30 Days",
            "6months": "Last 6 Months",
            year: "Last Year",
            custom: "Custom Date Range",
        };

        filterChips.push({
            key: "date-range",
            label: `Date: ${dateLabels[activeFilters.dateRange] || "Custom"}`,
            onRemove: () => {
                const { dateRange, dateFrom, customDateFrom, customDateTo, ...rest } = activeFilters;
                onRemoveFilter({ ...rest, dateRange: "all" });
            },
        });
    }

    // Language filters
    if (activeFilters.languages?.length > 0) {
        activeFilters.languages.forEach(language => {
            filterChips.push({
                key: `language-${language}`,
                label: `Language: ${language}`,
                onRemove: () => {
                    const newLanguages = activeFilters.languages.filter(l => l !== language);
                    onRemoveFilter({ ...activeFilters, languages: newLanguages });
                },
            });
        });
    }

    // Tag filters
    if (activeFilters.tags?.length > 0) {
        activeFilters.tags.forEach(tag => {
            filterChips.push({
                key: `tag-${tag}`,
                label: `Tag: ${tag}`,
                onRemove: () => {
                    const newTags = activeFilters.tags.filter(t => t !== tag);
                    onRemoveFilter({ ...activeFilters, tags: newTags });
                },
            });
        });
    }

    // Source filters
    if (activeFilters.sources?.length > 0) {
        activeFilters.sources.forEach(source => {
            filterChips.push({
                key: `source-${source}`,
                label: `Source: ${source}`,
                onRemove: () => {
                    const newSources = activeFilters.sources.filter(s => s !== source);
                    onRemoveFilter({ ...activeFilters, sources: newSources });
                },
            });
        });
    }

    // Don't render if no active filters
    if (filterChips.length === 0) {
        return null;
    }

    return (
        <div className="faceted-active-filters">
            <div className="faceted-active-filters-header">
                <h4 className="faceted-active-filters-title">
                    Active Filters ({filterChips.length})
                </h4>
                <button onClick={onClearAll} className="faceted-clear-all-btn">
                    Clear All
                </button>
            </div>

            <div className="faceted-active-filters-chips">
                {filterChips.map(chip => (
                    <div key={chip.key} className="faceted-filter-chip">
                        <span>{chip.label}</span>
                        <button
                            onClick={chip.onRemove}
                            className="faceted-filter-chip-remove"
                            aria-label={`Remove ${chip.label} filter`}
                        >
                            <XMarkIcon />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
