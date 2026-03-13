import { DocumentTextIcon, CalendarIcon, TagIcon, GlobeAltIcon } from "@heroicons/react/24/outline";

/**
 * Semantic Search Results Component - Flashcard Style
 * Displays search results with beautiful flashcard design
 */
export default function SemanticSearchResults({ results, query }) {
    // Format date
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    // Get score class for similarity score
    const getScoreClass = (score) => {
        if (score >= 0.7) {return "score-high";}
        if (score >= 0.5) {return "score-medium";}
        return "score-low";
    };

    // Highlight query terms in excerpt
    const highlightExcerpt = (excerpt, searchQuery) => {
        if (!searchQuery) {return excerpt;}

        const words = searchQuery.toLowerCase().split(" ");
        let highlighted = excerpt;

        words.forEach(word => {
            if (word.length > 2) {
                const regex = new RegExp(`(${word})`, "gi");
                highlighted = highlighted.replace(regex, '<mark>$1</mark>');
            }
        });

        return highlighted;
    };

    return (
        <div className="search-results-container">
            <div className="search-results-count">
                Found {results.length} relevant document{results.length !== 1 ? "s" : ""}
            </div>

            {results.map((result) => (
                <div key={result.documentId} className="search-result-card">
                    {/* Header */}
                    <div className="search-result-header">
                        <div className="search-result-info">
                            <DocumentTextIcon className="search-result-icon" />
                            <div className="search-result-title-section">
                                <h3 className="search-result-title">
                                    {result.fileName}
                                </h3>
                                <div className="search-result-badges">
                                    <span className="search-result-badge-type">
                                        {result.fileType.toUpperCase()}
                                    </span>
                                    {result.category && (
                                        <span className="search-result-badge-category">
                                            {result.category}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Similarity Score */}
                        <div className={`search-result-score ${getScoreClass(result.similarityScore)}`}>
                            {(result.similarityScore * 100).toFixed(0)}% match
                        </div>
                    </div>

                    {/* Excerpt */}
                    <div className="search-result-excerpt">
                        <p
                            dangerouslySetInnerHTML={{
                                __html: highlightExcerpt(result.excerpt, query),
                            }}
                        />
                    </div>

                    {/* Footer */}
                    <div className="search-result-footer">
                        <div className="search-result-meta">
                            <CalendarIcon />
                            <span>{formatDate(result.createdAt)}</span>
                        </div>

                        {result.language && (
                            <div className="search-result-meta">
                                <GlobeAltIcon />
                                <span className="search-result-meta-extra">{result.language}</span>
                            </div>
                        )}

                        {result.tags && result.tags.length > 0 && (
                            <div className="search-result-meta">
                                <TagIcon />
                                <span>{result.tags.slice(0, 3).join(", ")}</span>
                                {result.tags.length > 3 && (
                                    <span className="search-result-meta-extra">
                                        {" "}+{result.tags.length - 3}
                                    </span>
                                )}
                            </div>
                        )}

                        {result.source && (
                            <div className="search-result-meta">
                                <span className="search-result-meta-extra">
                                    Source: {result.source}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
