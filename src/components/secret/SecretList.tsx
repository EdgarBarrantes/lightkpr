import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../config/supabase';
import { Secret } from '../../types';
import { EditSecretModal } from './EditSecretModal';
import { EmergencyReleaseModal } from './EmergencyReleaseModal';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { useOnboarding } from '../../hooks/useOnboarding';
import { ShareManagement } from './ShareManagement';

interface SecretDetailsModalProps {
  secret: Secret;
  onClose: () => void;
  onRefresh: () => void;
}

function SecretDetailsModal({ secret, onClose, onRefresh }: SecretDetailsModalProps) {
  const [showEmergencyRelease, setShowEmergencyRelease] = useState(false);
  const nextCheckIn = new Date(secret.last_check_in);
  nextCheckIn.setDate(nextCheckIn.getDate() + secret.check_in_interval);

  const handleEmergencyRelease = () => {
    onRefresh();
    // The modal will close itself
  };

  if (showEmergencyRelease) {
    return (
      <EmergencyReleaseModal
        secret={secret}
        onClose={() => setShowEmergencyRelease(false)}
        onRelease={handleEmergencyRelease}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-500 dark:bg-gray-900 bg-opacity-75 dark:bg-opacity-80 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Beacon Details</h3>
          <button
            onClick={onClose}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-500 dark:hover:text-gray-400"
            aria-label="Close modal"
          >
            <span className="sr-only">Close</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Description</h4>
            <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{secret.description}</p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Shares Configuration</h4>
            <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
              Total Shares: {secret.total_shares} (Threshold: {secret.threshold})
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Check-in Schedule</h4>
            <div className="mt-1 text-sm text-gray-900 dark:text-gray-100">
              <p>Interval: Every {secret.check_in_interval} days</p>
              <p>Last Check-in: {new Date(secret.last_check_in).toLocaleString()}</p>
              <p>Next Check-in: {nextCheckIn.toLocaleString()}</p>
              {secret.grace_period_days !== undefined && (
                <p>Grace Period: {secret.grace_period_days} days</p>
              )}
              {secret.is_revealed && (
                <p className="font-medium text-red-600 dark:text-red-400">Released{secret.release_reason ? ` (${secret.release_reason.replace(/_/g, ' ')})` : ''}</p>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Shares held by LightKPR</h4>
            <div className="mt-2">
              <ShareManagement secretId={secret.id} secretDescription={secret.description} totalShares={secret.total_shares} threshold={secret.threshold} />
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <button
            onClick={onClose}
            className="w-full inline-flex justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 dark:bg-navy-500 hover:bg-navy-700 dark:hover:bg-navy-600"
          >
            Close
          </button>

          <button
            onClick={() => setShowEmergencyRelease(true)}
            disabled={!!secret.is_revealed}
            className="w-full inline-flex justify-center items-center px-4 py-2 border border-red-300 dark:border-red-600 text-sm font-medium rounded-md text-red-700 dark:text-red-400 bg-white dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-900/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            🚨 Emergency Release
          </button>
        </div>
      </div>
    </div>
  );
}

export function SecretList() {
  const { shouldShowOnboarding, isLoading: onboardingLoading, completeOnboarding } = useOnboarding();
  const [secrets, setSecrets] = useState<Secret[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSecret, setSelectedSecret] = useState<Secret | null>(null);
  const [editingSecret, setEditingSecret] = useState<Secret | null>(null);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchSecrets();
  }, []);

  const fetchSecrets = async () => {
    try {
      const { data, error } = await supabase
        .from('secrets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSecrets(data || []);
    } catch (err) {
      setError('Failed to fetch secrets');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (secretId: string) => {
    try {
      setCheckingIn(secretId);
      const { error } = await supabase.rpc('check_in_secret', { p_secret_id: secretId });

      if (error) throw error;

      // Refresh the secrets list
      await fetchSecrets();
    } catch {
      setError('Failed to check in');
    } finally {
      setCheckingIn(null);
    }
  };

  const handleDelete = async (secretId: string, description: string) => {
    // Confirm deletion
    const confirmed = window.confirm(
      `Are you sure you want to delete "${description}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeleting(secretId);
      const { error } = await supabase
        .from('secrets')
        .delete()
        .eq('id', secretId);

      if (error) throw error;

      // Refresh the secrets list
      await fetchSecrets();
    } catch (err) {
      setError('Failed to delete secret');
      console.error('Delete error:', err);
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div 
          data-testid="loading-spinner"
          className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"
        ></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-4">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="text-navy-600 hover:text-navy-800"
        >
          Try again
        </button>
      </div>
    );
  }

  if (secrets.length === 0) {
    return (
      <>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
            No beacons found
          </h3>
          <Link
            to="/beacons/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 dark:bg-navy-500 hover:bg-navy-700 dark:hover:bg-navy-600"
          >
            Create your first beacon
          </Link>
        </div>

        {/* Show onboarding wizard for new users */}
        {!onboardingLoading && shouldShowOnboarding && (
          <OnboardingWizard
            onComplete={completeOnboarding}
            onSkip={completeOnboarding}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {secrets.map((secret) => (
            <li key={secret.id}>
              <div className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-600 dark:text-navy-400 truncate">
                      {secret.description}
                    </p>
                    <div className="mt-2 flex">
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mr-6">
                        <span>
                          Shares: {secret.total_shares} (Threshold: {secret.threshold})
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <span>
                          Last check-in: {new Date(secret.last_check_in).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {secret.is_revealed && (
                      <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-md bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200">Released</span>
                    )}
                    <button
                      onClick={() => handleCheckIn(secret.id)}
                      disabled={checkingIn === secret.id || !!secret.is_revealed}
                      className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-navy-700 dark:text-navy-300 bg-navy-100 dark:bg-navy-900 hover:bg-navy-200 dark:hover:bg-navy-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {checkingIn === secret.id ? 'Checking In...' : 'Check In'}
                    </button>
                    <button
                      onClick={() => setEditingSecret(secret)}
                      className="inline-flex items-center px-3 py-1 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setSelectedSecret(secret)}
                      className="inline-flex items-center px-3 py-1 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      Details
                    </button>
                    <button
                      onClick={() => handleDelete(secret.id, secret.description)}
                      disabled={deleting === secret.id}
                      className="inline-flex items-center px-3 py-1 border border-red-300 dark:border-red-600 text-sm font-medium rounded-md text-red-700 dark:text-red-400 bg-white dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deleting === secret.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {selectedSecret && (
          <SecretDetailsModal
            secret={selectedSecret}
            onClose={() => setSelectedSecret(null)}
            onRefresh={fetchSecrets}
          />
        )}

        {editingSecret && (
          <EditSecretModal
            secret={editingSecret}
            onClose={() => setEditingSecret(null)}
            onSave={fetchSecrets}
          />
        )}
      </div>

      {/* Show onboarding wizard for new users */}
      {!onboardingLoading && shouldShowOnboarding && secrets.length === 0 && (
        <OnboardingWizard
          onComplete={completeOnboarding}
          onSkip={completeOnboarding}
        />
      )}
    </>
  );
} 