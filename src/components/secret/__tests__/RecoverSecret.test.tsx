import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { RecoverSecret } from '../RecoverSecret';
import { SecretSplittingService } from '../../../services/SecretSplittingService';
import { EncryptionService } from '../../../services/EncryptionService';

// Mock services
vi.mock('../../../services/SecretSplittingService');
vi.mock('../../../services/EncryptionService');

describe('RecoverSecret', () => {
  const mockEncryptedSecret = 'encrypted-secret';
  const mockDecryptedSecret = 'decrypted-secret';
  const mockShares = ['share1', 'share2'];
  const mockVerificationHash = 'verification-hash';

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup mock implementations
    vi.mocked(SecretSplittingService.prototype.combineShares).mockResolvedValue(mockEncryptedSecret);
    vi.mocked(EncryptionService.prototype.decrypt).mockResolvedValue(mockDecryptedSecret);
  });

  it('renders the recover secret form', () => {
    render(
      <BrowserRouter>
        <RecoverSecret />
      </BrowserRouter>
    );

    expect(screen.getByRole('heading', { name: 'Recover Secret' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Enter Share/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Verification Hash/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recover Secret' })).toBeDisabled();
  });

  it('allows adding and removing shares', () => {
    render(
      <BrowserRouter>
        <RecoverSecret />
      </BrowserRouter>
    );

    const shareInput = screen.getByLabelText(/Enter Share/i);

    // Add first share
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });
    expect(screen.getByText('Share #1')).toBeInTheDocument();

    // Add second share
    fireEvent.change(shareInput, { target: { value: mockShares[1] } });
    expect(screen.getByText('Share #2')).toBeInTheDocument();

    // Remove first share
    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    fireEvent.click(removeButtons[0]);

    expect(screen.queryByTestId('share-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('share-2')).toBeInTheDocument();
  });

  it('successfully recovers a secret', async () => {
    render(
      <BrowserRouter>
        <RecoverSecret />
      </BrowserRouter>
    );

    // Add shares
    const shareInput = screen.getByLabelText(/Enter Share/i);
    mockShares.forEach(share => {
      fireEvent.change(shareInput, { target: { value: share } });
    });

    // Add verification hash
    const hashInput = screen.getByLabelText(/Verification Hash/i);
    fireEvent.change(hashInput, { target: { value: mockVerificationHash } });

    // Click recover button
    const recoverButton = screen.getByRole('button', { name: /Recover Secret/i });
    fireEvent.click(recoverButton);

    // Wait for the secret to be recovered
    await waitFor(() => {
      expect(screen.getByText(mockDecryptedSecret)).toBeInTheDocument();
    });

    // Verify service calls
    expect(SecretSplittingService.prototype.combineShares).toHaveBeenCalledWith(mockShares);
    expect(EncryptionService.prototype.decrypt).toHaveBeenCalledWith(
      mockEncryptedSecret,
      mockVerificationHash
    );
  });

  it('handles errors during recovery', async () => {
    // Mock error
    vi.mocked(SecretSplittingService.prototype.combineShares).mockRejectedValue(
      new Error('Failed to combine shares')
    );

    render(
      <BrowserRouter>
        <RecoverSecret />
      </BrowserRouter>
    );

    // Add shares and hash
    const shareInput = screen.getByLabelText(/Enter Share/i);
    mockShares.forEach(share => {
      fireEvent.change(shareInput, { target: { value: share } });
    });

    const hashInput = screen.getByLabelText(/Verification Hash/i);
    fireEvent.change(hashInput, { target: { value: mockVerificationHash } });

    // Click recover button
    const recoverButton = screen.getByRole('button', { name: /Recover Secret/i });
    fireEvent.click(recoverButton);

    // Wait for error message
    await waitFor(() => {
      expect(screen.getByText('Failed to combine shares')).toBeInTheDocument();
    });
  });

  it('prevents duplicate shares', () => {
    render(
      <BrowserRouter>
        <RecoverSecret />
      </BrowserRouter>
    );

    const shareInput = screen.getByLabelText(/Enter Share/i);

    // Add the same share twice
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });

    // Should only show one share
    expect(screen.getAllByText(/Share #/)).toHaveLength(1);
  });

  it('disables recover button without sufficient shares', () => {
    render(
      <BrowserRouter>
        <RecoverSecret />
      </BrowserRouter>
    );

    const recoverButton = screen.getByRole('button', { name: /Recover Secret/i });
    expect(recoverButton).toBeDisabled();

    // Add one share
    const shareInput = screen.getByLabelText(/Enter Share/i);
    fireEvent.change(shareInput, { target: { value: mockShares[0] } });

    // Add verification hash
    const hashInput = screen.getByLabelText(/Verification Hash/i);
    fireEvent.change(hashInput, { target: { value: mockVerificationHash } });

    // Button should still be disabled with only one share
    expect(recoverButton).toBeDisabled();

    // Add second share
    fireEvent.change(shareInput, { target: { value: mockShares[1] } });

    // Button should be enabled with two shares and verification hash
    expect(recoverButton).not.toBeDisabled();
  });
}); 