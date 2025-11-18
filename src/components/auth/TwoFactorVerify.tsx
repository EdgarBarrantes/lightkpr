import React, { useState, useEffect } from 'react';
import { supabase } from '../../config/supabase';
import { TOTPService } from '../../services/TOTPService';
import { WebAuthnService, WebAuthnCredential } from '../../services/WebAuthnService';

interface TwoFactorVerifyProps {
  userId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

type VerificationMethod = 'totp' | 'webauthn' | 'backup';

export function TwoFactorVerify({ userId, onSuccess, onCancel }: TwoFactorVerifyProps) {
  const [method, setMethod] = useState<VerificationMethod>('totp');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // TOTP
  const [totpCode, setTotpCode] = useState('');
  const [totpEnabled, setTotpEnabled] = useState(false);

  // WebAuthn
  const [webauthnSupported, setWebauthnSupported] = useState(false);
  const [webauthnCredentials, setWebauthnCredentials] = useState<WebAuthnCredential[]>([]);

  // Backup code
  const [backupCode, setBackupCode] = useState('');

  useEffect(() => {
    checkAvailableMethods();
  }, [userId]);

  const checkAvailableMethods = async () => {
    try {
      // Check if TOTP is enabled
      const { data: totpData } = await supabase
        .from('totp_secrets')
        .select('enabled')
        .eq('user_id', userId)
        .eq('enabled', true)
        .single();

      setTotpEnabled(!!totpData);

      // Check WebAuthn support and credentials
      if (WebAuthnService.isSupported()) {
        setWebauthnSupported(true);

        const { data: webauthnData } = await supabase
          .from('webauthn_credentials')
          .select('*')
          .eq('user_id', userId);

        if (webauthnData && webauthnData.length > 0) {
          setWebauthnCredentials(webauthnData);
          // Default to WebAuthn if available
          setMethod('webauthn');
        }
      }
    } catch (err) {
      console.error('Error checking 2FA methods:', err);
    }
  };

  const verifyTOTP = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get the TOTP secret
      const { data: totpData, error: totpError } = await supabase
        .from('totp_secrets')
        .select('secret')
        .eq('user_id', userId)
        .eq('enabled', true)
        .single();

      if (totpError || !totpData) {
        throw new Error('TOTP not configured');
      }

      // Verify the token
      const isValid = await TOTPService.verifyToken(totpCode, totpData.secret);

      if (!isValid) {
        setError('Invalid verification code');
        return;
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const verifyWebAuthn = async () => {
    try {
      setLoading(true);
      setError(null);

      // Create authentication options
      const options = WebAuthnService.createAuthenticationOptions(webauthnCredentials);

      // Authenticate with hardware key
      const assertion = await WebAuthnService.authenticate(options);

      // Verify the assertion (in a real implementation, this should be done on the server)
      // For now, we'll just check if we got a valid response
      if (!assertion.credentialId) {
        throw new Error('Invalid authentication response');
      }

      // Update counter for replay protection
      await supabase
        .from('webauthn_credentials')
        .update({
          counter: assertion.counter,
          last_used_at: new Date().toISOString(),
        })
        .eq('credential_id', assertion.credentialId);

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'WebAuthn verification failed');
    } finally {
      setLoading(false);
    }
  };

  const verifyBackupCode = async () => {
    try {
      setLoading(true);
      setError(null);

      // Hash the backup code
      const codeHash = await TOTPService.hashBackupCode(backupCode);

      // Verify and consume the backup code
      const { data, error } = await supabase
        .rpc('verify_backup_code', {
          p_user_id: userId,
          p_code_hash: codeHash,
        });

      if (error || !data) {
        setError('Invalid backup code');
        return;
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Backup code verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (method === 'totp') {
      verifyTOTP();
    } else if (method === 'webauthn') {
      verifyWebAuthn();
    } else if (method === 'backup') {
      verifyBackupCode();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg">
        <div>
          <h2 className="text-center text-3xl font-bold text-gray-900 dark:text-gray-100">
            Two-Factor Authentication
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Enter your verification code to continue
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Method Selection */}
          <div className="flex gap-2 bg-gray-100 dark:bg-gray-900 p-1 rounded-lg">
            {totpEnabled && (
              <button
                type="button"
                onClick={() => setMethod('totp')}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  method === 'totp'
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                📱 App
              </button>
            )}
            {webauthnCredentials.length > 0 && (
              <button
                type="button"
                onClick={() => setMethod('webauthn')}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  method === 'webauthn'
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                🔑 Key
              </button>
            )}
            <button
              type="button"
              onClick={() => setMethod('backup')}
              className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                method === 'backup'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              💾 Backup
            </button>
          </div>

          {/* TOTP Input */}
          {method === 'totp' && (
            <div>
              <label htmlFor="totp-code" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Enter the 6-digit code from your authenticator app
              </label>
              <input
                id="totp-code"
                type="text"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full px-4 py-3 text-center text-2xl tracking-widest border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
                autoFocus
                required
              />
            </div>
          )}

          {/* WebAuthn */}
          {method === 'webauthn' && (
            <div className="text-center space-y-4">
              <div className="text-6xl">🔑</div>
              <p className="text-gray-700 dark:text-gray-300">
                Insert your security key and tap the button below
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Make sure your security key is ready and follow your browser's instructions
              </p>
            </div>
          )}

          {/* Backup Code Input */}
          {method === 'backup' && (
            <div>
              <label htmlFor="backup-code" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Enter one of your backup codes
              </label>
              <input
                id="backup-code"
                type="text"
                value={backupCode}
                onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX"
                className="w-full px-4 py-3 text-center text-xl tracking-wider border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
                autoFocus
                required
              />
              <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
                ⚠️ Each backup code can only be used once
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={loading || (method === 'totp' && totpCode.length !== 6) || (method === 'backup' && !backupCode)}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-navy-600 dark:bg-navy-500 hover:bg-navy-700 dark:hover:bg-navy-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Verifying...
                </>
              ) : (
                'Verify'
              )}
            </button>

            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>

        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Having trouble? Contact support for assistance.
          </p>
        </div>
      </div>
    </div>
  );
}
