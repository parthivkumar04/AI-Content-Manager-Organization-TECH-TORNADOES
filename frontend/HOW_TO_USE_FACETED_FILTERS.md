# How to Use Faceted Filtering Feature

## 🎯 Where is the Feature?

The faceted filtering feature is located in:
```
frontend/src/components/
├── SemanticSearchWithFilters.jsx  ← Main component with filters
├── FacetedFilters.jsx             ← Filter sidebar
└── ActiveFilters.jsx              ← Active filter chips
```

## 🚀 How to Run and Test It

### Option 1: Quick Demo (Standalone)

Create a test page to see the feature in action:

**Step 1:** Create `frontend/src/pages/FilterDemo.jsx`

```jsx
import React, { useState } from "react";
import SemanticSearchWithFilters from "../components/SemanticSearchWithFilters";

export default function FilterDemo() {
  const [showSearch, setShowSearch] = useState(false);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-4">Faceted Filtering Demo</h1>
      
      <button
        onClick={() => setShowSearch(true)}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        Open Search with Filters
      </button>

      {showSearch && (
        <SemanticSearchWithFilters 
          onClose={() => setShowSearch(false)} 
        />
      )}
    </div>
  );
}
```

**Step 2:** Add route in `frontend/src/routes/AppRoutes.jsx`

```jsx
import FilterDemo from "../pages/FilterDemo";

// Add this route
<Route path="/filter-demo" element={<FilterDemo />} />
```

**Step 3:** Run the app

```bash
cd frontend
npm run dev
```

**Step 4:** Navigate to `http://localhost:5173/filter-demo`

---

### Option 2: Integrate into Library Page

Replace the existing search in your Library page:

**Step 1:** Update `frontend/src/pages/Library.jsx`

Add import at the top:
```jsx
import SemanticSearchWithFilters from "../components/SemanticSearchWithFilters";
```

Add state for showing search modal:
```jsx
const [showSearchModal, setShowSearchModal] = useState(false);
```

Add button to open search:
```jsx
<button
  onClick={() => setShowSearchModal(true)}
  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
>
  🔍 Search with Filters
</button>

{showSearchModal && (
  <SemanticSearchWithFilters 
    onClose={() => setShowSearchModal(false)} 
  />
)}
```

---

### Option 3: Add to Navbar (Global Access)

**Step 1:** Update `frontend/src/components/Navbar.jsx`

```jsx
import { useState } from "react";
import SemanticSearchWithFilters from "./SemanticSearchWithFilters";

export default function Navbar({ onLogout, user }) {
  const [showSearch, setShowSearch] = useState(false);

  return (
    <>
      <nav className="navbar">
        {/* Your existing navbar code */}
        
        <button
          onClick={() => setShowSearch(true)}
          className="search-button"
        >
          🔍 Search
        </button>
      </nav>

      {showSearch && (
        <SemanticSearchWithFilters 
          onClose={() => setShowSearch(false)} 
        />
      )}
    </>
  );
}
```

---

## 📊 Testing with Sample Data

The component expects results in this format:

```javascript
const sampleResults = [
  {
    documentId: "1",
    fileName: "Machine Learning Tutorial.pdf",
    fileType: "pdf",
    language: "English",
    tags: ["tutorial", "beginner", "machine-learning"],
    source: "Medium",
    createdAt: "2024-01-15T10:00:00Z",
    similarityScore: 0.95,
    excerpt: "This is a comprehensive guide to machine learning...",
    category: "Education"
  },
  {
    documentId: "2",
    fileName: "Advanced Python.docx",
    fileType: "docx",
    language: "English",
    tags: ["advanced", "python", "programming"],
    source: "Towards Data Science",
    createdAt: "2024-02-20T14:30:00Z",
    similarityScore: 0.87,
    excerpt: "Deep dive into advanced Python concepts...",
    category: "Programming"
  },
  {
    documentId: "3",
    fileName: "Tutorial de JavaScript.pdf",
    fileType: "pdf",
    language: "Spanish",
    tags: ["tutorial", "beginner", "javascript"],
    source: "Medium",
    createdAt: "2024-03-10T09:15:00Z",
    similarityScore: 0.82,
    excerpt: "Aprende JavaScript desde cero...",
    category: "Programming"
  }
];
```

---

## 🎨 Visual Guide

### What You'll See:

1. **Search Bar** at the top
2. **Filter Sidebar** on the left with:
   - Type filters (PDF, DOCX, etc.)
   - Date range filters
   - Language filters
   - Tag filters
   - Source filters
3. **Active Filters** shown as chips above results
4. **Results** on the right side
5. **Result count** showing filtered vs total

