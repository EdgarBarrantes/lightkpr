import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RecoverSecret } from '../RecoverSecret';
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useLocation: () => ({ pathname: '/recover' })
}));

describe('RecoverSecret', () => {
  const mockShares = [
    JSON.stringify({
      keyShare: 'key1',
      secretShare: 'share1'
    }),
    JSON.stringify({
      keyShare: 'key2',
      secretShare: 'share2'
    })
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the recover secret form', () => {
    render(<RecoverSecret />);
    
    expect(screen.getByRole('heading', { name: 'Recover Secret' })).toBeInTheDocument();
    expect(screen.getByLabelText(/enter share json/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recover Secret' })).toBeDisabled();
  });

  it('allows adding and removing shares', () => {
    render(<RecoverSecret />);
    
    const shareInput = screen.getByLabelText(/enter share json/i);

    // Add first share
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });
    expect(screen.getByText(/key and secret share pair added/i)).toBeInTheDocument();
    expect(screen.getByText(/share #1/i)).toBeInTheDocument();

    // Add second share
    fireEvent.change(shareInput, { target: { value: mockShares[1] } });
    expect(screen.getAllByText(/key and secret share pair added/i)).toHaveLength(2);
    expect(screen.getByText(/share #2/i)).toBeInTheDocument();

    // Remove a share
    fireEvent.click(screen.getAllByRole('button', { name: /remove/i })[0]);
    expect(screen.getAllByText(/key and secret share pair added/i)).toHaveLength(1);
  });

  it('handles errors during recovery', async () => {
    render(<RecoverSecret />);
    
    const shareInput = screen.getByLabelText(/enter share json/i);

    // Add invalid share
    fireEvent.change(shareInput, { target: { value: 'invalid json' } });
    expect(screen.getByText(/invalid share format/i)).toBeInTheDocument();

    // Add valid shares
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });
    fireEvent.change(shareInput, { target: { value: mockShares[1] } });

    // Click recover
    fireEvent.click(screen.getByRole('button', { name: 'Recover Secret' }));

    // Verify error handling
    await waitFor(() => {
      expect(screen.getByText(/failed to combine shares/i)).toBeInTheDocument();
    });
  });

  it('prevents duplicate shares', () => {
    render(<RecoverSecret />);
    
    const shareInput = screen.getByLabelText(/enter share json/i);

    // Add same share twice
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });

    // Should show error and not add duplicate
    expect(screen.getByText(/this share has already been added/i)).toBeInTheDocument();
    expect(screen.getAllByText(/share #/i)).toHaveLength(1);
  });

  it('disables recover button without sufficient shares', () => {
    render(<RecoverSecret />);
    
    const shareInput = screen.getByLabelText(/enter share json/i);

    // Add one share
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });

    // Button should be disabled with only one share
    expect(screen.getByRole('button', { name: 'Recover Secret' })).toBeDisabled();

    // Add second share
    fireEvent.change(shareInput, { target: { value: mockShares[1] } });

    // Button should be enabled with two shares
    expect(screen.getByRole('button', { name: 'Recover Secret' })).toBeEnabled();
  });
}); 