import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { SecretList } from '../SecretList';
import { supabase } from '../../../config/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { User } from '@supabase/supabase-js';

// Mock dependencies
vi.mock('../../../config/supabase');
vi.mock('../../../hooks/useAuth');

describe('SecretList', () => {
  const mockUser: User = {
    id: 'test-user-id',
    email: 'test@example.com',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString(),
    role: 'authenticated',
  };

  const mockSecrets = [
    {
      id: '1',
      description: 'Test Secret 1',
      totalShares: 3,
      threshold: 2,
      lastCheckIn: new Date().toISOString(),
      checkInInterval: 7,
    },
    {
      id: '2',
      description: 'Test Secret 2',
      totalShares: 5,
      threshold: 3,
      lastCheckIn: new Date().toISOString(),
      checkInInterval: 14,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock useAuth
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      loading: false,
      error: null,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      resetPassword: vi.fn(),
    });

    // Mock Supabase client
    const mockOrder = vi.fn().mockResolvedValue({ data: mockSecrets, error: null });
    const mockSelect = vi.fn().mockReturnValue({ order: mockOrder });
    const mockEq = vi.fn().mockResolvedValue({ error: null });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq });

    vi.mocked(supabase.from).mockReturnValue({
      select: mockSelect,
      update: mockUpdate,
    } as any);
  });

  it('renders the secret list', async () => {
    render(
      <BrowserRouter>
        <SecretList />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Secret 1')).toBeInTheDocument();
      expect(screen.getByText('Test Secret 2')).toBeInTheDocument();
    });

    expect(screen.getByText('Shares: 3 (Threshold: 2)')).toBeInTheDocument();
    expect(screen.getByText('Shares: 5 (Threshold: 3)')).toBeInTheDocument();
  });

  it('handles check-in functionality', async () => {
    render(
      <BrowserRouter>
        <SecretList />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Secret 1')).toBeInTheDocument();
    });

    const checkInButtons = screen.getAllByText('Check In');
    fireEvent.click(checkInButtons[0]);

    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith('secrets');
      const mockFrom = vi.mocked(supabase.from);
      expect(mockFrom('secrets').update).toHaveBeenCalled();
    });
  });

  it('shows secret details modal', async () => {
    render(
      <BrowserRouter>
        <SecretList />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Secret 1')).toBeInTheDocument();
    });

    const detailsButtons = screen.getAllByText('Details');
    fireEvent.click(detailsButtons[0]);

    expect(screen.getByText('Secret Details')).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('Shares Configuration')).toBeInTheDocument();
    expect(screen.getByText('Check-in Schedule')).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: 'Close modal' });
    fireEvent.click(closeButton);

    expect(screen.queryByText('Secret Details')).not.toBeInTheDocument();
  });

  it('handles loading state', async () => {
    // Mock loading state
    const mockOrder = vi.fn().mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    const mockSelect = vi.fn().mockReturnValue({ order: mockOrder });
    vi.mocked(supabase.from).mockReturnValue({
      select: mockSelect,
    } as any);

    render(
      <BrowserRouter>
        <SecretList />
      </BrowserRouter>
    );

    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });

  it('handles error state', async () => {
    // Mock error state
    const mockOrder = vi.fn().mockResolvedValue({ data: null, error: new Error('Failed to fetch') });
    const mockSelect = vi.fn().mockReturnValue({ order: mockOrder });
    vi.mocked(supabase.from).mockReturnValue({
      select: mockSelect,
    } as any);

    render(
      <BrowserRouter>
        <SecretList />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Failed to fetch secrets')).toBeInTheDocument();
    });

    expect(screen.getByText('Try again')).toBeInTheDocument();
  });

  it('shows empty state when no secrets exist', async () => {
    // Mock empty state
    const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });
    const mockSelect = vi.fn().mockReturnValue({ order: mockOrder });
    vi.mocked(supabase.from).mockReturnValue({
      select: mockSelect,
    } as any);

    render(
      <BrowserRouter>
        <SecretList />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('No secrets found')).toBeInTheDocument();
    });

    expect(screen.getByText('Create your first secret')).toBeInTheDocument();
  });
}); 