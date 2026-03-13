import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ActiveFilters from '../components/ActiveFilters';

describe('ActiveFilters Component', () => {
  const mockOnRemoveFilter = jest.fn();
  const mockOnClearAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when no filters are active', () => {
    const { container } = render(
      <ActiveFilters
        activeFilters={{}}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders type filter chips', () => {
    render(
      <ActiveFilters
        activeFilters={{ types: ['pdf', 'docx'] }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Type: PDF')).toBeInTheDocument();
    expect(screen.getByText('Type: DOCX')).toBeInTheDocument();
  });

  it('renders date range filter chip', () => {
    render(
      <ActiveFilters
        activeFilters={{ dateRange: 'week' }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Date: Last 7 Days')).toBeInTheDocument();
  });

  it('renders language filter chips', () => {
    render(
      <ActiveFilters
        activeFilters={{ languages: ['English', 'Spanish'] }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Language: English')).toBeInTheDocument();
    expect(screen.getByText('Language: Spanish')).toBeInTheDocument();
  });

  it('renders tag filter chips', () => {
    render(
      <ActiveFilters
        activeFilters={{ tags: ['tutorial', 'beginner'] }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Tag: tutorial')).toBeInTheDocument();
    expect(screen.getByText('Tag: beginner')).toBeInTheDocument();
  });

  it('renders source filter chips', () => {
    render(
      <ActiveFilters
        activeFilters={{ sources: ['Medium', 'Towards Data Science'] }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Source: Medium')).toBeInTheDocument();
    expect(screen.getByText('Source: Towards Data Science')).toBeInTheDocument();
  });

  it('displays correct filter count', () => {
    render(
      <ActiveFilters
        activeFilters={{
          types: ['pdf'],
          languages: ['English'],
          tags: ['tutorial'],
        }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    expect(screen.getByText('Active Filters (3)')).toBeInTheDocument();
  });

  it('removes individual filter when X is clicked', () => {
    render(
      <ActiveFilters
        activeFilters={{ types: ['pdf', 'docx'] }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    const removeButtons = screen.getAllByRole('button', { name: /Remove/i });
    fireEvent.click(removeButtons[0]);

    expect(mockOnRemoveFilter).toHaveBeenCalledWith(
      expect.objectContaining({
        types: ['docx'],
      })
    );
  });

  it('calls onClearAll when Clear All is clicked', () => {
    render(
      <ActiveFilters
        activeFilters={{ types: ['pdf'] }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    const clearButton = screen.getByText('Clear All');
    fireEvent.click(clearButton);

    expect(mockOnClearAll).toHaveBeenCalled();
  });

  it('renders multiple filter types together', () => {
    const { container } = render(
      <ActiveFilters
        activeFilters={{
          types: ['pdf'],
          dateRange: 'month',
          languages: ['English'],
          tags: ['tutorial', 'beginner'],
          sources: ['Medium'],
        }}
        onRemoveFilter={mockOnRemoveFilter}
        onClearAll={mockOnClearAll}
      />
    );

    // Check for the header with count (6 filter chips total: 1 type + 1 date + 1 language + 2 tags + 1 source)
    const header = container.querySelector('h4');
    expect(header).toBeInTheDocument();
    expect(header.textContent).toContain('Active Filters');
    expect(header.textContent).toContain('6');
    
    // Check individual filters
    expect(screen.getByText('Type: PDF')).toBeInTheDocument();
    expect(screen.getByText('Date: Last 30 Days')).toBeInTheDocument();
    expect(screen.getByText('Language: English')).toBeInTheDocument();
    expect(screen.getByText('Tag: tutorial')).toBeInTheDocument();
    expect(screen.getByText('Tag: beginner')).toBeInTheDocument();
    expect(screen.getByText('Source: Medium')).toBeInTheDocument();
  });
});
