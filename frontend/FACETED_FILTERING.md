# Faceted Filtering System

## 📋 Overview

The Faceted Filtering System provides advanced search result filtering capabilities, allowing users to refine and narrow down search results using multiple filter categories simultaneously.

## ✨ Features

### Filter Categories

1. **Type Filter**
   - Filter by content/document type (PDF, DOCX, TXT, XLSX, etc.)
   - Multi-select support
   - Shows result count for each type

2. **Date Range Filter**
   - Predefined ranges: Today, Last 7 days, Last 30 days, Last 6 months, Last year
   - Custom date range with date picker
   - All time option

3. **Language Filter**
   - Filter by content language
   - Auto-detected from search results
   - Multi-select support
   - Shows result count for each language

4. **Tags Filter**
   - Filter by associated tags/categories
   - Dynamically populated from results
   - Multi-select with visual chips
   - Shows result count for each tag
   - Scrollable list for many tags

5. **Source Filter**
   - Filter by content source/origin
   - Multi-select support
   - Shows result count for each source
   - Scrollable list for many sources

### UI/UX Features

- **Collapsible Sections**: Each filter category can be expanded/collapsed
- **Active Filters Display**: Shows currently active filters as removable chips
- **Result Count**: Real-time count of results for each filter option
- **Clear All**: Quick button to reset all filters
- **Filter Persistence**: Maintains filter state in URL parameters
- **Responsive Design**: 
  - Desktop: Sidebar layout
  - Mobile: Drawer/modal overlay
- **Loading States**: Smooth transitions and loading indicators
- **Empty States**: Helpful messages when no results match filters

## 🏗️ Architecture

### Components

```
frontend/src/components/
├── FacetedFilters.jsx              # Main filter sidebar component
├── ActiveFilters.jsx               # Active filter chips display
├── SemanticSearchWithFilters.jsx   # Enhanced search with filtering
└── SemanticSearchResults.jsx       # Results display (existing)
```

### Hooks

```
frontend/src/hooks/
├── useSemanticSearch.js            # Search state management (existing)
└── useFilterState.js               # Filter state with URL persistence
```

### Utilities

```
frontend/src/utils/
└── filterUtils.js                  # Filter logic and utilities
```

## 🚀 Usage

### Basic Implementation

```jsx
import SemanticSearchWithFilters from './components/SemanticSearchWithFilters';

function App() {
  const [showSearch, setShowSearch] = useState(false);

  return (
    <>
      <button onClick={() => setShowSearch(true)}>
        Open Search
      </button>

      {showSearch && (
        <SemanticSearchWithFilters 
          onClose={() => setShowSearch(false)} 
        />
      )}
    </>
  );
}
```

### Using Individual Components

```jsx
import FacetedFilters from './components/FacetedFilters';
import ActiveFilters from './components/ActiveFilters';

function CustomSearch() {
  const [activeFilters, setActiveFilters] = useState({});
  const [results, setResults] = useState([]);

  return (
    <div className="flex">
      {/* Filters Sidebar */}
      <FacetedFilters
        results={results}
        activeFilters={activeFilters}
        onFilterChange={setActiveFilters}
        onClearAll={() => setActiveFilters({})}
      />

      {/* Results Area */}
      <div className="flex-1">
        <ActiveFilters
          activeFilters={activeFilters}
          onRemoveFilter={setActiveFilters}
          onClearAll={() => setActiveFilters({})}
        />
        {/* Your results display */}
      </div>
    </div>
  );
}
```

### Using Filter Utilities

```jsx
import { applyFilters, extractFacets } from './utils/filterUtils';

// Apply filters to results
const filteredResults = applyFilters(searchResults, activeFilters);

// Extract facets for filter options
const facets = extractFacets(searchResults);
console.log(facets.types); // { pdf: 10, docx: 5, txt: 3 }
```

### Using Filter State Hook

```jsx
import { useFilterState } from './hooks/useFilterState';

function MyComponent() {
  const {
    filters,
    updateFilters,
    clearFilters,
    removeFilter,
    hasActiveFilters,
    activeFilterCount,
  } = useFilterState({
    types: [],
    languages: [],
    tags: [],
    sources: [],
    dateRange: 'all',
  });

  return (
    <div>
      <p>Active filters: {activeFilterCount}</p>
      {hasActiveFilters && (
        <button onClick={clearFilters}>Clear All</button>
      )}
    </div>
  );
}
```

## 🔧 Configuration

### Filter Logic

The system uses **AND logic between categories** and **OR logic within the same category**:

```
Example:
- Types: [PDF, DOCX] OR
- Languages: [English] AND
- Tags: [tutorial, beginner] OR
- Date: Last 30 days AND

Result: (PDF OR DOCX) AND English AND (tutorial OR beginner) AND Last 30 days
```

### Customizing Filter Options

Edit `FacetedFilters.jsx` to customize available options:

```jsx
// Add custom date ranges
const dateRanges = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "custom", label: "Custom Range" },
  // Add your custom ranges here
];
```

### Styling

The components use Tailwind CSS classes. Customize by:

1. **Modifying classes directly** in component files
2. **Using className prop** for additional styling
3. **Overriding with custom CSS**

