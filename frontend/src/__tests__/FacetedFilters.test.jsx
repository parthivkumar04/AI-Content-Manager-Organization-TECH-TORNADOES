import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import FacetedFilters from '../components/FacetedFilters';

describe('FacetedFilters Component', () => {
  const mockResults = [
    {
      fileType: 'pdf',
      language: 'English',
      tags: ['tutorial', 'beginner'],
      source: 'Medium',
      createdAt: '2024-01-15T10:00:00Z',
    },
    {
      fileType: 'pdf',
      language: 'English',
      tags: ['advanced', 'tutorial'],
      source: 'Medium',
      createdAt: '2024-02-20T14:30:00Z',
    },
    {
      fileType: 'docx',
      language: 'Spanish',
      tags: ['beginner'],
      source: 'Towards Data Science',
      createdAt: '2024-03-10T09:15:00Z',
    },
  ];

  const mockOnFilterChange = jest.fn();
  const mockOnClearAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders filter sections', () => {
    render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{}}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Filters')).toBeInTheDocument();
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Date Range')).toBeInTheDocument();
  });

  it('displays correct facet counts', () => {
    const { container } = render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{}}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    // Check that facet counts are displayed
    const countBadges = container.querySelectorAll('.faceted-filter-option-count');
    expect(countBadges.length).toBeGreaterThan(0);

    // PDF appears twice, DOCX appears once
    const counts = Array.from(countBadges).map(badge => badge.textContent);
    expect(counts).toContain('2');
    expect(counts).toContain('1');
  });

  it('handles type filter selection', () => {
    const { container } = render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{}}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    // Find the PDF checkbox by its label text
    const pdfLabel = screen.getByText('PDF');
    const pdfCheckbox = pdfLabel.closest('label').querySelector('input[type="checkbox"]');

    if (pdfCheckbox) {
      fireEvent.click(pdfCheckbox);

      expect(mockOnFilterChange).toHaveBeenCalledWith(
        expect.objectContaining({
          types: ['pdf'],
        })
      );
    }
  });

  it('shows active filter count', () => {
    const { container } = render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{ types: ['pdf'], languages: ['English'] }}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    // Check for the filter count badge in the header
    const filterBadge = container.querySelector('.faceted-filter-count-badge');
    expect(filterBadge).toBeInTheDocument();
    expect(filterBadge.textContent).toBe('2');
  });

  it('calls onClearAll when Clear All is clicked', () => {
    render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{ types: ['pdf'] }}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    const clearButton = screen.getByText('Clear All');
    fireEvent.click(clearButton);

    expect(mockOnClearAll).toHaveBeenCalled();
  });

  it('expands and collapses sections', () => {
    render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{}}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    // Language section is expanded by default, so English should be visible
    expect(screen.getByText('English')).toBeInTheDocument();

    // Click to collapse the Language section
    const languageButton = screen.getByText('Language');
    fireEvent.click(languageButton);

    // English should no longer be visible after collapsing
    expect(screen.queryByText('English')).not.toBeInTheDocument();
  });

  it('handles date range selection', () => {
    render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{}}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    // First expand the Date Range section
    const dateRangeButton = screen.getByText('Date Range');
    fireEvent.click(dateRangeButton);

    // Now select the week radio button
    const weekRadio = screen.getByLabelText('Last 7 Days');
    fireEvent.click(weekRadio);

    expect(mockOnFilterChange).toHaveBeenCalledWith(
      expect.objectContaining({
        dateRange: 'week',
      })
    );
  });

  it('shows custom date inputs when custom range selected', () => {
    render(
      <FacetedFilters
        results={mockResults}
        activeFilters={{ dateRange: 'custom' }}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    // First expand the Date Range section
    const dateRangeButton = screen.getByText('Date Range');
    fireEvent.click(dateRangeButton);

    // Now the custom date inputs should be visible
    const dateInputs = screen.getAllByPlaceholderText(/From|To/i);
    expect(dateInputs.length).toBeGreaterThan(0);
  });

  it('handles empty results gracefully', () => {
    render(
      <FacetedFilters
        results={[]}
        activeFilters={{}}
        onFilterChange={mockOnFilterChange}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('No types available')).toBeInTheDocument();
  });
});
