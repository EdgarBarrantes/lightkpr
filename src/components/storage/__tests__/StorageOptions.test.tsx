import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { StorageOptions } from '../StorageOptions';
import { useAuth } from '../../../hooks/useAuth';
import { useSubscription } from '../../../hooks/useSubscription';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';

vi.mock('../../../hooks/useAuth');
vi.mock('../../../hooks/useSubscription');
vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('StorageOptions', () => {
  const mockUser: User = {
    id: 'test-user-id',
    email: 'test@example.com',
    app_metadata: {},
    user_metadata: {},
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

  const cardFor = (name: RegExp) => screen.getByText(name).closest('div')!.parentElement!.parentElement!;

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(mockAuthValue);
    vi.mocked(useSubscription).mockReturnValue({ plan: 'free', isPremium: false, loading: false, refresh: vi.fn() });
  });

  it('renders storage options page with header and description', () => {
    render(<StorageOptions />);

    expect(screen.getByRole('heading', { name: /storage options/i })).toBeInTheDocument();
    expect(screen.getByText(/choose where to store your secrets/i)).toBeInTheDocument();
  });

  it('displays the storage options with their features', () => {
    render(<StorageOptions />);

    expect(within(cardFor(/self storage/i)).getByText(/no storage limits/i)).toBeInTheDocument();
    expect(within(cardFor(/lightkpr cloud/i)).getByText(/files encrypted before upload/i)).toBeInTheDocument();
    expect(within(cardFor(/arweave storage/i)).getByText(/permanent decentralized storage/i)).toBeInTheDocument();
    expect(screen.getAllByTestId('storage-option-icon')).toHaveLength(4);
  });

  it('asks free users to upgrade for Arweave only', () => {
    render(<StorageOptions />);

    expect(within(cardFor(/self storage/i)).queryByRole('link', { name: /upgrade/i })).not.toBeInTheDocument();
    expect(within(cardFor(/cloudflare r2/i)).queryByRole('link', { name: /upgrade/i })).not.toBeInTheDocument();
    const upgrade = within(cardFor(/arweave storage/i)).getByRole('link', { name: /upgrade to lite plan/i });
    expect(upgrade).toHaveAttribute('href', '/pricing');
  });

  it('uses the server-resolved plan and ignores user metadata', () => {
    vi.mocked(useSubscription).mockReturnValue({ plan: 'lite', isPremium: true, loading: false, refresh: vi.fn() });
    vi.mocked(useAuth).mockReturnValue({ ...mockAuthValue, user: { ...mockUser, user_metadata: { plan: 'free' } } });

    render(<StorageOptions />);

    expect(screen.queryByRole('link', { name: /upgrade to/i })).not.toBeInTheDocument();
    expect(screen.getByText(/you are on the lite plan/i)).toBeInTheDocument();
  });

  it('handles unauthenticated users', () => {
    vi.mocked(useAuth).mockReturnValue({ ...mockAuthValue, user: null });

    render(<StorageOptions />);

    expect(screen.getByText(/sign in to access storage options/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/signin');
  });
});
