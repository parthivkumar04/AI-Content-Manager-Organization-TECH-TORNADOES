/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";
import LocalViewer from "../pages/LocalViewer";

// --- GLOBAL MOCKS ---

global.URL.createObjectURL = jest.fn(() => "blob:mock-url");

// Mock 'franc' since jsdom has no language detection
jest.mock("franc", () => ({
  franc: jest.fn(() => "eng"),
}));

// Mock react-router-dom to simulate navigation with ID param
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useParams: () => ({ id: "1" }),
}));

// Mock fsStorage utility
jest.mock("../utils/fsStorage", () => ({
  getAllFolderHandles: jest.fn(),
}));

// Mock fileProcessor (used by dynamic import)
jest.mock("../utils/fileProcessor", () => ({
  extractFileData: jest.fn().mockResolvedValue({
    name: "mock.txt",
    type: "text/plain",
    sizeKB: "2.00",
    created: "Today",
    textSnippet: "Hello from mock file",
    fullText: "Hello from mock file full text",
    meta: { name: "mock.txt", size: 200 },
  }),
}));

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

// --- TEST SUITE ---
describe("LocalViewer Page — Behavior Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    // Mock fetch before each test
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ linkId: "mock123" }),
      })
    );
  });

  it("shows 'Folder not found' when folder ID doesn't exist", async () => {
    await act(async () => {
      render(<LocalViewer />);
    });
    expect(screen.getByText(/Folder not found/i)).toBeInTheDocument();
  });

  it("renders folder name when found in storage", async () => {
    const stored = [{ id: "1", name: "MyFolder", files: ["a.txt", "b.txt"] }];
    localStorage.setItem("localSources_guest", JSON.stringify(stored));

    require("../utils/fsStorage").getAllFolderHandles.mockResolvedValue([]);

    await act(async () => {
      render(<LocalViewer />);
    });

    const folderEl = await screen.findByText(/MyFolder/i, {}, { timeout: 4000 });
    expect(folderEl).toBeInTheDocument();
  });

  it("displays file preview when getFile returns content", async () => {
    const stored = [{ id: "1", name: "MockFiles", files: ["sample.txt"] }];
    localStorage.setItem("localSources_guest", JSON.stringify(stored));

    const fakeEntry = {
      kind: "file",
      name: "sample.txt",
      getFile: async () => ({
        name: "sample.txt",
        type: "text/plain",
        size: 24,
        lastModified: Date.now(),
        text: async () => "Hello from mock file",
        arrayBuffer: async () => new TextEncoder().encode("Hello from mock file").buffer,
      }),
    };

    require("../utils/fsStorage").getAllFolderHandles.mockResolvedValue([
      {
        id: "1",
        handle: {
          values: async function* () {
            yield fakeEntry;
          },
        },
      },
    ]);

    await act(async () => {
      render(<LocalViewer />);
    });

    const fileEl = await screen.findByText(/sample.txt/i);
    await act(async () => fileEl.click());

    const folderEl = await screen.findByText(/MockFiles/i);
    expect(folderEl).toBeInTheDocument();

    const textEls = await screen.findAllByText(/Hello from mock file/i);
    expect(textEls.length).toBeGreaterThan(0);
  });

  it("shows metadata panel and export options after opening file", async () => {
    const stored = [{ id: "1", name: "FolderWithExport", files: ["export.txt"] }];
    localStorage.setItem("localSources_guest", JSON.stringify(stored));

    const fakeEntry = {
      kind: "file",
      name: "export.txt",
      getFile: async () => ({
        name: "export.txt",
        type: "text/plain",
        size: 50,
        lastModified: Date.now(),
        text: async () => "Mock exportable file",
        arrayBuffer: async () => new TextEncoder().encode("Mock exportable file").buffer,
      }),
    };

    require("../utils/fsStorage").getAllFolderHandles.mockResolvedValue([
      {
        id: "1",
        handle: {
          values: async function* () {
            yield fakeEntry;
          },
        },
      },
    ]);

    await act(async () => {
      render(<LocalViewer />);
    });

    const fileEl = await screen.findByText(/export.txt/i);
    await act(async () => fileEl.click());

    const metadataEl = await screen.findByText(/Metadata/i);
    expect(metadataEl).toBeInTheDocument();
    expect(screen.getByText(/Type:/i)).toBeInTheDocument();

    const shareBtn = screen.getByTitle("Share/Export Options");
    await act(async () => fireEvent.click(shareBtn));

    const exportButton = await screen.findByText(/Export Metadata/i);
    const downloadButton = await screen.findByText(/Download File/i);
    const shareLinkButton = await screen.findByText(/Create Share Link/i);
    expect(exportButton).toBeInTheDocument();
    expect(downloadButton).toBeInTheDocument();
    expect(shareLinkButton).toBeInTheDocument();
  });

  it("creates a shareable link successfully", async () => {
    const stored = [{ id: "1", name: "ShareFolder", files: ["share.txt"] }];
    localStorage.setItem("localSources_guest", JSON.stringify(stored));

    const fakeEntry = {
      kind: "file",
      name: "share.txt",
      getFile: async () => ({
        name: "share.txt",
        type: "text/plain",
        size: 100,
        lastModified: Date.now(),
        text: async () => "Share this file",
        arrayBuffer: async () => new TextEncoder().encode("Share this file").buffer,
      }),
    };

    require("../utils/fsStorage").getAllFolderHandles.mockResolvedValue([
      {
        id: "1",
        handle: {
          values: async function* () {
            yield fakeEntry;
          },
        },
      },
    ]);

    await act(async () => render(<LocalViewer />));

    const fileEl = await screen.findByText(/share.txt/i);
    await act(async () => fileEl.click());

    const shareBtn = screen.getByTitle("Share/Export Options");
    await act(async () => fireEvent.click(shareBtn));

    const createLinkButton = await screen.findByText(/Create Share Link/i);
    await act(async () => fireEvent.click(createLinkButton));

    const inputField = await screen.findByDisplayValue(
      /http:\/\/localhost:5050\/api\/share\/mock123/i,
      {},
      { timeout: 4000 }
    );
    expect(inputField).toBeInTheDocument();
  });

  it("copies generated share link to clipboard", async () => {
    const stored = [{ id: "1", name: "CopyFolder", files: ["copy.txt"] }];
    localStorage.setItem("localSources_guest", JSON.stringify(stored));

    const fakeEntry = {
      kind: "file",
      name: "copy.txt",
      getFile: async () => ({
        name: "copy.txt",
        type: "text/plain",
        size: 80,
        lastModified: Date.now(),
        text: async () => "Clipboard test",
        arrayBuffer: async () => new TextEncoder().encode("Clipboard test").buffer,
      }),
    };

    require("../utils/fsStorage").getAllFolderHandles.mockResolvedValue([
      {
        id: "1",
        handle: {
          values: async function* () {
            yield fakeEntry;
          },
        },
      },
    ]);

    await act(async () => render(<LocalViewer />));

    const fileEl = await screen.findByText(/copy.txt/i);
    await act(async () => fileEl.click());

    const shareBtn = screen.getByTitle("Share/Export Options");
    await act(async () => fireEvent.click(shareBtn));

    const createLinkButton = await screen.findByText(/Create Share Link/i);
    await act(async () => fireEvent.click(createLinkButton));

    const copyButton = await screen.findByText(/Copy Link/i);
    await act(async () => fireEvent.click(copyButton));

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText(/Copied!/i)).toBeInTheDocument();
    });
  });

  it("closes export dropdown on outside click", async () => {
    const stored = [{ id: "1", name: "Folder", files: ["a.txt"] }];
    localStorage.setItem("localSources_guest", JSON.stringify(stored));

    const fakeEntry = {
      kind: "file",
      name: "a.txt",
      getFile: async () => ({
        name: "a.txt",
        type: "text/plain",
        size: 20,
        lastModified: Date.now(),
        text: async () => "Outside click test",
        arrayBuffer: async () => new TextEncoder().encode("Outside click test").buffer,
      }),
    };

    require("../utils/fsStorage").getAllFolderHandles.mockResolvedValue([
      {
        id: "1",
        handle: {
          values: async function* () {
            yield fakeEntry;
          },
        },
      },
    ]);

    await act(async () => render(<LocalViewer />));

    const fileEl = await screen.findByText(/a.txt/i);
    await act(async () => fileEl.click());

    const shareBtn = await screen.findByTitle("Share/Export Options");
    await act(async () => fireEvent.click(shareBtn));

    const exportBtn = await screen.findByText(/Export Metadata/i);
    expect(exportBtn).toBeInTheDocument();

    await act(async () => fireEvent.mouseDown(document.body));

    await waitFor(() => {
      expect(screen.queryByText(/Export Metadata/i)).not.toBeInTheDocument();
    });
  });
});
