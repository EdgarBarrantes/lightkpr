/// <reference types="jest" />
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CreateSecret } from '../CreateSecret';
import { useAuth } from '../../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';

const mockNavigate = vi.fn();

vi.mock('../../../hooks/useAuth');
vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => mockNavigate
}));

describe('CreateSecret', () => {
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
    resetPassword: vi.fn()
  };

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(mockAuthValue);
    vi.clearAllMocks();
  });

  it('renders the light a beacon form with all required fields', () => {
    render(<CreateSecret />);
    
    expect(screen.getByLabelText(/secret/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/total shares/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/threshold/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/check-in interval/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/include files/i)).toBeInTheDocument();
  });

  it('displays check-in configuration options', () => {
    render(<CreateSecret />);

    expect(screen.getByLabelText(/check-in interval/i)).toBeInTheDocument();
    expect(screen.getByText(/days/i)).toBeInTheDocument();
  });
}); 