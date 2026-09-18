import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Factor } from '@supabase/supabase-js';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../hooks/useAuth';

interface Enrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

/**
 * Manage authenticator-app (TOTP) factors through Supabase Auth MFA. Factors are stored
 * and verified by the auth server; the browser only relays codes.
 */
export function TwoFactorSetup() {
  const { refreshMfaStatus } = useAuth();
  const [factors, setFactors] = useState<Factor[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadFactors = useCallback(async () => {
    const { data, error: listError } = await supabase.auth.mfa.listFactors();
    if (listError) {
      setError(listError.message);
      return;
    }
    const all = data?.all ?? [];
    setFactors(all.filter((f) => f.factor_type === 'totp' && f.status === 'verified'));
    // Clean up abandoned enrollments so they do not pile up.
    await Promise.all(
      all.filter((f) => f.factor_type === 'totp' && f.status === 'unverified').map((f) => supabase.auth.mfa.unenroll({ factorId: f.id }))
    );
  }, []);

  useEffect(() => {
    void loadFactors();
  }, [loadFactors]);

  const startEnrollment = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}`,
      });
      if (enrollError || !data) {
        throw enrollError ?? new Error('Enrollment failed');
      }
      setEnrollment({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start enrollment');
    } finally {
      setLoading(false);
    }
  };

  const confirmEnrollment = async (e: FormEvent) => {
    e.preventDefault();
    if (!enrollment) return;
    setLoading(true);
    setError(null);
    try {
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrollment.factorId, code });
      if (verifyError) {
        throw verifyError;
      }
      setEnrollment(null);
      setCode('');
      setSuccess('Two-factor authentication is now enabled for your account.');
      await loadFactors();
      await refreshMfaStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setLoading(false);
    }
  };

  const cancelEnrollment = async () => {
    if (enrollment) {
      await supabase.auth.mfa.unenroll({ factorId: enrollment.factorId });
    }
    setEnrollment(null);
    setCode('');
  };

  const removeFactor = async (factorId: string) => {
    if (!window.confirm('Disable two-factor authentication? Your account will be protected by your password only.')) return;
    setLoading(true);
    setError(null);
    try {
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId });
      if (unenrollError) {
        throw unenrollError;
      }
      setSuccess('Two-factor authentication disabled.');
      await loadFactors();
      await refreshMfaStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable two-factor authentication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Two-Factor Authentication</h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Protect your account with a time-based code from an authenticator app (Google Authenticator, 1Password, Authy, ...).
          Codes are verified by the authentication server on every sign-in.
        </p>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 dark:bg-red-900/20 p-4">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-md bg-green-50 dark:bg-green-900/20 p-4">
            <p className="text-sm text-green-700 dark:text-green-300">{success}</p>
          </div>
        )}

        <div className="mt-5 space-y-4">
          {factors.length > 0 ? (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {factors.map((factor) => (
                <li key={factor.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{factor.friendly_name || 'Authenticator app'}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Enabled {new Date(factor.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFactor(factor.id)}
                    disabled={loading}
                    className="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800 disabled:opacity-50"
                  >
                    Disable
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-yellow-700 dark:text-yellow-300">Two-factor authentication is not enabled.</p>
          )}

          {enrollment ? (
            <form onSubmit={confirmEnrollment} className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-4">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                Scan this QR code with your authenticator app, then enter the 6-digit code it shows.
              </p>
              <img src={enrollment.qrCode} alt="Authenticator QR code" className="w-48 h-48 bg-white p-2 rounded" />
              <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                Manual entry key: <span className="font-mono">{enrollment.secret}</span>
              </p>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-48 px-4 py-2 text-center text-xl tracking-widest border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md"
                required
              />
              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={loading || code.length !== 6}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={cancelEnrollment}
                  disabled={loading}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={startEnrollment}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 disabled:opacity-50"
            >
              {factors.length > 0 ? 'Add another authenticator' : 'Enable two-factor authentication'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
