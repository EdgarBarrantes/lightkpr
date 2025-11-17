import React, { useState } from 'react';
import { supabase } from '../../config/supabase';
import type { Secret } from '../../types';

interface EmergencyReleaseModalProps {
  secret: Secret;
  onClose: () => void;
  onRelease: () => void;
}

export function EmergencyReleaseModal({ secret, onClose, onRelease }: EmergencyReleaseModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [releasing, setReleasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRelease = async () => {
    if (confirmText !== secret.description) {
      setError('Confirmation text does not match. Please type the exact description.');
      return;
    }

    setReleasing(true);
    setError(null);

    try {
      // Call the emergency release function
      const { error: releaseError } = await supabase
        .rpc('trigger_emergency_release', { p_secret_id: secret.id });

      if (releaseError) throw releaseError;

      // Success - notify parent and close
      onRelease();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to trigger emergency release');
      console.error('Error triggering emergency release:', err);
    } finally {
      setReleasing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="ml-3 text-lg font-medium text-gray-900">
              🚨 Emergency Release
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={releasing}
            className="text-gray-400 hover:text-gray-500 disabled:opacity-50"
            aria-label="Close modal"
          >
            <span className="sr-only">Close</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                WARNING: This action cannot be undone
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p className="mb-2">
                  Emergency Release will <strong>immediately send all shares</strong> to their assigned contacts via email. This should only be used in genuine emergencies.
                </p>
                <p className="mb-2">
                  <strong>What happens:</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>All assigned shares will be emailed to contacts</li>
                  <li>The secret will be marked as revealed</li>
                  <li>You will receive a confirmation email</li>
                  <li>This action will be logged in your audit trail</li>
                  <li>Contacts can reconstruct the secret with the threshold number of shares</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Beacon Details:</h4>
          <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-2">
            <div>
              <span className="text-sm font-medium text-gray-500">Description: </span>
              <span className="text-sm text-gray-900">{secret.description}</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Shares: </span>
              <span className="text-sm text-gray-900">{secret.total_shares} total (threshold: {secret.threshold})</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Last Check-in: </span>
              <span className="text-sm text-gray-900">{new Date(secret.last_check_in).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="mb-6">
          <label htmlFor="confirm" className="block text-sm font-medium text-gray-900 mb-2">
            To confirm, type the beacon description exactly as shown above:
          </label>
          <input
            type="text"
            id="confirm"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type the description here..."
            disabled={releasing}
            className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
            autoComplete="off"
          />
          <p className="mt-2 text-xs text-gray-500">
            This ensures you're absolutely certain about triggering the emergency release.
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            disabled={releasing}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRelease}
            disabled={releasing || confirmText !== secret.description}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {releasing ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Releasing...
              </>
            ) : (
              <>
                🚨 Trigger Emergency Release
              </>
            )}
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500 text-center">
          By clicking "Trigger Emergency Release", you acknowledge that this action is irreversible and all assigned contacts will immediately receive their shares.
        </div>
      </div>
    </div>
  );
}
