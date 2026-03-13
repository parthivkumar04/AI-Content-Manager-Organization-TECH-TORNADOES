import React from 'react';
import { render, screen } from '@testing-library/react';
import SemanticSearchResults from '../components/SemanticSearchResults';

describe('SemanticSearchResults Component', () => {
  const mockResults = [
    {
      documentId: '1',
      fileName: 'Financial Report Q1.pdf',
      fileType: 'pdf',
      category: 'Finance',
      similarityScore: 0.85,
      excerpt: 'This is a financial report for the first quarter showing revenue growth.',
      createdAt: '2024-01-15T10:00:00Z',
      tags: ['finance', 'quarterly', 'report'],
    },
    {
      documentId: '2',
      fileName: 'Meeting Notes.docx',
      fileType: 'docx',
      category: 'Meetings',
      similarityScore: 0.65,
      excerpt: 'Notes from the team meeting discussing project milestones.',
      createdAt: '2024-02-20T14:30:00Z',
      tags: ['meeting', 'notes', 'project', 'team'],
    },
    {
      documentId: '3',
      fileName: 'Budget Analysis.xlsx',
      fileType: 'xlsx',
      similarityScore: 0.45,
      excerpt: 'Detailed budget analysis for the upcoming fiscal year.',
      createdAt: '2024-03-10T09:15:00Z',
      tags: ['budget'],
    },
  ];

  it('renders results count', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText('Found 3 relevant documents')).toBeInTheDocument();
  });

  it('renders singular result count', () => {
    render(<SemanticSearchResults results={[mockResults[0]]} query="financial" />);

    expect(screen.getByText('Found 1 relevant document')).toBeInTheDocument();
  });

  it('displays all result items', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText('Financial Report Q1.pdf')).toBeInTheDocument();
    expect(screen.getByText('Meeting Notes.docx')).toBeInTheDocument();
    expect(screen.getByText('Budget Analysis.xlsx')).toBeInTheDocument();
  });

  it('displays file types', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText('PDF')).toBeInTheDocument();
    expect(screen.getByText('DOCX')).toBeInTheDocument();
    expect(screen.getByText('XLSX')).toBeInTheDocument();
  });

  it('displays categories when available', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText('Finance')).toBeInTheDocument();
    expect(screen.getByText('Meetings')).toBeInTheDocument();
  });

  it('displays similarity scores', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText('85% match')).toBeInTheDocument();
    expect(screen.getByText('65% match')).toBeInTheDocument();
    expect(screen.getByText('45% match')).toBeInTheDocument();
  });

  it('applies correct color classes for high similarity scores', () => {
    const { container } = render(
      <SemanticSearchResults results={[mockResults[0]]} query="financial" />
    );

    const scoreElement = screen.getByText('85% match');
    expect(scoreElement).toHaveClass('score-high');
  });

  it('applies correct color classes for medium similarity scores', () => {
    const { container } = render(
      <SemanticSearchResults results={[mockResults[1]]} query="financial" />
    );

    const scoreElement = screen.getByText('65% match');
    expect(scoreElement).toHaveClass('score-medium');
  });

  it('applies correct color classes for low similarity scores', () => {
    const { container } = render(
      <SemanticSearchResults results={[mockResults[2]]} query="financial" />
    );

    const scoreElement = screen.getByText('45% match');
    expect(scoreElement).toHaveClass('score-low');
  });

  it('displays excerpts', () => {
    const { container } = render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(container.textContent).toContain('This is a financial report');
    expect(container.textContent).toContain('Notes from the team meeting');
    expect(container.textContent).toContain('Detailed budget analysis');
  });

  it('formats dates correctly', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText(/Jan 15, 2024/i)).toBeInTheDocument();
    expect(screen.getByText(/Feb 20, 2024/i)).toBeInTheDocument();
    expect(screen.getByText(/Mar 10, 2024/i)).toBeInTheDocument();
  });

  it('displays tags when available', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    expect(screen.getByText('finance, quarterly, report')).toBeInTheDocument();
    expect(screen.getByText('budget')).toBeInTheDocument();
  });

  it('shows tag overflow indicator', () => {
    render(<SemanticSearchResults results={mockResults} query="financial" />);

    // Second result has 4 tags, should show +1
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('highlights query terms in excerpts', () => {
    const { container } = render(
      <SemanticSearchResults results={mockResults} query="financial report" />
    );

    const marks = container.querySelectorAll('mark');
    expect(marks.length).toBeGreaterThan(0);
  });

  it('handles empty results array', () => {
    render(<SemanticSearchResults results={[]} query="test" />);

    expect(screen.getByText('Found 0 relevant documents')).toBeInTheDocument();
  });

  it('handles results without category', () => {
    const resultWithoutCategory = {
      ...mockResults[0],
      category: null,
    };

    render(<SemanticSearchResults results={[resultWithoutCategory]} query="test" />);

    expect(screen.getByText('Financial Report Q1.pdf')).toBeInTheDocument();
    expect(screen.queryByText('Finance')).not.toBeInTheDocument();
  });

  it('handles results without tags', () => {
    const resultWithoutTags = {
      ...mockResults[0],
      tags: null,
    };

    render(<SemanticSearchResults results={[resultWithoutTags]} query="test" />);

    expect(screen.getByText('Financial Report Q1.pdf')).toBeInTheDocument();
  });

  it('handles empty query for highlighting', () => {
    const { container } = render(<SemanticSearchResults results={mockResults} query="" />);

    expect(container.textContent).toContain('This is a financial report');
  });

  it('does not highlight short words', () => {
    const { container } = render(
      <SemanticSearchResults results={mockResults} query="is a" />
    );

    // Short words (length <= 2) should not be highlighted
    const marks = container.querySelectorAll('mark');
    expect(marks.length).toBe(0);
  });
});
