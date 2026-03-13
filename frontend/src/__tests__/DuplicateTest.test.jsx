/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import DuplicateTest from '../pages/DuplicateTest.jsx';

describe('DuplicateTest.jsx', () => {
  const renderWithRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

  beforeEach(() => {
    // Mock window.alert to avoid jsdom errors
    window.alert = jest.fn();
  });

  it('renders heading and instructions', () => {
    renderWithRouter(<DuplicateTest />);
    expect(screen.getByRole('heading', { name: /Duplicate Detection Test/i })).toBeInTheDocument();
    expect(screen.getByText(/Upload text files to test duplicate/i)).toBeInTheDocument();
  });

  it('renders threshold slider with default value', () => {
    renderWithRouter(<DuplicateTest />);
    const slider = screen.getByRole('slider');
    expect(slider).toBeInTheDocument();
    expect(slider.value).toBe('3');
    expect(screen.getByText(/Current: 3 bits/i)).toBeInTheDocument();
  });

  it('updates threshold when slider changes', () => {
    renderWithRouter(<DuplicateTest />);
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '7' } });
    expect(screen.getByText(/Current: 7 bits/i)).toBeInTheDocument();
  });

  it('renders file input', () => {
    renderWithRouter(<DuplicateTest />);
    const fileInput = screen.getByLabelText(/Similarity Threshold/i).closest('label').parentElement.nextElementSibling.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('accept', '.txt,.md,.csv,.json');
  });

  it('renders back to sources link', () => {
    renderWithRouter(<DuplicateTest />);
    const link = screen.getByRole('link', { name: /Back to Sources/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/sources');
  });

  it('displays file input with correct accept types', () => {
    renderWithRouter(<DuplicateTest />);
    const fileInput = document.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('accept', '.txt,.md,.csv,.json');
  });

  it('shows Added Files heading', () => {
    renderWithRouter(<DuplicateTest />);
    expect(screen.getByText(/Added Files/i)).toBeInTheDocument();
  });

  it('has grid layout for file list and details', () => {
    renderWithRouter(<DuplicateTest />);
    const gridElement = document.querySelector('.grid');
    expect(gridElement).toBeInTheDocument();
  });

  it('renders empty file list initially', () => {
    renderWithRouter(<DuplicateTest />);
    expect(screen.getByText(/Added Files/i)).toBeInTheDocument();
    const fileList = screen.getByText(/Added Files/i).nextElementSibling;
    expect(fileList).toBeEmptyDOMElement();
  });
});
