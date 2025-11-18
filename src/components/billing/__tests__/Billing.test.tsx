import React from 'react';
import { render, screen, within, waitFor } from '@testing-library/react';
import { Billing } from '../Billing';
import { useAuth } from '../../../hooks/useAuth';
import { getPaymentHistory, getActiveSubscription } from '../../../lib/payment';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';

vi.mock('../../../hooks/useAuth');
vi.mock('../../../lib/payment');
vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('Billing', () => {
  const mockUser: User = {
    id: 'test-user-id',
    email: 'test@example.com',
    app_metadata: {},
    user_metadata: {
      plan: 'free',
      nextBillingDate: '2025-01-01'
    },
    aud: 'authenticated',
    created_at: '2024-01-01'
  };

  const mockAuthValue = {
    user: mockUser,
    loading: false,
    error: null as AuthError | null,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    resetPassword: vi.fn()
  };

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(mockAuthValue);
    vi.mocked(getPaymentHistory).mockResolvedValue([]);
    vi.mocked(getActiveSubscription).mockResolvedValue(null);
  });

  it('renders billing page with header and description', () => {
    render(<Billing />);
    
    const header = screen.getByRole('heading', { name: /billing/i });
    expect(header).toBeInTheDocument();
    expect(screen.getByText(/manage your subscription/i)).toBeInTheDocument();
  });

  it('shows change plan button linking to pricing', () => {
    render(<Billing />);
    
    const changePlanButton = screen.getByRole('link', { name: /change plan/i });
    expect(changePlanButton).toBeInTheDocument();
    expect(changePlanButton).toHaveAttribute('href', '/pricing');
  });

  it('displays payment history section with empty state', async () => {
    render(<Billing />);

    const historySection = screen.getByRole('heading', { name: /payment history/i }).closest('div');
    expect(historySection).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/no payment history available/i)).toBeInTheDocument();
    });
  });

  it('handles basic plan display', () => {
    vi.mocked(useAuth).mockReturnValue({
      ...mockAuthValue,
      user: {
        ...mockUser,
        user_metadata: {
          plan: 'basic'
        }
      }
    });

    render(<Billing />);
    
    const planSection = screen.getByText(/current plan/i).closest('div');
    expect(within(planSection!).getByText(/basic plan/i)).toBeInTheDocument();
    expect(within(planSection!).queryByText(/next billing date/i)).not.toBeInTheDocument();
  });

  it('displays payment history table headers', () => {
    render(<Billing />);
    
    const headers = ['Date', 'Description', 'Amount', 'Status'];
    headers.forEach(header => {
      expect(screen.getByRole('columnheader', { name: header })).toBeInTheDocument();
    });
  });

  it('handles missing user metadata gracefully', () => {
    vi.mocked(useAuth).mockReturnValue({
      ...mockAuthValue,
      user: {
        ...mockUser,
        user_metadata: {}
      }
    });

    render(<Billing />);
    
    expect(screen.getByText(/free plan/i)).toBeInTheDocument();
    expect(screen.queryByText(/next billing date/i)).not.toBeInTheDocument();
  });
}); 