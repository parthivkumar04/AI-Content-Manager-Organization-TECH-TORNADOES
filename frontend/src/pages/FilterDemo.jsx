import React, { useState } from "react";
import SemanticSearchWithFilters from "../components/SemanticSearchWithFilters";
import "../styles/FilterDemo.css";

/**
 * Demo page for Faceted Filtering Feature
 * This page demonstrates the new search with filters functionality
 */
export default function FilterDemo() {
  const [showSearch, setShowSearch] = useState(false);

  return (
    <div className="filter-demo-container">
      <div className="filter-demo-content">
        {/* Header Card */}
        <div className="card filter-demo-header-card">
          <h1 className="filter-demo-title">
            🎯 Faceted Filtering Demo
          </h1>
          <p className="filter-demo-description">
            Click the button below to open the search interface with advanced filtering capabilities.
          </p>

          <button
            onClick={() => setShowSearch(true)}
            className="filter-demo-button"
          >
            🔍 Open Search with Filters
          </button>
        </div>

        {/* Feature List Card */}
        <div className="card filter-demo-features-card">
          <h2 className="filter-demo-features-title">
            ✨ Features Included
          </h2>

          <div className="filter-demo-features-grid">
            <div className="filter-demo-feature">
              <span className="filter-demo-feature-icon">📄</span>
              <div>
                <h3 className="filter-demo-feature-title">Type Filter</h3>
                <p className="filter-demo-feature-description">
                  Filter by document type (PDF, DOCX, TXT, etc.)
                </p>
              </div>
            </div>

            <div className="filter-demo-feature">
              <span className="filter-demo-feature-icon">📅</span>
              <div>
                <h3 className="filter-demo-feature-title">Date Range</h3>
                <p className="filter-demo-feature-description">
                  Filter by date (Today, Week, Month, Custom)
                </p>
              </div>
            </div>

            <div className="filter-demo-feature">
              <span className="filter-demo-feature-icon">🌍</span>
              <div>
                <h3 className="filter-demo-feature-title">Language Filter</h3>
                <p className="filter-demo-feature-description">
                  Filter by content language
                </p>
              </div>
            </div>

            <div className="filter-demo-feature">
              <span className="filter-demo-feature-icon">🏷️</span>
              <div>
                <h3 className="filter-demo-feature-title">Tags Filter</h3>
                <p className="filter-demo-feature-description">
                  Filter by tags and categories
                </p>
              </div>
            </div>

            <div className="filter-demo-feature">
              <span className="filter-demo-feature-icon">🔗</span>
              <div>
                <h3 className="filter-demo-feature-title">Source Filter</h3>
                <p className="filter-demo-feature-description">
                  Filter by content source
                </p>
              </div>
            </div>

            <div className="filter-demo-feature">
              <span className="filter-demo-feature-icon">🎯</span>
              <div>
                <h3 className="filter-demo-feature-title">Active Filters</h3>
                <p className="filter-demo-feature-description">
                  See and remove active filters easily
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Instructions Card */}
        <div className="card filter-demo-instructions-card">
          <h3 className="filter-demo-instructions-title">
            💡 How to Use
          </h3>
          <ol className="filter-demo-instructions-list">
            <li>Click the "Open Search with Filters" button above</li>
            <li>Enter a search query in the search bar</li>
            <li>Use the filters on the left sidebar to refine results</li>
            <li>Active filters appear as chips above the results</li>
            <li>Click the X on any chip to remove that filter</li>
            <li>Use "Clear All" to reset all filters at once</li>
          </ol>
        </div>

        {/* Note Card */}
        <div className="card filter-demo-note-card">
          <h3 className="filter-demo-note-title">
            📝 Note
          </h3>
          <p className="filter-demo-note-text">
            This is a demo page. To see real results, make sure your semantic search
            backend is running and you have indexed documents. The filters will
            automatically populate based on your search results.
          </p>
        </div>
      </div>

      {/* Search Modal */}
      {showSearch && (
        <SemanticSearchWithFilters onClose={() => setShowSearch(false)} />
      )}
    </div>
  );
}
