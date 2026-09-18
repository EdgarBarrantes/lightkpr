import React from 'react';
import { render, screen, within, waitFor } from '@testing-library/react';
import { Billing } from '../Billing';
import { useAuth } from '../../../hooks/useAuth';
import { useSubscription } from '../../../hooks/useSubscription';
import { getPaymentHistory, getActiveSubscription } from '../../../lib/payment';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';

vi.mock('../../../hooks/useAuth');
vi.mock('../../../hooks/useSubscription');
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
    resetPassword: vi.fn(),
    refreshMfaStatus: vi.fn(),
    session: null,
    mfaRequired: false,
    mfaChecked: true
  };

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(mockAuthValue);
    vi.mocked(useSubscription).mockReturnValue({ plan: 'free', isPremium: false, loading: false, refresh: vi.fn() });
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

  it('displays the plan resolved by the server, not user metadata', () => {
    vi.mocked(useSubscription).mockReturnValue({ plan: 'lite', isPremium: true, loading: false, refresh: vi.fn() });
    vi.mocked(useAuth).mockReturnValue({
      ...mockAuthValue,
      user: {
        ...mockUser,
        user_metadata: {
          plan: 'unlimited'
        }
      }
    });

    render(<Billing />);
    
    const planSection = screen.getByText(/current plan/i).closest('div');
    expect(within(planSection!).getByText(/lite plan/i)).toBeInTheDocument();
    expect(within(planSection!).queryByText(/unlimited plan/i)).not.toBeInTheDocument();
    expect(within(planSection!).queryByText(/next billing date/i)).not.toBeInTheDocument();
  });

  it('displays payment history table headers', () => {
    render(<Billing />);
    
    const headers = ['Date', 'Description', 'Amount', 'Status'];
    headers.forEach(header => {
      expect(screen.getByRole('columnheader', { name: header })).toBeInTheDocument();
    });
  });

  it('shows the free plan and no billing date when there is no subscription', () => {
    render(<Billing />);
    
    expect(screen.getByText(/free plan/i)).toBeInTheDocument();
    expect(screen.queryByText(/next billing date/i)).not.toBeInTheDocument();
  });

  it('shows the next billing date from the active subscription', async () => {
    vi.mocked(useSubscription).mockReturnValue({ plan: 'unlimited', isPremium: true, loading: false, refresh: vi.fn() });
    vi.mocked(getActiveSubscription).mockResolvedValue({
      id: 'sub-1', user_id: 'test-user-id', plan_type: 'unlimited', status: 'active',
      expires_at: '2030-01-01T00:00:00Z', created_at: '2029-01-01T00:00:00Z'
    });

    render(<Billing />);

    await waitFor(() => {
      expect(screen.getByText(/next billing date/i)).toBeInTheDocument();
    });
  });
}); 