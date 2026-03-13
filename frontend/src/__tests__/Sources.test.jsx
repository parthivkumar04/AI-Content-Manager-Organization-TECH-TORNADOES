/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import Sources from "../pages/Sources";
import '@testing-library/jest-dom';

// 🧩 Mock fsStorage behavior
jest.mock("../utils/fsStorage", () => ({
  getAllFolderHandles: jest.fn(() =>
    Promise.resolve([{ id: "1", handle: { name: "MockFolder" } }])
  ),
  saveFolderHandle: jest.fn(() => Promise.resolve()),
  deleteFolderHandle: jest.fn(() => Promise.resolve()),
}));

// 🧩 Mock AddSourceModal component
jest.mock("../components/AddSourceModal", () => () => (
  <div data-testid="mock-modal">Modal</div>
));

// Mock DriveBrowserModal to simplify rendering
jest.mock("../components/DriveBrowserModal", () => ({ sourceId, onClose, onSaveSelection }) => (
  <div data-testid="drive-browser">DriveBrowser for {sourceId}
    <button onClick={() => onSaveSelection(sourceId, 'folder123', 'My Folder', 5)}>save-folder</button>
    <button onClick={onClose}>close</button>
  </div>
));

// 🧩 Mock audit.js to prevent errors from missing logs
jest.mock("../utils/audit", () => ({
  logAudit: jest.fn(),
}));

describe("Sources Page — Behavior Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    // Reset fetch mock
    global.fetch = jest.fn((url, opts) => {
      // Default mock responses based on endpoint patterns
      if (url.includes('/api/cloud/sources/') && url.endsWith('/sync')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, counts: { inserted: 2, updated: 1, deleted: 0 } }),
        });
      }
      if (url.includes('/api/cloud/sources/') && !url.endsWith('/sync')) {
        // Return list of sources
        return Promise.resolve({
          ok: true,
            json: () => Promise.resolve({ sources: [
              { _id: 'cloud1', provider: 'google_drive', folderName: 'My Drive', fileCount: 3, lastSyncAt: new Date().toISOString() },
            ] })
        });
      }
      if (url.includes('/api/cloud/google/auth-url')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ authUrl: 'http://auth.example' }) });
      }
      if (url.includes('/api/cloud/sources/') && opts?.method === 'PATCH') {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    // Provide a logged-in user for userId-dependent effects
    localStorage.setItem('user', JSON.stringify({ _id: 'user123', username: 'tester' }));
    window.alert = jest.fn();
  });

  it("renders heading and Add Local Source button", async () => {
    await act(async () => {
      render(<Sources />);
    });

  // Use heading level 2 to match the main Sources heading
  expect(screen.getByRole('heading', { name: /^Sources$/i, level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/\+ Add Local Source/i)).toBeInTheDocument();
  });

  it("opens modal when Add Local Source is clicked", async () => {
    await act(async () => {
      render(<Sources />);
    });

    fireEvent.click(screen.getByText(/\+ Add Local Source/i));
    expect(screen.getByTestId("mock-modal")).toBeInTheDocument();
  });

  it("loads saved local sources and displays them", async () => {
    const stored = [
      { id: "1", name: "Docs", files: ["a.txt", "b.txt"], connected: true },
    ];
    // Ensure user matches key we store under
    localStorage.setItem('user', JSON.stringify({ _id: 'user123', username: 'tester' }));
    localStorage.setItem("localSources_tester", JSON.stringify(stored));

    await act(async () => {
      render(<Sources />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Docs/i)).toBeInTheDocument();
    });
  });

  it('renders cloud sources and shows last sync timestamp', async () => {
    await act(async () => { render(<Sources />); });
    // Wait for sync button which implies source loaded
    const syncBtn = await screen.findByRole('button', { name: /Sync Now/i });
    expect(syncBtn).toBeEnabled();
    expect(screen.getByText(/My Drive/i)).toBeInTheDocument();
    expect(screen.getByText(/Last sync:/i)).toBeInTheDocument();
  });

  it('disables Sync Now button while syncing and shows popup message on success', async () => {
    await act(async () => { render(<Sources />); });
    const syncBtn = await screen.findByRole('button', { name: /Sync Now/i });
    fireEvent.click(syncBtn);
    await waitFor(() => { expect(screen.getByRole('button', { name: /Syncing…/i })).toBeDisabled(); });
    await waitFor(() => { expect(screen.getByText(/Sync complete:/i)).toBeInTheDocument(); });
  });

  it('handles sync error path (non-200 response)', async () => {
    // Override fetch for sync error
    global.fetch = jest.fn((url, opts) => {
      if (url.includes('/api/cloud/sources/') && url.endsWith('/sync')) {
        return Promise.resolve({
          ok: false,
          json: () => Promise.resolve({ success: false, message: 'Sync failed server' })
        });
      }
      if (url.includes('/api/cloud/sources/') && !url.endsWith('/sync')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ sources: [ { _id: 'cloud1', provider: 'google_drive', folderName: 'My Drive' } ] }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    await act(async () => { render(<Sources />); });
    const syncBtn = await screen.findByRole('button', { name: /Sync Now/i });
    fireEvent.click(syncBtn);
    await waitFor(() => { expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Failed to sync')); });
  });

  it('opens Drive browser and saves folder selection', async () => {
    await act(async () => { render(<Sources />); });
    const browseBtn = await screen.findByRole('button', { name: /Browse/i });
    fireEvent.click(browseBtn);
    expect(screen.getByTestId('drive-browser')).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByText('save-folder')); });
    // Assert PATCH call issued with folderId
    const patchCall = global.fetch.mock.calls.find(c => c[0].includes('/api/cloud/sources/') && c[1]?.method === 'PATCH');
    expect(patchCall).toBeTruthy();
    expect(JSON.parse(patchCall[1].body)).toMatchObject({ folderId: 'folder123', folderName: 'My Folder', fileCount: 5 });
  });

  it('connects Google Drive and disables button while connecting', async () => {
    await act(async () => { render(<Sources />); });
    const connectBtn = screen.getByRole('button', { name: /\+ Connect Google Drive/i });
    fireEvent.click(connectBtn);
    await waitFor(() => { expect(screen.getByRole('button', { name: /Connecting.../i })).toBeDisabled(); });
  });
});