```jsx
<FacetedFilters
  className="custom-filters-class"
  results={results}
  activeFilters={activeFilters}
  onFilterChange={handleFilterChange}
  onClearAll={clearFilters}
/>
```

## 📊 Data Format

### Expected Result Format

```javascript
{
  documentId: "123",
  fileName: "example.pdf",
  fileType: "pdf",              // Required for type filter
  language: "English",          // Required for language filter
  tags: ["tutorial", "beginner"], // Required for tags filter
  source: "Medium",             // Required for source filter
  createdAt: "2024-01-15T10:00:00Z", // Required for date filter
  similarityScore: 0.85,
  excerpt: "Document excerpt...",
  category: "Education"
}
```

### Filter State Format

```javascript
{
  types: ["pdf", "docx"],           // Array of selected types
  languages: ["English", "Spanish"], // Array of selected languages
  tags: ["tutorial", "beginner"],    // Array of selected tags
  sources: ["Medium"],               // Array of selected sources
  dateRange: "week",                 // Date range identifier
  dateFrom: "2024-01-01",           // ISO date string (for predefined ranges)
  customDateFrom: "2024-01-01",     // ISO date string (for custom range)
  customDateTo: "2024-12-31"        // ISO date string (for custom range)
}
```

## 🧪 Testing

### Running Tests

```bash
# Run all filter tests
npm test -- FacetedFilters
npm test -- ActiveFilters
npm test -- filterUtils

# Run with coverage
npm run test:coverage
```

### Test Files

- `FacetedFilters.test.jsx` - Component tests
- `ActiveFilters.test.jsx` - Active filters display tests
- `filterUtils.test.js` - Utility function tests

### Example Test

```javascript
import { applyFilters } from './utils/filterUtils';

test('filters results by type', () => {
  const results = [
    { fileType: 'pdf', title: 'Doc 1' },
    { fileType: 'docx', title: 'Doc 2' },
  ];

  const filtered = applyFilters(results, { types: ['pdf'] });

  expect(filtered).toHaveLength(1);
  expect(filtered[0].fileType).toBe('pdf');
});
```

## 🎯 Best Practices

### Performance

1. **Memoize filtered results** using `useMemo`
2. **Debounce filter changes** for better UX
3. **Lazy load filter options** for large datasets
4. **Use virtual scrolling** for long filter lists

```jsx
const filteredResults = useMemo(() => {
  return applyFilters(results, activeFilters);
}, [results, activeFilters]);
```

### Accessibility

1. **Keyboard navigation** - All filters accessible via keyboard
2. **Screen reader support** - Proper ARIA labels
3. **Focus management** - Logical tab order
4. **Color contrast** - WCAG AA compliant

### User Experience

1. **Show result counts** - Help users make informed decisions
2. **Preserve filter state** - Use URL parameters
3. **Provide clear feedback** - Loading and empty states
4. **Allow quick reset** - Clear all filters button

## 🔍 Deep Linking

Filters are automatically encoded in URL parameters:

```
Example URL:
/search?types=pdf,docx&languages=English&tags=tutorial,beginner&dateRange=month
```

This allows users to:
- **Share filtered results** via URL
- **Bookmark specific filter combinations**
- **Navigate back/forward** with browser buttons

## 📱 Responsive Behavior

### Desktop (≥1024px)
- Filters in fixed sidebar (320px width)
- Always visible
- Scrollable independently

### Tablet (768px - 1023px)
- Filters in collapsible sidebar
- Toggle button in header
- Overlay when open

### Mobile (<768px)
- Filters in full-screen drawer
- Slide-in animation
- Close button in header

## 🚧 Troubleshooting

### Filters not working

**Issue**: Filters don't affect results

**Solution**: Ensure results have required fields:
```javascript
// Check result format
console.log(results[0]);
// Should have: fileType, language, tags, source, createdAt
```

### URL parameters not persisting

**Issue**: Filters reset on page reload

**Solution**: Use `useFilterState` hook:
```javascript
const { filters, updateFilters } = useFilterState(initialFilters);
```

### Performance issues with many results

**Issue**: Slow filtering with large datasets

**Solution**: Implement server-side filtering:
```javascript
// Instead of client-side filtering
const filteredResults = applyFilters(results, filters);

// Use server-side API
const filteredResults = await fetchFilteredResults(query, filters);
```

## 🔄 Future Enhancements

- [ ] Saved filter presets
- [ ] Filter history
- [ ] Advanced filter combinations (NOT, XOR)
- [ ] Filter suggestions based on query
- [ ] Export filtered results
- [ ] Filter analytics
- [ ] A/B testing for filter UI

## 📚 Additional Resources

- [Component API Documentation](./docs/components.md)
- [Filter Logic Specification](./docs/filter-logic.md)
- [Accessibility Guidelines](./docs/accessibility.md)
- [Performance Optimization](./docs/performance.md)

## 🤝 Contributing

When adding new filter types:

1. Update `FacetedFilters.jsx` with new section
2. Add filter logic to `filterUtils.js`
3. Update `ActiveFilters.jsx` for chip display
4. Add tests for new filter type
5. Update this documentation

## 📄 License

Same as main project license.
