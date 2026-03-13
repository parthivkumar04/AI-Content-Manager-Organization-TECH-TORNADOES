import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import FeedbackDashboard from '../pages/FeedbackDashboard';
import * as feedbackApi from '../api/feedbackApi';

jest.mock('../api/feedbackApi');

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

const mockFeedback = [
  {
    _id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    rating: 5,
    category: 'Praise',
    message: 'Great application!',
    status: 'new',
    createdAt: new Date().toISOString()
  },
  {
    _id: '2',
    name: 'Jane Smith',
    email: 'jane@example.com',
    rating: 3,
    category: 'Bug Report',
    message: 'Found a bug in the search feature',
    status: 'reviewed',
    createdAt: new Date().toISOString()
  }
];

const mockStats = {
  totalCount: 2,
  avgRating: '4.00',
  categoryBreakdown: [
    { _id: 'Praise', count: 1 },
    { _id: 'Bug Report', count: 1 }
  ],
  ratingDistribution: [
    { _id: 3, count: 1 },
    { _id: 5, count: 1 }
  ]
};

describe('FeedbackDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    feedbackApi.getAllFeedback.mockResolvedValue({ feedback: mockFeedback, count: 2 });
    feedbackApi.getFeedbackStats.mockResolvedValue(mockStats);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders dashboard with feedback data', async () => {
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/Feedback Dashboard/i)).toBeInTheDocument();
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    });
  });

  it('displays statistics correctly', async () => {
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument(); // Total count
      expect(screen.getByText('4.00 ⭐')).toBeInTheDocument(); // Average rating
    });
  });

  it('filters feedback by category', async () => {
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const categorySelect = screen.getByDisplayValue(/All Categories/i);
    fireEvent.change(categorySelect, { target: { value: 'Praise' } });

    await waitFor(() => {
      expect(feedbackApi.getAllFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Praise' })
      );
    });
  });

  it('filters feedback by rating', async () => {
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const ratingSelect = screen.getByDisplayValue(/All Ratings/i);
    fireEvent.change(ratingSelect, { target: { value: '5' } });

    await waitFor(() => {
      expect(feedbackApi.getAllFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ rating: '5' })
      );
    });
  });

  it('searches feedback', async () => {
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Search by name/i);
    fireEvent.change(searchInput, { target: { value: 'John' } });

    await waitFor(() => {
      expect(feedbackApi.getAllFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'John' })
      );
    });
  });

  it('deletes feedback after confirmation', async () => {
    window.confirm = jest.fn(() => true);
    feedbackApi.deleteFeedback.mockResolvedValue({ message: 'Deleted' });
    
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByTitle(/Delete feedback/i);
    fireEvent.click(deleteButtons[0]);

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalled();
      expect(feedbackApi.deleteFeedback).toHaveBeenCalledWith('1');
    });
  });

  it('does not delete feedback if not confirmed', async () => {
    window.confirm = jest.fn(() => false);
    
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByTitle(/Delete feedback/i);
    fireEvent.click(deleteButtons[0]);

    expect(window.confirm).toHaveBeenCalled();
    expect(feedbackApi.deleteFeedback).not.toHaveBeenCalled();
  });

  it('updates feedback status', async () => {
    feedbackApi.updateFeedbackStatus.mockResolvedValue({ message: 'Updated' });
    
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const statusSelects = screen.getAllByDisplayValue(/New/i);
    fireEvent.change(statusSelects[0], { target: { value: 'reviewed' } });

    await waitFor(() => {
      expect(feedbackApi.updateFeedbackStatus).toHaveBeenCalledWith('1', 'reviewed');
    });
  });

  it('shows loading state', () => {
    feedbackApi.getAllFeedback.mockImplementation(() => new Promise(() => {}));
    feedbackApi.getFeedbackStats.mockImplementation(() => new Promise(() => {}));
    
    renderWithRouter(<FeedbackDashboard />);
    
    expect(screen.getByText(/Loading feedback/i)).toBeInTheDocument();
  });

  it('shows no feedback message when empty', async () => {
    feedbackApi.getAllFeedback.mockResolvedValue({ feedback: [], count: 0 });
    
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/No feedback found/i)).toBeInTheDocument();
    });
  });

  it('sorts feedback by different criteria', async () => {
    renderWithRouter(<FeedbackDashboard />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const sortSelect = screen.getByDisplayValue(/Sort by Date/i);
    fireEvent.change(sortSelect, { target: { value: 'rating' } });

    await waitFor(() => {
      expect(feedbackApi.getAllFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: 'rating' })
      );
    });
  });
});
