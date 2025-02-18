import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { StorageOptions } from '../StorageOptions';
import { useAuth } from '../../../hooks/useAuth';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';

vi.mock('../../../hooks/useAuth');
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
    user_metadata: {
      plan: 'free'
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
  });

  it('renders storage options page with header and description', () => {
    render(<StorageOptions />);
    
    expect(screen.getByText(/storage options/i)).toBeInTheDocument();
    expect(screen.getByText(/choose where to store your secrets/i)).toBeInTheDocument();
  });

  it('displays all storage options with their features', () => {
    render(<StorageOptions />);
    
    // Self Storage
    const selfStorage = screen.getByText(/self storage/i).closest('div');
    expect(within(selfStorage!.parentElement!.parentElement!).getByText(/use your own storage solution/i)).toBeInTheDocument();
    expect(within(selfStorage!.parentElement!.parentElement!).getByText(/store secrets locally/i)).toBeInTheDocument();
    expect(within(selfStorage!.parentElement!.parentElement!).getByText(/no storage limits/i)).toBeInTheDocument();

    // Arweave Storage
    const arweaveStorage = screen.getByText(/arweave storage/i).closest('div');
    expect(within(arweaveStorage!.parentElement!.parentElement!).getByText(/permanent decentralized storage/i)).toBeInTheDocument();
    expect(within(arweaveStorage!.parentElement!.parentElement!).getByText(/up to 100mb per secret/i)).toBeInTheDocument();

    // Enterprise Cloud
    const enterpriseStorage = screen.getByText(/enterprise cloud/i).closest('div');
    expect(within(enterpriseStorage!.parentElement!.parentElement!).getByText(/enterprise-grade secure cloud storage/i)).toBeInTheDocument();
    expect(within(enterpriseStorage!.parentElement!.parentElement!).getByText(/up to 5gb total storage/i)).toBeInTheDocument();
  });

  it('shows correct upgrade paths for free plan users', () => {
    render(<StorageOptions />);
    
    // Self Storage should be available
    const selfStorage = screen.getByText(/self storage/i).closest('div');
    expect(within(selfStorage!.parentElement!.parentElement!).queryByRole('link', { name: /upgrade/i })).not.toBeInTheDocument();

    // Arweave Storage should require basic plan
    const arweaveStorage = screen.getByText(/arweave storage/i).closest('div');
    expect(within(arweaveStorage!.parentElement!.parentElement!).getByRole('link', { name: /upgrade to basic plan/i })).toBeInTheDocument();

    // Enterprise Cloud should require premium plan
    const enterpriseStorage = screen.getByText(/enterprise cloud/i).closest('div');
    expect(within(enterpriseStorage!.parentElement!.parentElement!).getByRole('link', { name: /upgrade to premium plan/i })).toBeInTheDocument();
  });

  it('shows correct available options for basic plan users', () => {
    vi.mocked(useAuth).mockReturnValue({
      ...mockAuthValue,
      user: {
        ...mockUser,
        user_metadata: {
          plan: 'basic'
        }
      }
    });

    render(<StorageOptions />);
    
    // Self Storage and Arweave should be available
    expect(screen.queryByRole('link', { name: /upgrade to basic plan/i })).not.toBeInTheDocument();
    
    // Enterprise Cloud should still require upgrade
    const enterpriseStorage = screen.getByText(/enterprise cloud/i).closest('div');
    expect(within(enterpriseStorage!.parentElement!.parentElement!).getByRole('link', { name: /upgrade to premium plan/i })).toBeInTheDocument();
  });

  it('shows all options available for premium plan users', () => {
    vi.mocked(useAuth).mockReturnValue({
      ...mockAuthValue,
      user: {
        ...mockUser,
        user_metadata: {
          plan: 'premium'
        }
      }
    });

    render(<StorageOptions />);
    
    // No upgrade buttons should be visible
    expect(screen.queryByRole('link', { name: /upgrade to/i })).not.toBeInTheDocument();
    
    // All storage options should be available
    const options = ['self storage', 'arweave storage', 'enterprise cloud'];
    options.forEach(option => {
      const element = screen.getByText(new RegExp(option, 'i')).closest('div');
      expect(within(element!.parentElement!.parentElement!).queryByRole('link', { name: /upgrade/i })).not.toBeInTheDocument();
    });
  });

  it('displays storage option icons', () => {
    render(<StorageOptions />);
    
    const options = screen.getAllByTestId('storage-option-icon');
    expect(options).toHaveLength(3); // One icon for each storage option
  });

  it('links upgrade buttons to pricing page', () => {
    render(<StorageOptions />);
    
    const upgradeButtons = screen.getAllByRole('link', { name: /upgrade to/i });
    upgradeButtons.forEach(button => {
      expect(button).toHaveAttribute('href', '/pricing');
    });
  });

  it('handles unauthenticated users', () => {
    vi.mocked(useAuth).mockReturnValue({
      ...mockAuthValue,
      user: null
    });

    render(<StorageOptions />);
    
    expect(screen.getByText(/sign in to access storage options/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/signin');
  });
}); 