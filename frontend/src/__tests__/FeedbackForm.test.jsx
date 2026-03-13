import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import FeedbackForm from '../pages/FeedbackForm';
import * as feedbackApi from '../api/feedbackApi';

jest.mock('../api/feedbackApi');

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('FeedbackForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders feedback form correctly', () => {
    renderWithRouter(<FeedbackForm />);
    
    expect(screen.getByText(/Share Your Feedback/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByText(/Rating \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Your Feedback/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit Feedback/i })).toBeInTheDocument();
  });

  it('shows validation errors for empty fields', async () => {
    renderWithRouter(<FeedbackForm />);
    
    const submitButton = screen.getByRole('button', { name: /Submit Feedback/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Please select a rating/i)).toBeInTheDocument();
      expect(screen.getByText(/Please select a category/i)).toBeInTheDocument();
      expect(screen.getByText(/Message is required/i)).toBeInTheDocument();
    });
  });

  it('prevents submission with invalid email', async () => {
    feedbackApi.submitFeedback.mockResolvedValue({ message: 'Success' });
    
    renderWithRouter(<FeedbackForm />);
    
    const nameInput = screen.getByLabelText(/Name/i);
    const emailInput = screen.getByLabelText(/Email/i);
    const messageInput = screen.getByLabelText(/Your Feedback/i);
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.change(screen.getByLabelText(/Category/i), { target: { value: 'Praise' } });
    fireEvent.change(messageInput, { target: { value: 'This is a test message' } });
    
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[4]);
    
    const submitButton = screen.getByRole('button', { name: /Submit Feedback/i });
    fireEvent.click(submitButton);

    // Should not call API with invalid email - validation prevents submission
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(feedbackApi.submitFeedback).not.toHaveBeenCalled();
  });

  it('prevents submission with short message', async () => {
    feedbackApi.submitFeedback.mockResolvedValue({ message: 'Success' });
    
    renderWithRouter(<FeedbackForm />);
    
    const nameInput = screen.getByLabelText(/Name/i);
    const emailInput = screen.getByLabelText(/Email/i);
    const messageInput = screen.getByLabelText(/Your Feedback/i);
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } });
    fireEvent.change(screen.getByLabelText(/Category/i), { target: { value: 'Praise' } });
    fireEvent.change(messageInput, { target: { value: 'Short' } });
    
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[4]);
    
    const submitButton = screen.getByRole('button', { name: /Submit Feedback/i });
    fireEvent.click(submitButton);

    // Should not call API with short message - validation prevents submission
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(feedbackApi.submitFeedback).not.toHaveBeenCalled();
  });

  it('submits form successfully with valid data', async () => {
    feedbackApi.submitFeedback.mockResolvedValue({ message: 'Success' });
    
    renderWithRouter(<FeedbackForm />);
    
    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: 'John Doe' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'john@example.com' } });
    
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[4]); // Click 5th star
    
    fireEvent.change(screen.getByLabelText(/Category/i), { target: { value: 'Praise' } });
    fireEvent.change(screen.getByLabelText(/Your Feedback/i), { 
      target: { value: 'This is a great application!' } 
    });
    
    const submitButton = screen.getByRole('button', { name: /Submit Feedback/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(feedbackApi.submitFeedback).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        rating: 5,
        category: 'Praise',
        message: 'This is a great application!'
      });
      expect(screen.getByText(/Thank you! Your feedback has been submitted successfully/i)).toBeInTheDocument();
    });
  });

  it('shows error message on submission failure', async () => {
    feedbackApi.submitFeedback.mockRejectedValue({
      response: { data: { message: 'Server error' } }
    });
    
    renderWithRouter(<FeedbackForm />);
    
    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: 'John Doe' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'john@example.com' } });
    
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[4]);
    
    fireEvent.change(screen.getByLabelText(/Category/i), { target: { value: 'Praise' } });
    fireEvent.change(screen.getByLabelText(/Your Feedback/i), { 
      target: { value: 'This is a great application!' } 
    });
    
    const submitButton = screen.getByRole('button', { name: /Submit Feedback/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Server error/i)).toBeInTheDocument();
    });
  });

  it('clears form after successful submission', async () => {
    feedbackApi.submitFeedback.mockResolvedValue({ message: 'Success' });
    
    renderWithRouter(<FeedbackForm />);
    
    const nameInput = screen.getByLabelText(/Name/i);
    const emailInput = screen.getByLabelText(/Email/i);
    const messageInput = screen.getByLabelText(/Your Feedback/i);
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } });
    
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[4]);
    
    fireEvent.change(screen.getByLabelText(/Category/i), { target: { value: 'Praise' } });
    fireEvent.change(messageInput, { target: { value: 'This is a great application!' } });
    
    const submitButton = screen.getByRole('button', { name: /Submit Feedback/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(nameInput.value).toBe('');
      expect(emailInput.value).toBe('');
      expect(messageInput.value).toBe('');
    });
  });

  it('updates character count as user types', () => {
    renderWithRouter(<FeedbackForm />);
    
    const messageInput = screen.getByLabelText(/Your Feedback/i);
    fireEvent.change(messageInput, { target: { value: 'Test message' } });
    
    expect(screen.getByText(/12 characters/i)).toBeInTheDocument();
  });
});
