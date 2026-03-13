import { useState, useCallback, useEffect } from "react";
import { performSemanticSearch, getSearchStatus } from "../api/semanticSearchApi";

/**
 * Custom hook for semantic search functionality
 * Handles search state, debouncing, and API calls
 */
export function useSemanticSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({});
  const [topK, setTopK] = useState(10);
  const [status, setStatus] = useState(null);

  // Debounce timer
  const [debounceTimer, setDebounceTimer] = useState(null);

  /**
   * Perform semantic search
   */
  const search = useCallback(async (searchQuery, searchFilters = {}, searchTopK = 10) => {
    if (!searchQuery || searchQuery.trim().length === 0) {
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await performSemanticSearch({
        query: searchQuery,
        topK: searchTopK,
        filters: searchFilters,
      });

      if (response.success) {
        setResults(response.results || []);
      } else {
        setError(response.message || "Search failed");
        setResults([]);
      }
    } catch (err) {
      setError(err.message || "An error occurred during search");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Handle query change with debouncing
   */
  const handleQueryChange = useCallback((newQuery) => {
    setQuery(newQuery);

    // Clear existing timer
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // Set new timer for debounced search
    const timer = setTimeout(() => {
      if (newQuery.trim().length > 0) {
        search(newQuery, filters, topK);
      } else {
        setResults([]);
      }
    }, 500); // 500ms debounce

    setDebounceTimer(timer);
  }, [debounceTimer, filters, topK, search]);

  /**
   * Update filters and trigger search
   */
  const updateFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    if (query.trim().length > 0) {
      search(query, newFilters, topK);
    }
  }, [query, topK, search]);

  /**
   * Update topK and trigger search
   */
  const updateTopK = useCallback((newTopK) => {
    setTopK(newTopK);
    if (query.trim().length > 0) {
      search(query, filters, newTopK);
    }
  }, [query, filters, search]);

  /**
   * Clear search results
   */
  const clearSearch = useCallback(() => {
    setQuery("");
    setResults([]);
    setError(null);
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
  }, [debounceTimer]);

  /**
   * Fetch search status
   */
  const fetchStatus = useCallback(async () => {
    try {
      const response = await getSearchStatus();
      if (response.success) {
        setStatus(response.status);
      }
    } catch (err) {
      console.error("Failed to fetch status:", err);
    }
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [debounceTimer]);

  return {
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
    search,
    fetchStatus,
  };
}