### Desktop View:
```
┌─────────────────────────────────────────────────┐
│  🔍 Search: "machine learning"          [X]     │
├──────────────┬──────────────────────────────────┤
│              │ Active Filters:                  │
│  FILTERS     │ [Type: PDF ×] [Date: Month ×]   │
│              │                                  │
│  Type        │ Showing 5 of 10 results          │
│  ☑ PDF (5)   │                                  │
│  ☐ DOCX (3)  │ ┌─────────────────────────────┐ │
│              │ │ Machine Learning Tutorial    │ │
│  Date Range  │ │ 95% match | PDF | English   │ │
│  ○ All Time  │ │ This is a comprehensive...  │ │
│  ● Last Month│ └─────────────────────────────┘ │
│              │                                  │
│  Language    │ ┌─────────────────────────────┐ │
│  ☑ English(8)│ │ Advanced Python Guide       │ │
│  ☐ Spanish(2)│ │ 87% match | DOCX | English  │ │
│              │ │ Deep dive into advanced...  │ │
└──────────────┴──────────────────────────────────┘
```

### Mobile View:
```
┌─────────────────────────────────┐
│  🔍 Search          [☰] [X]     │
├─────────────────────────────────┤
│  Active: [PDF ×] [Month ×]      │
│                                 │
│  Showing 5 of 10 results        │
│                                 │
│  ┌───────────────────────────┐ │
│  │ Machine Learning Tutorial │ │
│  │ 95% | PDF | English       │ │
│  └───────────────────────────┘ │
│                                 │
│  ┌───────────────────────────┐ │
│  │ Advanced Python Guide     │ │
│  │ 87% | DOCX | English      │ │
│  └───────────────────────────┘ │
└─────────────────────────────────┘

[☰] Opens filter drawer from right side
```

---

## 🧪 Testing the Feature

### 1. Run Tests
```bash
cd frontend
npm test
```

You should see:
```
✓ FacetedFilters.test.jsx (10 tests)
✓ ActiveFilters.test.jsx (10 tests)
✓ filterUtils.test.js (15 tests)

Test Suites: 24 passed
Tests: 217 passed
```

### 2. Manual Testing Checklist

- [ ] Open search modal
- [ ] Enter a search query
- [ ] See results appear
- [ ] Click on Type filter (PDF)
- [ ] See results filter to only PDFs
- [ ] See active filter chip appear
- [ ] Click X on filter chip to remove
- [ ] Try Date Range filter
- [ ] Try Language filter
- [ ] Try Tags filter
- [ ] Try Source filter
- [ ] Apply multiple filters together
- [ ] Click "Clear All" button
- [ ] Check URL updates with filters
- [ ] Copy URL and paste in new tab (should preserve filters)
- [ ] Test on mobile (filter drawer)

---

## 🔧 Customization

### Change Filter Options

Edit `frontend/src/components/FacetedFilters.jsx`:

```jsx
// Add custom date ranges
const dateRanges = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 Days" },
  { value: "custom", label: "Custom Range" },
  // Add your custom ranges here
];
```

### Change Styling

```jsx
<FacetedFilters
  className="custom-filters-class"
  // ... other props
/>
```

Or edit Tailwind classes directly in the component files.

---

## 📱 Responsive Behavior

### Desktop (≥1024px)
- Filters in fixed sidebar (320px width)
- Always visible
- Scrollable independently

### Tablet (768px - 1023px)
- Filters in collapsible sidebar
- Toggle button in header

### Mobile (<768px)
- Filters in full-screen drawer
- Slide-in from right
- Close button in header

---

## 🐛 Troubleshooting

### Issue: "Component not found"
**Solution:** Make sure you're importing from the correct path:
```jsx
import SemanticSearchWithFilters from "../components/SemanticSearchWithFilters";
```

### Issue: "Filters not working"
**Solution:** Ensure your results have all required fields:
```javascript
{
  fileType: "pdf",        // Required
  language: "English",    // Required
  tags: ["tutorial"],     // Required (array)
  source: "Medium",       // Required
  createdAt: "2024-01-15" // Required (ISO date)
}
```

### Issue: "No filters showing"
**Solution:** Make sure you have results with data. Empty results = no filter options.

### Issue: "Styling looks broken"
**Solution:** Make sure Tailwind CSS is configured and running:
```bash
npm run dev
```

---

## 📚 Additional Resources

- **Full Documentation:** `FACETED_FILTERING.md`
- **Implementation Summary:** `FACETED_FILTERING_SUMMARY.md`
- **Test Examples:** `src/__tests__/FacetedFilters.test.jsx`
- **Component Code:** `src/components/SemanticSearchWithFilters.jsx`

---

## 🎯 Quick Start Commands

```bash
# 1. Make sure dependencies are installed
cd frontend
npm install

# 2. Run tests to verify everything works
npm test

# 3. Start development server
npm run dev

# 4. Open browser to http://localhost:5173

# 5. Navigate to your page with the search feature
```

---

## 💡 Pro Tips

1. **Start with the demo page** to see the feature in isolation
2. **Use browser DevTools** to inspect the component structure
3. **Check the console** for any errors
4. **Test with real data** from your semantic search API
5. **Customize styling** to match your app's design

---

## 🎉 You're Ready!

The faceted filtering feature is fully implemented and tested. Just integrate it into your app using one of the options above!

**Need Help?** Check the documentation files or review the test files for usage examples.
