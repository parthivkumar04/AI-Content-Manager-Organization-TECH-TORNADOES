/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import SemanticSearchResultsDisplay from "../components/SemanticSearchResultsDisplay";

describe("SemanticSearchResultsDisplay - Document Click", () => {
  it("should call onFileClick when a document card is clicked", () => {
    const mockOnFileClick = jest.fn();
    const mockResults = [
      {
        documentId: "doc1",
        fileName: "test-document.txt",
        name: "test-document.txt",
        fileType: "text/plain",
        type: "text/plain",
        language: "English",
        textSnippet: "This is a test document content",
        textContent: "This is a test document content for semantic search",
        excerpt: "This is a test document content",
        similarityScore: 0.85,
        similarityPercentage: 85,
        relevanceLabel: "Excellent match",
        sizeKB: 1.5,
      },
    ];

    render(
      <SemanticSearchResultsDisplay
        results={mockResults}
        query="test query"
        onFileClick={mockOnFileClick}
      />
    );

    // Find and click the document card
    const documentCard = screen.getByText("test-document.txt");
    expect(documentCard).toBeInTheDocument();

    // Click on the card
    fireEvent.click(documentCard.closest(".card"));

    // Verify onFileClick was called with the correct file data
    expect(mockOnFileClick).toHaveBeenCalledTimes(1);
    expect(mockOnFileClick).toHaveBeenCalledWith(mockResults[0]);
  });

  it("should display similarity score and relevance label", () => {
    const mockOnFileClick = jest.fn();
    const mockResults = [
      {
        documentId: "doc1",
        fileName: "high-match.txt",
        name: "high-match.txt",
        fileType: "text/plain",
        type: "text/plain",
        language: "English",
        textSnippet: "High relevance content",
        textContent: "High relevance content",
        excerpt: "High relevance content",
        similarityScore: 0.92,
        similarityPercentage: 92,
        relevanceLabel: "Excellent match",
        sizeKB: 2.0,
      },
    ];

    render(
      <SemanticSearchResultsDisplay
        results={mockResults}
        query="test"
        onFileClick={mockOnFileClick}
      />
    );

    // Check that similarity percentage is displayed
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("Excellent match")).toBeInTheDocument();
  });

  it("should handle multiple documents correctly", () => {
    const mockOnFileClick = jest.fn();
    const mockResults = [
      {
        documentId: "doc1",
        fileName: "document1.txt",
        name: "document1.txt",
        fileType: "text/plain",
        type: "text/plain",
        language: "English",
        textSnippet: "First document",
        textContent: "First document content",
        excerpt: "First document",
        similarityScore: 0.9,
        similarityPercentage: 90,
        relevanceLabel: "Excellent match",
        sizeKB: 1.0,
      },
      {
        documentId: "doc2",
        fileName: "document2.txt",
        name: "document2.txt",
        fileType: "text/plain",
        type: "text/plain",
        language: "English",
        textSnippet: "Second document",
        textContent: "Second document content",
        excerpt: "Second document",
        similarityScore: 0.7,
        similarityPercentage: 70,
        relevanceLabel: "Good match",
        sizeKB: 1.5,
      },
    ];

    render(
      <SemanticSearchResultsDisplay
        results={mockResults}
        query="test"
        onFileClick={mockOnFileClick}
      />
    );

    // Both documents should be displayed
    expect(screen.getByText("document1.txt")).toBeInTheDocument();
    expect(screen.getByText("document2.txt")).toBeInTheDocument();

    // Click on the second document
    const doc2Card = screen.getByText("document2.txt").closest(".card");
    fireEvent.click(doc2Card);

    // Verify the correct document was passed
    expect(mockOnFileClick).toHaveBeenCalledWith(mockResults[1]);
  });

  it("should display empty state when no results", () => {
    const mockOnFileClick = jest.fn();

    render(
      <SemanticSearchResultsDisplay
        results={[]}
        query="nonexistent"
        onFileClick={mockOnFileClick}
      />
    );

    expect(screen.getByText(/No results found for "nonexistent"/i)).toBeInTheDocument();
  });

  it("should handle missing onFileClick gracefully", () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    
    const mockResults = [
      {
        documentId: "doc1",
        fileName: "test.txt",
        name: "test.txt",
        fileType: "text/plain",
        type: "text/plain",
        language: "English",
        textSnippet: "Test content",
        textContent: "Test content",
        excerpt: "Test content",
        similarityScore: 0.8,
        similarityPercentage: 80,
        relevanceLabel: "Excellent match",
        sizeKB: 1.0,
      },
    ];

    render(
      <SemanticSearchResultsDisplay
        results={mockResults}
        query="test"
        // onFileClick not provided
      />
    );

    const card = screen.getByText("test.txt").closest(".card");
    fireEvent.click(card);

    // Should log an error
    expect(consoleSpy).toHaveBeenCalledWith(
      "No onFileClick handler provided to SemanticSearchResultsDisplay"
    );

    consoleSpy.mockRestore();
  });
});
