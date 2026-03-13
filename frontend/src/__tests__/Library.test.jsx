/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import Library from "../pages/Library"; // adjust path if needed
import * as fsStorage from "../utils/fsStorage";
import * as fileProcessor from "../utils/fileProcessor";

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

// Mock event listener
beforeEach(() => {
  window.addEventListener = jest.fn();
  window.removeEventListener = jest.fn();
});

describe("Library Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders with no files when no sources are found", async () => {
    // Mock return empty folder handles
    jest.spyOn(fsStorage, "getAllFolderHandles").mockResolvedValue([]);
    localStorage.setItem("authUser", "guest");
    localStorage.setItem("localSources_guest", JSON.stringify([]));

    render(<Library />);

    await waitFor(() => {
      expect(screen.getByText(/Library/i)).toBeInTheDocument();
      expect(screen.getByText(/0 matching files/i)).toBeInTheDocument();
    });
  });

  it("renders with files loaded and allows search filtering", async () => {
    // Mock folder handle + extractFileData
    const mockFileHandle = {
      id: "1",
      handle: {
        name: "Documents",
        async *values() {
          yield { kind: "file", name: "test1.txt" };
          yield { kind: "file", name: "image1.png" };
        },
      },
    };

    jest.spyOn(fsStorage, "getAllFolderHandles").mockResolvedValue([mockFileHandle]);
    jest.spyOn(fileProcessor, "extractFileData").mockImplementation(async (entry) => {
      if (entry.name.endsWith(".txt")) {
        return {
          name: "test1.txt",
          type: "text",
          language: "eng",
          textSnippet: "This is a text file",
          sizeKB: 1,
          fingerprint: {
            simhash: "0000000000000001",
            hash: "abc123"
          }
        };
      } else {
        return {
          name: "image1.png",
          type: "image",
          language: "eng",
          textSnippet: "Image content",
          sizeKB: 2,
          fingerprint: {
            simhash: "0000000000000002",
            hash: "def456"
          }
        };
      }
    });

    localStorage.setItem("authUser", "guest");
    localStorage.setItem(
      "localSources_guest",
      JSON.stringify([{ id: "1", path: "Documents" }])
    );

    render(<Library />);

    // Wait for the files to load
    await waitFor(() => {
      const test1Elements = screen.getAllByText(/test1.txt/i);
      const image1Elements = screen.getAllByText(/image1.png/i);
      expect(test1Elements.length).toBeGreaterThan(0);
      expect(image1Elements.length).toBeGreaterThan(0);
    });

    // Search for "test1"
    const searchInput = screen.getByPlaceholderText(/search by file name/i);
    fireEvent.change(searchInput, { target: { value: "test1" } });

    await waitFor(() => {
      // test1.txt should be visible
      expect(screen.getAllByText(/test1.txt/i).length).toBeGreaterThan(0);
      // Should show "1 matching files"
      expect(screen.getByText(/1 matching files/i)).toBeInTheDocument();
    });
  });

  it("filters by file type and language", async () => {
    jest.spyOn(fsStorage, "getAllFolderHandles").mockResolvedValue([
      {
        id: "1",
        handle: {
          name: "Docs",
          async *values() {
            yield { kind: "file", name: "doc.pdf" };
            yield { kind: "file", name: "story.txt" };
          },
        },
      },
    ]);

    jest.spyOn(fileProcessor, "extractFileData").mockImplementation(async (entry) => {
      if (entry.name === "doc.pdf") {
        return { 
          name: "doc.pdf", 
          type: "pdf", 
          language: "eng", 
          textSnippet: "PDF content",
          sizeKB: 3,
          fingerprint: {
            simhash: "0000000000000003",
            hash: "pdf123"
          }
        };
      } else {
        return { 
          name: "story.txt", 
          type: "text", 
          language: "fra", 
          textSnippet: "Bonjour",
          sizeKB: 1,
          fingerprint: {
            simhash: "0000000000000004",
            hash: "txt456"
          }
        };
      }
    });

    localStorage.setItem("authUser", "guest");
    localStorage.setItem(
      "localSources_guest",
      JSON.stringify([{ id: "1", path: "Docs" }])
    );

    render(<Library />);

    await waitFor(() => {
      expect(screen.getAllByText(/doc.pdf/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/story.txt/i).length).toBeGreaterThan(0);
    });

    // Filter by PDF
    fireEvent.change(screen.getByTestId("type-filter"), { target: { value: "pdf" } });

    await waitFor(() => {
      expect(screen.getAllByText(/doc.pdf/i).length).toBeGreaterThan(0);
      // Should show "1 matching files" after filtering
      expect(screen.getByText(/1 matching files/i)).toBeInTheDocument();
    });

    // Filter by language (English)
    fireEvent.change(screen.getByTestId("type-filter"), { target: { value: "all" } });
    fireEvent.change(screen.getByTestId("language-filter"), { target: { value: "eng" } });

    await waitFor(() => {
      expect(screen.getAllByText(/doc.pdf/i).length).toBeGreaterThan(0);
      // Should show "1 matching files" after language filtering
      expect(screen.getByText(/1 matching files/i)).toBeInTheDocument();
    });
  });
});
