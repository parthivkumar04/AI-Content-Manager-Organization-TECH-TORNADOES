import {
  applyFilters,
  extractFacets,
  getDateRangeOptions,
  getDateFromRange,
  formatFilterLabel,
  sortFacetsByCount,
  areFiltersEmpty,
  mergeFilters,
} from '../utils/filterUtils';

describe('Filter Utilities', () => {
  const mockResults = [
    {
      fileType: 'pdf',
      language: 'English',
      tags: ['tutorial', 'beginner'],
      source: 'Medium',
      createdAt: '2024-01-15T10:00:00Z',
    },
    {
      fileType: 'pdf',
      language: 'English',
      tags: ['advanced', 'tutorial'],
      source: 'Medium',
      createdAt: '2024-02-20T14:30:00Z',
    },
    {
      fileType: 'docx',
      language: 'Spanish',
      tags: ['beginner'],
      source: 'Towards Data Science',
      createdAt: '2024-03-10T09:15:00Z',
    },
  ];

  describe('applyFilters', () => {
    it('returns all results when no filters applied', () => {
      const filtered = applyFilters(mockResults, {});
      expect(filtered).toHaveLength(3);
    });

    it('filters by type', () => {
      const filtered = applyFilters(mockResults, { types: ['pdf'] });
      expect(filtered).toHaveLength(2);
      expect(filtered.every(r => r.fileType === 'pdf')).toBe(true);
    });

    it('filters by language', () => {
      const filtered = applyFilters(mockResults, { languages: ['Spanish'] });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].language).toBe('Spanish');
    });

    it('filters by tags (OR logic)', () => {
      const filtered = applyFilters(mockResults, { tags: ['beginner'] });
      expect(filtered).toHaveLength(2);
    });

    it('filters by source', () => {
      const filtered = applyFilters(mockResults, { sources: ['Medium'] });
      expect(filtered).toHaveLength(2);
    });

    it('applies multiple filters (AND logic)', () => {
      const filtered = applyFilters(mockResults, {
        types: ['pdf'],
        languages: ['English'],
      });
      expect(filtered).toHaveLength(2);
    });

    it('returns empty array for empty results', () => {
      const filtered = applyFilters([], { types: ['pdf'] });
      expect(filtered).toHaveLength(0);
    });
  });

  describe('extractFacets', () => {
    it('extracts facets with counts', () => {
      const facets = extractFacets(mockResults);

      expect(facets.types.pdf).toBe(2);
      expect(facets.types.docx).toBe(1);
      expect(facets.languages.English).toBe(2);
      expect(facets.languages.Spanish).toBe(1);
      expect(facets.tags.tutorial).toBe(2);
      expect(facets.tags.beginner).toBe(2);
      expect(facets.sources.Medium).toBe(2);
    });

    it('returns empty facets for empty results', () => {
      const facets = extractFacets([]);

      expect(Object.keys(facets.types)).toHaveLength(0);
      expect(Object.keys(facets.languages)).toHaveLength(0);
    });
  });

  describe('getDateRangeOptions', () => {
    it('returns all date range options', () => {
      const options = getDateRangeOptions();

      expect(options).toHaveLength(7);
      expect(options[0].value).toBe('all');
      expect(options[options.length - 1].value).toBe('custom');
    });
  });

  describe('getDateFromRange', () => {
    it('returns null for "all" range', () => {
      const date = getDateFromRange('all');
      expect(date).toBeNull();
    });

    it('returns date for "today" range', () => {
      const date = getDateFromRange('today');
      expect(date).toBeInstanceOf(Date);
    });

    it('returns date for "week" range', () => {
      const date = getDateFromRange('week');
      expect(date).toBeInstanceOf(Date);
    });

    it('returns null for unknown range', () => {
      const date = getDateFromRange('unknown');
      expect(date).toBeNull();
    });
  });

  describe('formatFilterLabel', () => {
    it('formats type filter label', () => {
      const label = formatFilterLabel('types', 'pdf');
      expect(label).toBe('Type: pdf');
    });

    it('formats date range filter label', () => {
      const label = formatFilterLabel('dateRange', 'week');
      expect(label).toBe('Date: Last 7 Days');
    });

    it('formats language filter label', () => {
      const label = formatFilterLabel('languages', 'English');
      expect(label).toBe('Language: English');
    });
  });

  describe('sortFacetsByCount', () => {
    it('sorts facets by count descending', () => {
      const facets = { pdf: 2, docx: 1, txt: 3 };
      const sorted = sortFacetsByCount(facets);

      expect(sorted[0][0]).toBe('txt');
      expect(sorted[0][1]).toBe(3);
      expect(sorted[2][0]).toBe('docx');
      expect(sorted[2][1]).toBe(1);
    });
  });

  describe('areFiltersEmpty', () => {
    it('returns true for empty filters', () => {
      expect(areFiltersEmpty({})).toBe(true);
      expect(areFiltersEmpty({ types: [] })).toBe(true);
      expect(areFiltersEmpty({ dateRange: 'all' })).toBe(true);
    });

    it('returns false for active filters', () => {
      expect(areFiltersEmpty({ types: ['pdf'] })).toBe(false);
      expect(areFiltersEmpty({ dateRange: 'week' })).toBe(false);
    });

    it('returns true for null/undefined', () => {
      expect(areFiltersEmpty(null)).toBe(true);
      expect(areFiltersEmpty(undefined)).toBe(true);
    });
  });

  describe('mergeFilters', () => {
    it('merges two filter objects', () => {
      const filters1 = { types: ['pdf'], languages: ['English'] };
      const filters2 = { types: ['docx'], tags: ['tutorial'] };

      const merged = mergeFilters(filters1, filters2);

      expect(merged.types).toContain('pdf');
      expect(merged.types).toContain('docx');
      expect(merged.languages).toContain('English');
      expect(merged.tags).toContain('tutorial');
    });

    it('removes duplicates when merging', () => {
      const filters1 = { types: ['pdf'] };
      const filters2 = { types: ['pdf', 'docx'] };

      const merged = mergeFilters(filters1, filters2);

      expect(merged.types).toHaveLength(2);
      expect(merged.types).toContain('pdf');
      expect(merged.types).toContain('docx');
    });
  });
});
