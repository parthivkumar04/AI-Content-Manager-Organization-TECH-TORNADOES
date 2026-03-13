import { renderHook, act, waitFor } from '@testing-library/react';
import { useSemanticSearch } from '../hooks/useSemanticSearch';
import * as semanticSearchApi from '../api/semanticSearchApi';

// Mock the API
jest.mock('../api/semanticSearchApi');

describe('useSemanticSearch Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('initializes with default values', () => {
    const { result } = renderHook(() => useSemanticSearch());

    expect(result.current.query).toBe('');
    expect(result.current.results).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
    expect(result.current.filters).toEqual({});
    expect(result.current.topK).toBe(10);
    expect(result.current.status).toBe(null);
  });

  it('provides all expected functions', () => {
    const { result } = renderHook(() => useSemanticSearch());

    expect(typeof result.current.handleQueryChange).toBe('function');
    expect(typeof result.current.updateFilters).toBe('function');
    expect(typeof result.current.updateTopK).toBe('function');
    expect(typeof result.current.clearSearch).toBe('function');
    expect(typeof result.current.search).toBe('function');
    expect(typeof result.current.fetchStatus).toBe('function');
  });

  it('performs search successfully', async () => {
    const mockResults = [
      { documentId: '1', fileName: 'test.pdf' },
      { documentId: '2', fileName: 'test2.pdf' },
    ];

    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: true,
      results: mockResults,
    });

    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.search('test query');
    });

    expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledWith({
      query: 'test query',
      topK: 10,
      filters: {},
    });

    expect(result.current.results).toEqual(mockResults);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
  });

  it('handles search error', async () => {
    semanticSearchApi.performSemanticSearch.mockRejectedValue(
      new Error('Search failed')
    );

    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.search('test query');
    });

    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBe('Search failed');
    expect(result.current.loading).toBe(false);
  });

  it('handles search with unsuccessful response', async () => {
    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: false,
      message: 'No results found',
    });

    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.search('test query');
    });

    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBe('No results found');
  });

  it('does not search with empty query', async () => {
    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.search('');
    });

    expect(semanticSearchApi.performSemanticSearch).not.toHaveBeenCalled();
    expect(result.current.results).toEqual([]);
  });

  it('debounces query changes', async () => {
    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: true,
      results: [],
    });

    const { result } = renderHook(() => useSemanticSearch());

    act(() => {
      result.current.handleQueryChange('test');
    });

    expect(result.current.query).toBe('test');
    expect(semanticSearchApi.performSemanticSearch).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledWith({
        query: 'test',
        topK: 10,
        filters: {},
      });
    });
  });

  it('cancels previous debounce timer on new query', async () => {
    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: true,
      results: [],
    });

    const { result } = renderHook(() => useSemanticSearch());

    act(() => {
      result.current.handleQueryChange('test1');
    });

    act(() => {
      jest.advanceTimersByTime(300);
    });

    act(() => {
      result.current.handleQueryChange('test2');
    });

    act(() => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledTimes(1);
      expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledWith({
        query: 'test2',
        topK: 10,
        filters: {},
      });
    });
  });

  it('clears results when query is empty after debounce', () => {
    const { result } = renderHook(() => useSemanticSearch());

    act(() => {
      result.current.handleQueryChange('');
    });

    act(() => {
      jest.advanceTimersByTime(500);
    });

    expect(semanticSearchApi.performSemanticSearch).not.toHaveBeenCalled();
    expect(result.current.results).toEqual([]);
  });

  it('updates filters and triggers search', async () => {
    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: true,
      results: [],
    });

    const { result } = renderHook(() => useSemanticSearch());

    // Set a query first
    act(() => {
      result.current.handleQueryChange('test');
    });

    act(() => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalled();
    });

    // Update filters
    await act(async () => {
      result.current.updateFilters({ fileType: 'pdf' });
    });

    expect(result.current.filters).toEqual({ fileType: 'pdf' });
    expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledWith({
      query: 'test',
      topK: 10,
      filters: { fileType: 'pdf' },
    });
  });

  it('does not search when updating filters without query', async () => {
    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      result.current.updateFilters({ fileType: 'pdf' });
    });

    expect(result.current.filters).toEqual({ fileType: 'pdf' });
    expect(semanticSearchApi.performSemanticSearch).not.toHaveBeenCalled();
  });

  it('updates topK and triggers search', async () => {
    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: true,
      results: [],
    });

    const { result } = renderHook(() => useSemanticSearch());

    // Set a query first
    act(() => {
      result.current.handleQueryChange('test');
    });

    act(() => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalled();
    });

    // Update topK
    await act(async () => {
      result.current.updateTopK(20);
    });

    expect(result.current.topK).toBe(20);
    expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledWith({
      query: 'test',
      topK: 20,
      filters: {},
    });
  });

  it('clears search state', () => {
    const { result } = renderHook(() => useSemanticSearch());

    act(() => {
      result.current.handleQueryChange('test');
    });

    act(() => {
      result.current.clearSearch();
    });

    expect(result.current.query).toBe('');
    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBe(null);
  });

  it('fetches status successfully', async () => {
    const mockStatus = {
      indexedDocuments: 50,
      totalDocuments: 100,
      pendingDocuments: 10,
    };

    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: mockStatus,
    });

    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.fetchStatus();
    });

    expect(semanticSearchApi.getSearchStatus).toHaveBeenCalled();
    expect(result.current.status).toEqual(mockStatus);
  });

  it('handles status fetch error silently', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    
    semanticSearchApi.getSearchStatus.mockRejectedValue(
      new Error('Status fetch failed')
    );

    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.fetchStatus();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to fetch status:',
      expect.any(Error)
    );
    expect(result.current.status).toBe(null);

    consoleErrorSpy.mockRestore();
  });

  it('cleans up debounce timer on unmount', () => {
    const { result, unmount } = renderHook(() => useSemanticSearch());

    act(() => {
      result.current.handleQueryChange('test');
    });

    unmount();

    act(() => {
      jest.advanceTimersByTime(500);
    });

    expect(semanticSearchApi.performSemanticSearch).not.toHaveBeenCalled();
  });

  it('sets loading state during search', async () => {
    let resolveSearch;
    const searchPromise = new Promise((resolve) => {
      resolveSearch = resolve;
    });

    semanticSearchApi.performSemanticSearch.mockReturnValue(searchPromise);

    const { result } = renderHook(() => useSemanticSearch());

    act(() => {
      result.current.search('test query');
    });

    expect(result.current.loading).toBe(true);

    await act(async () => {
      resolveSearch({ success: true, results: [] });
      await searchPromise;
    });

    expect(result.current.loading).toBe(false);
  });

  it('handles search with filters and topK', async () => {
    semanticSearchApi.performSemanticSearch.mockResolvedValue({
      success: true,
      results: [],
    });

    const { result } = renderHook(() => useSemanticSearch());

    await act(async () => {
      await result.current.search('test', { fileType: 'pdf' }, 20);
    });

    expect(semanticSearchApi.performSemanticSearch).toHaveBeenCalledWith({
      query: 'test',
      topK: 20,
      filters: { fileType: 'pdf' },
    });
  });
});
