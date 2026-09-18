import React from 'react';
import { render, screen } from '@testing-library/react';
import { SecretList } from '../SecretList';
import { useAuth } from '../../../hooks/useAuth';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';
import { supabase } from '../../../config/supabase';

vi.mock('../../../hooks/useAuth');
vi.mock('../../../config/supabase');
vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('SecretList', () => {
  const mockUser: User = {
    id: 'test-user-id',
    email: 'test@example.com',
    app_metadata: {},
    user_metadata: { plan: 'free' },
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

  const mockSecrets = [
    {
      id: '1',
      description: 'Test Secret 1',
      total_shares: 3,
      threshold: 2,
      last_check_in: '2024-01-01',
      check_in_interval: 30
    },
    {
      id: '2',
      description: 'Test Secret 2',
      total_shares: 5,
      threshold: 3,
      last_check_in: '2024-01-01',
      check_in_interval: 30
    }
  ];

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(mockAuthValue);
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: mockSecrets, error: null })
      })
    } as any);
  });

  it('handles loading state', () => {
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue(new Promise(() => {}))
      })
    } as any);

    render(<SecretList />);
    
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });

  it('handles error state', async () => {
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: null, error: new Error('Failed to fetch') })
      })
    } as any);

    render(<SecretList />);
    
    expect(await screen.findByText(/failed to fetch secrets/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
}); 