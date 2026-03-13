import { useState, useEffect } from "react";
import { MagnifyingGlassIcon, XMarkIcon, AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { useSemanticSearch } from "../hooks/useSemanticSearch";
import SemanticSearchResults from "./SemanticSearchResults";

/**
 * Semantic Search Component
 * Provides natural language search interface with filters
 */
export default function SemanticSearch({ onClose }) {
    const {
        query,
        results,
        loading,
        error,
        filters,
        topK,
        status,
        handleQueryChange,
        updateFilters,
        updateTopK,
        clearSearch,
        fetchStatus,
    } = useSemanticSearch();

    const [showFilters, setShowFilters] = useState(false);
    const [localFilters, setLocalFilters] = useState({
        fileType: "",
        category: "",
        tags: [],
        dateFrom: "",
        dateTo: "",
    });

    // Fetch status on mount
    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    // Handle filter changes
    const handleFilterChange = (key, value) => {
        setLocalFilters(prev => ({
            ...prev,
            [key]: value,
        }));
    };

    // Apply filters
    const applyFilters = () => {
        const cleanFilters = {};

        if (localFilters.fileType) {cleanFilters.fileType = localFilters.fileType;}
        if (localFilters.category) {cleanFilters.category = localFilters.category;}
        if (localFilters.tags.length > 0) {cleanFilters.tags = localFilters.tags;}
        if (localFilters.dateFrom) {cleanFilters.dateFrom = localFilters.dateFrom;}
        if (localFilters.dateTo) {cleanFilters.dateTo = localFilters.dateTo;}

        updateFilters(cleanFilters);
        setShowFilters(false);
    };

    // Clear all filters
    const clearFilters = () => {
        setLocalFilters({
            fileType: "",
            category: "",
            tags: [],
            dateFrom: "",
            dateTo: "",
        });
        updateFilters({});
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                    <div className="flex items-center gap-2">
                        <MagnifyingGlassIcon className="h-6 w-6 text-blue-600" />
                        <h2 className="text-xl font-semibold text-gray-900">Semantic Search</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                {/* Status Bar */}
                {status && (
                    <div className="px-4 py-2 bg-blue-50 border-b text-sm text-gray-700">
                        <span className="font-medium">{status.indexedDocuments}</span> of{" "}
                        <span className="font-medium">{status.totalDocuments}</span> documents indexed
                        {status.pendingDocuments > 0 && (
                            <span className="ml-2 text-orange-600">
                                ({status.pendingDocuments} pending)
                            </span>
                        )}
                    </div>
                )}

                {/* Search Input */}
                <div className="p-4 border-b">
                    <div className="flex gap-2">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => handleQueryChange(e.target.value)}
                                placeholder="Search using natural language (e.g., 'financial reports from last quarter')"
                                className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                            {query && (
                                <button
                                    onClick={clearSearch}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <XMarkIcon className="h-5 w-5" />
                                </button>
                            )}
                        </div>
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`px-4 py-2 rounded-lg border transition-colors ${showFilters
                                    ? "bg-blue-600 text-white border-blue-600"
                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                }`}
                        >
                            <AdjustmentsHorizontalIcon className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Filters Panel */}
                    {showFilters && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        File Type
                                    </label>
                                    <select
                                        value={localFilters.fileType}
                                        onChange={(e) => handleFilterChange("fileType", e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">All Types</option>
                                        <option value="pdf">PDF</option>
                                        <option value="docx">Word</option>
                                        <option value="txt">Text</option>
                                        <option value="xlsx">Excel</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Category
                                    </label>
                                    <input
                                        type="text"
                                        value={localFilters.category}
                                        onChange={(e) => handleFilterChange("category", e.target.value)}
                                        placeholder="e.g., Finance, Reports"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Date From
                                    </label>
                                    <input
                                        type="date"
                                        value={localFilters.dateFrom}
                                        onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Date To
                                    </label>
                                    <input
                                        type="date"
                                        value={localFilters.dateTo}
                                        onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-2 justify-end">
                                <button
                                    onClick={clearFilters}
                                    className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                                >
                                    Clear
                                </button>
                                <button
                                    onClick={applyFilters}
                                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    Apply Filters
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Results */}
                <div className="flex-1 overflow-y-auto p-4">
                    {loading && (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                            <p className="font-medium">Error</p>
                            <p className="text-sm">{error}</p>
                        </div>
                    )}

                    {!loading && !error && query && results.length === 0 && (
                        <div className="text-center py-12 text-gray-500">
                            <MagnifyingGlassIcon className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                            <p>No results found for "{query}"</p>
                            <p className="text-sm mt-1">Try adjusting your search or filters</p>
                        </div>
                    )}

                    {!loading && !error && !query && (
                        <div className="text-center py-12 text-gray-500">
                            <MagnifyingGlassIcon className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                            <p>Enter a search query to find documents</p>
                            <p className="text-sm mt-1">Use natural language to describe what you're looking for</p>
                        </div>
                    )}

                    {!loading && !error && results.length > 0 && (
                        <SemanticSearchResults results={results} query={query} />
                    )}
                </div>
            </div>
        </div>
    );
}
