/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import AuthDashboard from '../pages/auth/Dashboard.jsx';

describe('Auth Dashboard.jsx', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders heading and default user when no user stored', () => {
    render(<AuthDashboard />);
    expect(screen.getByRole('heading', { name: /Dashboard/i })).toBeInTheDocument();
    expect(screen.getByText(/Welcome back, User!/i)).toBeInTheDocument();
    expect(screen.getByText(/Quick Actions/i)).toBeInTheDocument();
    expect(screen.getByText(/View library/i)).toBeInTheDocument();
  });

  it('renders provided user username', () => {
    render(<AuthDashboard user={{ username: 'alice' }} />);
    expect(screen.getByText(/Welcome back, alice!/i)).toBeInTheDocument();
  });

  it('uses localStorage user when available', () => {
    localStorage.setItem('user', JSON.stringify({ username: 'bob' }));
    render(<AuthDashboard />);
    expect(screen.getByText(/Welcome back, bob!/i)).toBeInTheDocument();
  });
});