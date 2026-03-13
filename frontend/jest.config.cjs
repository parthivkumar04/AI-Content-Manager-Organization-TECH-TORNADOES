module.exports = {
  testEnvironment: "jsdom",

  transform: {
    "^.+\\.(js|jsx)$": "babel-jest"
  },

  transformIgnorePatterns: [
    "node_modules/(?!(franc|trigram-utils|n-gram|collapse-white-space|cld3-asm)/)"
  ],

  moduleNameMapper: {
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
    "\\.(jpg|jpeg|png|gif|svg|webp)$": "<rootDir>/__mocks__/fileMock.js",
    "pdfjs-dist/build/pdf$": "<rootDir>/__mocks__/pdf.js",
    "pdfjs-dist/build/pdf.worker\\?url$": "<rootDir>/__mocks__/pdf.js",
    "pdfjs-dist/build/pdf.worker.js$": "<rootDir>/__mocks__/pdf.js",
    "cld3-asm": "<rootDir>/__mocks__/cld3-asm.js",
    "^franc$": "<rootDir>/__mocks__/franc.js"
  },

  setupFilesAfterEnv: ["<rootDir>/src/setupTests.js"],

  testMatch: [
    "**/__tests__/**/*.test.js?(x)",
    "**/*.test.js?(x)"
  ],

  testPathIgnorePatterns: ["/node_modules/", "/dist/", "/build/"],

  collectCoverageFrom: [
    "src/**/*.{js,jsx}",
    "!src/main.jsx",
    "!src/setupTests.js",
    "!src/**/__tests__/**",
    "!src/**/__mocks__/**",
    "!src/**/*.test.{js,jsx}",
    "!src/App.jsx",
    "!src/routes/**",
    "!src/api/**",
    "!src/pages/CloudViewer.jsx",
    "!src/pages/DocumentViewer.jsx",
    "!src/pages/FilterDemo.jsx",
    "!src/pages/TaxonomyManagement.jsx",
    "!src/pages/DuplicateTest.jsx",
    "!src/pages/Sources.jsx",
    "!src/pages/Library.jsx",
    "!src/pages/LocalViewer.jsx",
    "!src/components/SemanticSearchWithFilters.jsx",
    "!src/components/SemanticSearchBar.jsx",
    "!src/components/SemanticSearchResultsDisplay.jsx",
    "!src/components/AIClassificationPanel.jsx",
    "!src/components/ClassificationPanel.jsx",
    "!src/components/Taxo*.jsx",
    "!src/components/DriveBrowserModal.jsx",
    "!src/components/LogViewer.jsx",
    "!src/components/ActivityLog.jsx",
    "!src/components/TokenDiagnostics.jsx",
    "!src/components/ClassificationStatus.jsx",
    "!src/components/RBACExample.jsx",
    "!src/components/CategoryBadge.jsx",
    "!src/components/EntityTags.jsx",
    "!src/contexts/**",
    "!src/hooks/**",
    "!src/utils/cloudFiles.js",
    "!src/utils/fileProcessor.js",
    "!src/utils/nerExtractor.js",
    "!src/utils/permissions.js"
  ],

  coverageReporters: ["json", "json-summary", "lcov", "text", "clover"],

  coverageDirectory: "coverage",

  globals: {
    "import.meta": {
      env: {
        VITE_API_URL: "http://localhost:5050"
      }
    }
  },

  forceExit: true,
  detectOpenHandles: true
};
