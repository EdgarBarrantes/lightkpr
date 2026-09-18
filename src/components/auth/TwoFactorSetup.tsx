import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../hooks/useAuth';
import { TOTPService } from '../../services/TOTPService';
import { WebAuthnService } from '../../services/WebAuthnService';

type SetupMethod = 'totp' | 'webauthn' | null;

export function TwoFactorSetup() {
  const { user } = useAuth();
  const [method, setMethod] = useState<SetupMethod>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // TOTP state
  const [totpSecret, setTotpSecret] = useState<string>('');
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [totpToken, setTotpToken] = useState('');
  const [totpEnabled, setTotpEnabled] = useState(false);

  // WebAuthn state
  const [webauthnSupported, setWebauthnSupported] = useState(false);
  const [webauthnCredentials, setWebauthnCredentials] = useState<any[]>([]);
  const [credentialName, setCredentialName] = useState('');

  // Backup codes state
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [showBackupCodes, setShowBackupCodes] = useState(false);

  useEffect(() => {
    checkWebAuthnSupport();
    loadTwoFactorStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const checkWebAuthnSupport = () => {
    setWebauthnSupported(WebAuthnService.isSupported());
  };

  const loadTwoFactorStatus = async () => {
    try {
      // Check TOTP status
      const { data: totpData } = await supabase
        .from('totp_secrets')
        .select('enabled')
        .eq('user_id', user?.id)
        .single();

      if (totpData) {
        setTotpEnabled(totpData.enabled);
      }

      // Load WebAuthn credentials
      const { data: webauthnData } = await supabase
        .from('webauthn_credentials')
        .select('*')
        .eq('user_id', user?.id);

      if (webauthnData) {
        setWebauthnCredentials(webauthnData);
      }
    } catch (err) {
      console.error('Error loading 2FA status:', err);
    }
  };

  const startTOTPSetup = async () => {
    try {
      setError(null);
      setMethod('totp');

      // Generate new secret
      const secret = TOTPService.generateSecret();
      setTotpSecret(secret);

      // Generate provisioning URI
      const email = user?.email || 'user';
      const uri = TOTPService.generateProvisioningUri(secret, email);

      // Generate QR code
      const qrUrl = await QRCode.toDataURL(uri);
      setQrCodeUrl(qrUrl);

      // Store secret (not yet enabled)
      await supabase.from('totp_secrets').upsert({
        user_id: user?.id,
        secret: secret,
        enabled: false,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to start TOTP setup');
    }
  };

  const verifyAndEnableTOTP = async () => {
    try {
      setLoading(true);
      setError(null);

      // Verify the token
      const isValid = await TOTPService.verifyToken(totpToken, totpSecret);

      if (!isValid) {
        setError('Invalid verification code. Please try again.');
        return;
      }

      // Enable TOTP
      await supabase
        .from('totp_secrets')
        .update({
          enabled: true,
          verified_at: new Date().toISOString(),
        })
        .eq('user_id', user?.id);

      // Generate backup codes
      const codes = TOTPService.generateBackupCodes(10);
      setBackupCodes(codes);

      // Hash and store backup codes
      const codeHashes = await Promise.all(
        codes.map(code => TOTPService.hashBackupCode(code))
      );

      await supabase.rpc('generate_backup_codes', {
        p_user_id: user?.id,
        p_code_hashes: codeHashes,
      });

      setTotpEnabled(true);
      setShowBackupCodes(true);
      setSuccess('Two-factor authentication enabled successfully!');
      setMethod(null);
    } catch (err: any) {
      setError(err.message || 'Failed to enable TOTP');
    } finally {
      setLoading(false);
    }
  };

  const disableTOTP = async () => {
    if (!confirm('Are you sure you want to disable authenticator app 2FA?')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await supabase
        .from('totp_secrets')
        .delete()
        .eq('user_id', user?.id);

      setTotpEnabled(false);
      setSuccess('Authenticator app 2FA disabled');
    } catch (err: any) {
      setError(err.message || 'Failed to disable TOTP');
    } finally {
      setLoading(false);
    }
  };

  const startWebAuthnSetup = async () => {
    try {
      setError(null);
      setMethod('webauthn');

      if (!webauthnSupported) {
        setError('WebAuthn is not supported in your browser');
        return;
      }
    } catch (err: any) {
      setError(err.message || 'Failed to start WebAuthn setup');
    }
  };

  const registerWebAuthnKey = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!credentialName.trim()) {
        setError('Please enter a name for your security key');
        return;
      }

      // Create registration options
      const options = WebAuthnService.createRegistrationOptions(
        user!.id,
        user!.email!,
        user!.email!,
        webauthnCredentials.map(c => c.credential_id)
      );

      // Register credential with hardware key
      const credential = await WebAuthnService.registerCredential(options);

      // Store credential in database
      await supabase.from('webauthn_credentials').insert({
        user_id: user?.id,
        credential_id: credential.credentialId,
        public_key: credential.publicKey,
        counter: credential.counter,
        name: credentialName,
      });

      setSuccess(`Security key "${credentialName}" registered successfully!`);
      setCredentialName('');
      setMethod(null);
      await loadTwoFactorStatus();
    } catch (err: any) {
      setError(err.message || 'Failed to register security key');
    } finally {
      setLoading(false);
    }
  };

  const removeWebAuthnKey = async (credentialId: string, name: string) => {
    if (!confirm(`Remove security key "${name}"?`)) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await supabase
        .from('webauthn_credentials')
        .delete()
        .eq('id', credentialId);

      setSuccess(`Security key "${name}" removed`);
      await loadTwoFactorStatus();
    } catch (err: any) {
      setError(err.message || 'Failed to remove security key');
    } finally {
      setLoading(false);
    }
  };

  const downloadBackupCodes = () => {
    const text = backupCodes.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lightkpr-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Two-Factor Authentication
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Add an extra layer of security to your account
        </p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <p className="text-green-800 dark:text-green-200">{success}</p>
        </div>
      )}

      {/* Backup Codes Display */}
      {showBackupCodes && backupCodes.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-200 mb-4">
            Save Your Backup Codes
          </h3>
          <p className="text-yellow-800 dark:text-yellow-300 mb-4">
            Store these codes in a safe place. You can use them to access your account if you lose your 2FA device.
          </p>
          <div className="bg-white dark:bg-gray-800 rounded p-4 font-mono text-sm grid grid-cols-2 gap-2">
            {backupCodes.map((code, idx) => (
              <div key={idx} className="text-gray-900 dark:text-gray-100">{code}</div>
            ))}
          </div>
          <div className="mt-4 flex gap-4">
            <button
              onClick={downloadBackupCodes}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700"
            >
              Download Codes
            </button>
            <button
              onClick={() => setShowBackupCodes(false)}
              className="px-4 py-2 bg-gray-600 dark:bg-gray-700 text-white rounded-md hover:bg-gray-700 dark:hover:bg-gray-600"
            >
              I've Saved Them
            </button>
          </div>
        </div>
      )}

      {/* TOTP Setup */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <span>📱</span> Authenticator App
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Use an app like Google Authenticator, Authy, or 1Password
            </p>
            {totpEnabled && (
              <div className="mt-2 inline-flex items-center px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full text-sm">
                ✓ Enabled
              </div>
            )}
          </div>
          {!totpEnabled ? (
            <button
              onClick={startTOTPSetup}
              disabled={loading || method !== null}
              className="px-4 py-2 bg-navy-600 dark:bg-navy-500 text-white rounded-md hover:bg-navy-700 dark:hover:bg-navy-600 disabled:opacity-50"
            >
              Set Up
            </button>
          ) : (
            <button
              onClick={disableTOTP}
              disabled={loading}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
            >
              Disable
            </button>
          )}
        </div>

        {method === 'totp' && qrCodeUrl && (
          <div className="mt-6 border-t dark:border-gray-700 pt-6">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Step 1: Scan this QR code with your authenticator app
                </p>
                <img src={qrCodeUrl} alt="QR Code" className="mx-auto bg-white p-4 rounded" />
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Or enter this key manually:
                </p>
                <code className="block bg-gray-100 dark:bg-gray-900 p-2 rounded text-sm break-all text-gray-900 dark:text-gray-100">
                  {totpSecret}
                </code>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Step 2: Enter the 6-digit code from your app
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={totpToken}
                  onChange={(e) => setTotpToken(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={verifyAndEnableTOTP}
                  disabled={loading || totpToken.length !== 6}
                  className="flex-1 px-4 py-2 bg-navy-600 dark:bg-navy-500 text-white rounded-md hover:bg-navy-700 dark:hover:bg-navy-600 disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify and Enable'}
                </button>
                <button
                  onClick={() => setMethod(null)}
                  disabled={loading}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* WebAuthn Setup */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <span>🔑</span> Security Keys
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Use a physical security key like YubiKey or Titan
            </p>
            {!webauthnSupported && (
              <p className="mt-2 text-red-600 dark:text-red-400 text-sm">
                Not supported in your browser
              </p>
            )}
          </div>
          <button
            onClick={startWebAuthnSetup}
            disabled={loading || !webauthnSupported || method !== null}
            className="px-4 py-2 bg-navy-600 dark:bg-navy-500 text-white rounded-md hover:bg-navy-700 dark:hover:bg-navy-600 disabled:opacity-50"
          >
            Add Key
          </button>
        </div>

        {method === 'webauthn' && (
          <div className="mt-6 border-t dark:border-gray-700 pt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Name your security key
              </label>
              <input
                type="text"
                value={credentialName}
                onChange={(e) => setCredentialName(e.target.value)}
                placeholder="e.g., YubiKey 5"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md"
              />
            </div>

            <div className="flex gap-4">
              <button
                onClick={registerWebAuthnKey}
                disabled={loading || !credentialName.trim()}
                className="flex-1 px-4 py-2 bg-navy-600 dark:bg-navy-500 text-white rounded-md hover:bg-navy-700 dark:hover:bg-navy-600 disabled:opacity-50"
              >
                {loading ? 'Registering...' : 'Register Key'}
              </button>
              <button
                onClick={() => setMethod(null)}
                disabled={loading}
                className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500"
              >
                Cancel
              </button>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400">
              When prompted, insert your security key and follow your browser's instructions.
            </p>
          </div>
        )}

        {webauthnCredentials.length > 0 && (
          <div className="mt-6 border-t dark:border-gray-700 pt-6">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
              Registered Keys
            </h3>
            <div className="space-y-2">
              {webauthnCredentials.map((cred) => (
                <div
                  key={cred.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-md"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {cred.name || 'Security Key'}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Added {new Date(cred.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => removeWebAuthnKey(cred.id, cred.name)}
                    disabled={loading}
                    className="px-3 py-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
