/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import Dashboard from '../pages/Dashboard.jsx';

// Mock dependencies
jest.mock('../utils/audit', () => ({ logAudit: jest.fn() }));
jest.mock('../utils/fsStorage', () => ({ deleteFolderHandle: jest.fn(() => Promise.resolve()) }));

// Helper to set user
const setUser = (username = 'tester', id = 'user123') => {
  localStorage.setItem('authUser', username);
  localStorage.setItem('user', JSON.stringify({ _id: id, username }));
};

describe('Dashboard.jsx', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    setUser();
    // Default empty local + cloud sources
    localStorage.setItem('localSources_tester', JSON.stringify([]));
    global.fetch = jest.fn((url, opts) => {
      if (url.includes('/api/cloud/sources/')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ sources: [] }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  const renderWithRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

  it('renders heading and welcome message', async () => {
    renderWithRouter(<Dashboard />);
    expect(await screen.findByRole('heading', { name: /Dashboard/i })).toBeInTheDocument();
    expect(screen.getByText(/Welcome, tester!/i)).toBeInTheDocument();
  });

  it('shows empty states when no sources exist', async () => {
    renderWithRouter(<Dashboard />);
    expect(await screen.findByText(/No cloud folders yet/i)).toBeInTheDocument();
    expect(screen.getByText(/No local folders yet/i)).toBeInTheDocument();
  });

  it('renders cloud sources when API returns data', async () => {
    global.fetch = jest.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ sources: [ { _id: 'c1', provider: 'google_drive', folderName: 'Drive A', fileCount: 4 } ] }) }
    ));
    await act(async () => {
      renderWithRouter(<Dashboard />);
    });
    expect(await screen.findByText(/Drive A/i)).toBeInTheDocument();
    expect(screen.getByText(/Files:/i).textContent).toMatch(/4/);
    expect(screen.getByRole('button', { name: /Open/i })).toBeInTheDocument();
  });

  it('handles cloud fetch error and shows empty state fallback', async () => {
    global.fetch = jest.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve({}) }));
    renderWithRouter(<Dashboard />);
    expect(await screen.findByText(/No cloud folders yet/i)).toBeInTheDocument();
  });

  it('renders local sources and opens delete confirmation, then deletes', async () => {
    localStorage.setItem('localSources_tester', JSON.stringify([
      { id: 'loc1', name: 'LocalDocs', files: ['a.txt', 'b.txt'], connected: true }
    ]));

    renderWithRouter(<Dashboard />);
    expect(await screen.findByText(/LocalDocs/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Delete/i })[0]);
    // Modal should appear with Yes, Delete button
    expect(screen.getByRole('button', { name: /Yes, Delete/i })).toBeInTheDocument();

    // Confirm delete
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Yes, Delete/i }));
    });

    await waitFor(() => {
      expect(screen.queryByText(/LocalDocs/i)).not.toBeInTheDocument();
    });
  });

  it('cancels local delete when Cancel is clicked', async () => {
    localStorage.setItem('localSources_tester', JSON.stringify([
      { id: 'loc2', name: 'KeepMe', files: [], connected: true }
    ]));

    renderWithRouter(<Dashboard />);
    fireEvent.click(screen.getAllByRole('button', { name: /Delete/i })[0]);
    expect(screen.getByRole('button', { name: /Yes, Delete/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(screen.queryByText(/Delete KeepMe\?/i)).not.toBeInTheDocument();
    expect(screen.getByText(/KeepMe/i)).toBeInTheDocument();
  });
});
