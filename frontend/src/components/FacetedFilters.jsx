import { useState, useMemo } from "react";
import {
    FunnelIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    CalendarIcon,
    DocumentTextIcon,
    LanguageIcon,
    TagIcon,
    GlobeAltIcon,
} from "@heroicons/react/24/outline";

/**
 * Faceted Filters Component
 * Provides advanced filtering capabilities for search results
 */
export default function FacetedFilters({
    results = [],
    activeFilters = {},
    onFilterChange,
    onClearAll,
    className = "",
}) {
    const [expandedSections, setExpandedSections] = useState({
        type: true,
        date: false,
        language: true,
        tags: true,
        source: true,
    });

    // Toggle section expansion
    const toggleSection = (section) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section],
        }));
    };

    // Extract unique values from results with counts
    const facets = useMemo(() => {
        const types = {};
        const languages = {};
        const tags = {};
        const sources = {};

        console.log(`\n🔍 === FACETED FILTERS - EXTRACTING FACETS ===`);
        console.log(`Processing ${results.length} results...`);

        results.forEach((result, index) => {
            // Count types
            if (result.fileType) {
                types[result.fileType] = (types[result.fileType] || 0) + 1;
            }

            // Count languages
            if (result.language) {
                languages[result.language] = (languages[result.language] || 0) + 1;
            }

            // Count tags
            if (result.tags && Array.isArray(result.tags)) {
                if (index < 3) { // Log first 3 results
                    console.log(`📄 Result ${index + 1}: "${result.fileName}"`);
                    console.log(`   Tags: [${result.tags.join(', ')}]`);
                    console.log(`   Source: ${result.source || 'none'}`);
                    console.log(`   Category: ${result.category || 'none'}`);
                }
                result.tags.forEach(tag => {
                    tags[tag] = (tags[tag] || 0) + 1;
                });
            } else if (index < 3) {
                console.log(`📄 Result ${index + 1}: "${result.fileName}" - NO TAGS`);
            }

            // Count sources
            if (result.source) {
                sources[result.source] = (sources[result.source] || 0) + 1;
            }
        });

        console.log(`\n📊 Facet Summary:`);
        console.log(`   Types: ${Object.keys(types).length} unique (${Object.keys(types).join(', ')})`);
        console.log(`   Languages: ${Object.keys(languages).length} unique (${Object.keys(languages).join(', ')})`);
        console.log(`   Tags: ${Object.keys(tags).length} unique (${Object.keys(tags).join(', ')})`);
        console.log(`   Sources: ${Object.keys(sources).length} unique (${Object.keys(sources).join(', ')})`);
        console.log(`=========================\n`);

        return { types, languages, tags, sources };
    }, [results]);

    // Handle type filter toggle
    const handleTypeToggle = (type) => {
        const currentTypes = activeFilters.types || [];
        const newTypes = currentTypes.includes(type)
            ? currentTypes.filter(t => t !== type)
            : [...currentTypes, type];

        onFilterChange({ ...activeFilters, types: newTypes });
    };

    // Handle language filter toggle
    const handleLanguageToggle = (language) => {
        const currentLanguages = activeFilters.languages || [];
        const newLanguages = currentLanguages.includes(language)
            ? currentLanguages.filter(l => l !== language)
            : [...currentLanguages, language];

        onFilterChange({ ...activeFilters, languages: newLanguages });
    };

    // Handle tag filter toggle
    const handleTagToggle = (tag) => {
        const currentTags = activeFilters.tags || [];
        const newTags = currentTags.includes(tag)
            ? currentTags.filter(t => t !== tag)
            : [...currentTags, tag];

        onFilterChange({ ...activeFilters, tags: newTags });
    };

    // Handle source filter toggle
    const handleSourceToggle = (source) => {
        const currentSources = activeFilters.sources || [];
        const newSources = currentSources.includes(source)
            ? currentSources.filter(s => s !== source)
            : [...currentSources, source];

        onFilterChange({ ...activeFilters, sources: newSources });
    };

    // Handle date range change
    const handleDateRangeChange = (range) => {
        const now = new Date();
        let dateFrom = null;

        switch (range) {
            case "today":
                dateFrom = new Date(now.setHours(0, 0, 0, 0));
                break;
            case "week":
                dateFrom = new Date(now.setDate(now.getDate() - 7));
                break;
            case "month":
                dateFrom = new Date(now.setMonth(now.getMonth() - 1));
                break;
            case "6months":
                dateFrom = new Date(now.setMonth(now.getMonth() - 6));
                break;
            case "year":
                dateFrom = new Date(now.setFullYear(now.getFullYear() - 1));
                break;
            case "all":
                dateFrom = null;
                break;
            default:
                break;
        }

        onFilterChange({
            ...activeFilters,
            dateRange: range,
            dateFrom: dateFrom ? dateFrom.toISOString() : null,
        });
    };

    // Handle custom date range
    const handleCustomDateChange = (field, value) => {
        onFilterChange({
            ...activeFilters,
            dateRange: "custom",
            [field]: value,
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

    // Filter section component
    const FilterSection = ({ title, icon: Icon, section, children }) => (
        <div className="faceted-filter-section">
            <button
                onClick={() => toggleSection(section)}
                className="faceted-filter-section-header"
            >
                <div className="faceted-filter-section-title">
                    <Icon />
                    <span>{title}</span>
                </div>
                <div className="faceted-filter-section-icon">
                    {expandedSections[section] ? (
                        <ChevronUpIcon />
                    ) : (
                        <ChevronDownIcon />
                    )}
                </div>
            </button>
            {expandedSections[section] && (
                <div className="faceted-filter-section-content">{children}</div>
            )}
        </div>
    );

    // Checkbox option component
    const CheckboxOption = ({ label, count, checked, onChange }) => (
        <label className="faceted-filter-option">
            <div className="faceted-filter-option-label">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={onChange}
                />
                <span className="faceted-filter-option-text">
                    {label}
                </span>
            </div>
            <span className="faceted-filter-option-count">
                {count}
            </span>
        </label>
    );

    return (
        <div className={className}>
            {/* Header */}
            <div className="faceted-filters-header">
                <div className="faceted-filters-header-title">
                    <FunnelIcon />
                    <h3>Filters</h3>
                    {activeFilterCount > 0 && (
                        <span className="faceted-filter-count-badge">
                            {activeFilterCount}
                        </span>
                    )}
                </div>
                {activeFilterCount > 0 && (
                    <button onClick={onClearAll} className="faceted-clear-all-btn">
                        Clear All
                    </button>
                )}
            </div>

            {/* Type Filter */}
            <FilterSection title="Type" icon={DocumentTextIcon} section="type">
                {Object.entries(facets.types).length > 0 ? (
                    Object.entries(facets.types)
                        .sort(([, a], [, b]) => b - a)
                        .map(([type, count]) => (
                            <CheckboxOption
                                key={type}
                                label={type.toUpperCase()}
                                count={count}
                                checked={activeFilters.types?.includes(type) || false}
                                onChange={() => handleTypeToggle(type)}
                            />
                        ))
                ) : (
                    <p className="faceted-filter-empty">No types available</p>
                )}
            </FilterSection>

            {/* Date Filter */}
            <FilterSection title="Date Range" icon={CalendarIcon} section="date">
                <div>
                    {[
                        { value: "all", label: "All Time" },
                        { value: "today", label: "Today" },
                        { value: "week", label: "Last 7 Days" },
                        { value: "month", label: "Last 30 Days" },
                        { value: "6months", label: "Last 6 Months" },
                        { value: "year", label: "Last Year" },
                    ].map(option => (
                        <label key={option.value} className="faceted-filter-option">
                            <div className="faceted-filter-option-label">
                                <input
                                    type="radio"
                                    name="dateRange"
                                    value={option.value}
                                    checked={
                                        (activeFilters.dateRange || "all") === option.value
                                    }
                                    onChange={() => handleDateRangeChange(option.value)}
                                />
                                <span className="faceted-filter-option-text">
                                    {option.label}
                                </span>
                            </div>
                        </label>
                    ))}

                    {/* Custom Date Range */}
                    <div className="faceted-date-custom">
                        <label className="faceted-filter-option">
                            <div className="faceted-filter-option-label">
                                <input
                                    type="radio"
                                    name="dateRange"
                                    value="custom"
                                    checked={activeFilters.dateRange === "custom"}
                                    onChange={() => handleDateRangeChange("custom")}
                                />
                                <span className="faceted-filter-option-text">
                                    Custom Range
                                </span>
                            </div>
                        </label>
                        {activeFilters.dateRange === "custom" && (
                            <div className="faceted-date-custom-inputs">
                                <input
                                    type="date"
                                    value={activeFilters.customDateFrom || ""}
                                    onChange={(e) =>
                                        handleCustomDateChange("customDateFrom", e.target.value)
                                    }
                                    placeholder="From"
                                />
                                <input
                                    type="date"
                                    value={activeFilters.customDateTo || ""}
                                    onChange={(e) =>
                                        handleCustomDateChange("customDateTo", e.target.value)
                                    }
                                    placeholder="To"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </FilterSection>

            {/* Language Filter */}
            <FilterSection title="Language" icon={LanguageIcon} section="language">
                {Object.entries(facets.languages).length > 0 ? (
                    Object.entries(facets.languages)
                        .sort(([, a], [, b]) => b - a)
                        .map(([language, count]) => (
                            <CheckboxOption
                                key={language}
                                label={language}
                                count={count}
                                checked={activeFilters.languages?.includes(language) || false}
                                onChange={() => handleLanguageToggle(language)}
                            />
                        ))
                ) : (
                    <p className="faceted-filter-empty">No languages available</p>
                )}
            </FilterSection>

            {/* Tags Filter */}
            <FilterSection title="Tags" icon={TagIcon} section="tags">
                {Object.entries(facets.tags).length > 0 ? (
                    <div className="faceted-filter-scrollable">
                        {Object.entries(facets.tags)
                            .sort(([, a], [, b]) => b - a)
                            .map(([tag, count]) => (
                                <CheckboxOption
                                    key={tag}
                                    label={tag}
                                    count={count}
                                    checked={activeFilters.tags?.includes(tag) || false}
                                    onChange={() => handleTagToggle(tag)}
                                />
                            ))}
                    </div>
                ) : (
                    <p className="faceted-filter-empty">No tags available</p>
                )}
            </FilterSection>

            {/* Source Filter */}
            <FilterSection title="Source" icon={GlobeAltIcon} section="source">
                {Object.entries(facets.sources).length > 0 ? (
                    <div className="faceted-filter-scrollable">
                        {Object.entries(facets.sources)
                            .sort(([, a], [, b]) => b - a)
                            .map(([source, count]) => (
                                <CheckboxOption
                                    key={source}
                                    label={source}
                                    count={count}
                                    checked={activeFilters.sources?.includes(source) || false}
                                    onChange={() => handleSourceToggle(source)}
                                />
                            ))}
                    </div>
                ) : (
                    <p className="faceted-filter-empty">No sources available</p>
                )}
            </FilterSection>
        </div>
    );
}
