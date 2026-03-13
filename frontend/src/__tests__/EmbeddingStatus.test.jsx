/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import EmbeddingStatus from "../components/EmbeddingStatus";
import * as fsStorage from "../utils/fsStorage";
import * as fileProcessor from "../utils/fileProcessor";
import * as semanticSearchApi from "../api/semanticSearchApi";

// Mock API modules
jest.mock("../api/semanticSearchApi");
jest.mock("../utils/fsStorage");
jest.mock("../utils/fileProcessor");

// Mock localStorage
beforeEach(() => {
  const mockLocalStorage = (() => {
    let store = {};
    return {
      getItem: (key) => store[key] || null,
      setItem: (key, value) => (store[key] = value.toString()),
      clear: () => (store = {}),
      removeItem: (key) => delete store[key],
    };
  })();
  Object.defineProperty(window, "localStorage", {
    value: mockLocalStorage,
  });
});

describe("EmbeddingStatus Component - Local Files Only", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem("authUser", "guest");
    localStorage.setItem("localSources_guest", JSON.stringify([]));
  });

  it("shows loading state initially", () => {
    semanticSearchApi.getSearchStatus.mockReturnValue(new Promise(() => {})); // Never resolves

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    expect(screen.getByText(/Checking embedding status/i)).toBeInTheDocument();
  });

  it("displays zero indexed documents when no embeddings exist", async () => {
    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 0,
        pendingDocuments: 0,
        totalDocuments: 0
      }
    });

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText(/Embeddings Not Generated/i)).toBeInTheDocument();
    });
  });

  it("displays correct count of indexed documents", async () => {
    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 25,
        pendingDocuments: 0,
        totalDocuments: 25
      }
    });

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText(/25 documents indexed/i)).toBeInTheDocument();
    });
  });

  it("shows Generate Now button when not generating", async () => {
    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 0,
        pendingDocuments: 0,
        totalDocuments: 0
      }
    });

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText(/Generate Now/i)).toBeInTheDocument();
    });
  });

  it("processes only local files when generating embeddings", async () => {
    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 0,
        pendingDocuments: 0,
        totalDocuments: 0
      }
    });

    const mockFileHandle = {
      id: "test-folder-1",
      handle: {
        name: "Documents",
        async *values() {
          yield { kind: "file", name: "test1.txt" };
          yield { kind: "file", name: "test2.pdf" };
        },
      },
    };

    fsStorage.getAllFolderHandles.mockResolvedValue([mockFileHandle]);
    fileProcessor.extractFileData.mockResolvedValue({
      name: "test.txt",
      type: "text/plain",
      fullText: "Test content",
      textContent: "Test content",
      sizeKB: "1.0",
      language: "English"
    });

    semanticSearchApi.generateEmbeddings.mockResolvedValue({
      success: true,
      results: {
        processed: 2,
        failed: 0,
        errors: []
      }
    });

    localStorage.setItem(
      "localSources_guest",
      JSON.stringify([{ id: "test-folder-1", path: "Documents" }])
    );

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText(/Generate Now/i)).toBeInTheDocument();
    });

    const generateButton = screen.getByText(/Generate Now/i);
    fireEvent.click(generateButton);

    await waitFor(() => {
      // Should show generating state
      expect(screen.getByText(/Generating Embeddings/i)).toBeInTheDocument();
    });

    // Verify no cloud file loading occurred
    expect(semanticSearchApi.generateEmbeddings).toHaveBeenCalledWith(
      null,
      expect.any(Array),
      expect.any(String),
      true
    );
  });

  it("shows error when no local files found", async () => {
    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 0,
        pendingDocuments: 0,
        totalDocuments: 0
      }
    });

    fsStorage.getAllFolderHandles.mockResolvedValue([]);
    localStorage.setItem("localSources_guest", JSON.stringify([]));

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText(/Generate Now/i)).toBeInTheDocument();
    });

    const generateButton = screen.getByText(/Generate Now/i);
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByText(/No local files found/i)).toBeInTheDocument();
    });
  });

  it("calls onStatusChange callback when status changes", async () => {
    const mockOnStatusChange = jest.fn();

    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 10,
        pendingDocuments: 0,
        totalDocuments: 10
      }
    });

    render(<EmbeddingStatus onStatusChange={mockOnStatusChange} />);

    await waitFor(() => {
      expect(mockOnStatusChange).toHaveBeenCalledWith(true);
    });
  });

  it("calls onStatusChange with false when no documents indexed", async () => {
    const mockOnStatusChange = jest.fn();

    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 0,
        pendingDocuments: 0,
        totalDocuments: 0
      }
    });

    render(<EmbeddingStatus onStatusChange={mockOnStatusChange} />);

    await waitFor(() => {
      expect(mockOnStatusChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows success message after successful generation", async () => {
    semanticSearchApi.getSearchStatus.mockResolvedValue({
      success: true,
      status: {
        indexedDocuments: 0,
        pendingDocuments: 0,
        totalDocuments: 0
      }
    });

    const mockFileHandle = {
      id: "test-folder-1",
      handle: {
        name: "Documents",
        async *values() {
          yield { kind: "file", name: "test.txt" };
        },
      },
    };

    fsStorage.getAllFolderHandles.mockResolvedValue([mockFileHandle]);
    fileProcessor.extractFileData.mockResolvedValue({
      name: "test.txt",
      type: "text/plain",
      fullText: "Test content",
      textContent: "Test content",
      sizeKB: "1.0",
      language: "English"
    });

    semanticSearchApi.generateEmbeddings.mockResolvedValue({
      success: true,
      results: {
        processed: 1,
        failed: 0,
        errors: []
      }
    });

    localStorage.setItem(
      "localSources_guest",
      JSON.stringify([{ id: "test-folder-1", path: "Documents" }])
    );

    render(<EmbeddingStatus onStatusChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText(/Generate Now/i)).toBeInTheDocument();
    });

    const generateButton = screen.getByText(/Generate Now/i);
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByText(/Embeddings Generated Successfully/i)).toBeInTheDocument();
    });
  });
});
