import React, { useState, useEffect } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { SecretSplittingService } from '../../services/SecretSplittingService';
import { EncryptionService } from '../../services/EncryptionService';
import { useLocation } from 'react-router-dom';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';
import type { EncryptionAlgorithm } from '../../types';

interface SharePair {
  keyShare: string;
  secretShare: string;
  algorithm?: EncryptionAlgorithm;
  mlkemCiphertext?: string;
}

interface FormattedSecret {
  secret: string;
  fileURLs: string[];
}

const secretSplittingService = new SecretSplittingService();
const encryptionService = new EncryptionService();

export function RecoverSecret() {
  const [shares, setShares] = useState<string[]>([]);
  const [recoveredSecret, setRecoveredSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const location = useLocation();

  // Stop scanning when component unmounts or route changes
  useEffect(() => {
    return () => {
      if (isScanning) {
        setIsScanning(false);
        setIsCameraReady(false);
      }
    };
  }, []);

  // Stop scanning when route changes
  useEffect(() => {
    if (isScanning) {
      setIsScanning(false);
      setIsCameraReady(false);
    }
  }, [location]);

  const handleShareInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const shareText = e.target.value.trim();
    if (!shareText) return;

    try {
      // Validate that it's a proper JSON share
      const shareData: SharePair = JSON.parse(shareText);
      if (!shareData.secretShare || !shareData.keyShare) {
        throw new Error('Invalid share format');
      }

      // Store the combined share as JSON string
      const combinedShare = JSON.stringify(shareData);
      if (!shares.includes(combinedShare)) {
        setShares([...shares, combinedShare]);
        e.target.value = ''; // Clear input after adding
        setError(null);
      } else {
        setError('This share has already been added.');
      }
    } catch (error) {
      setError('Invalid share format. Please enter a valid share.');
    }
  };

  const handleScan = (detectedCodes: { rawValue: string }[]) => {
    if (!isCameraReady) {
      setIsCameraReady(true);
    }
    
    if (detectedCodes.length === 0) return;
    
    const result = detectedCodes[0].rawValue;
    try {
      const shareData: SharePair = JSON.parse(result);
      if (!shareData.secretShare || !shareData.keyShare) {
        throw new Error('Invalid QR code format');
      }

      // Store the combined share as JSON string
      const combinedShare = JSON.stringify(shareData);
      if (!shares.includes(combinedShare)) {
        setShares([...shares, combinedShare]);
        setIsScanning(false); // Stop scanning after successful read
        setIsCameraReady(false); // Reset camera ready state
        setScanError(null);
        setError(null);
      } else {
        setScanError('This share has already been added.');
      }
    } catch (error) {
      setScanError('Invalid QR code format. Please try again.');
    }
  };

  const handleScanError = (error: unknown) => {
    console.error('QR Scanner error details:', error);
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
    }
    setIsCameraReady(true); // Even on error, we want to show the error message in the fixed space
    setScanError('Failed to access camera. Please check your permissions and try again.');
  };

  const toggleScanning = () => {
    if (isScanning) {
      setIsCameraReady(false);
    }
    setIsScanning(!isScanning);
    setScanError(null);
  };

  const removeShare = (index: number) => {
    setShares(shares.filter((_, i) => i !== index));
  };

  const handleRecover = async () => {
    setError(null);
    setLoading(true);

    try {
      // Extract algorithm and mlkemCiphertext from the first share
      let algorithm: EncryptionAlgorithm = 'AES-GCM';
      let mlkemCiphertext: string | undefined;

      if (shares.length > 0) {
        try {
          const firstShare = JSON.parse(shares[0]);
          algorithm = firstShare.algorithm || 'AES-GCM';
          mlkemCiphertext = firstShare.mlkemCiphertext;
        } catch (e) {
          // If parsing fails, use defaults
          console.warn('Could not parse share metadata, using default algorithm');
        }
      }

      // Combine the shares
      const { secret: encryptedSecret, key } = await secretSplittingService.combineShares(shares);

      // Decrypt the secret using the restored key and algorithm
      const decryptedSecret = await encryptionService.decrypt(
        encryptedSecret,
        key,
        algorithm,
        mlkemCiphertext
      );
      
      try {
        // Attempt to parse the decrypted secret as JSON
        const parsedSecret = JSON.parse(decryptedSecret);
        
        // Ensure the secret has the expected structure
        if (typeof parsedSecret === 'object' && parsedSecret !== null) {
          // Check if it already has the expected structure
          if ('secret' in parsedSecret && 'fileURLs' in parsedSecret) {
            setRecoveredSecret(JSON.stringify(parsedSecret));
          } else {
            // If it's an object but doesn't have our structure, wrap it
            setRecoveredSecret(JSON.stringify({
              secret: JSON.stringify(parsedSecret),
              fileURLs: []
            }));
          }
        } else {
          // If it's not an object, wrap the raw value
          setRecoveredSecret(JSON.stringify({
            secret: decryptedSecret,
            fileURLs: []
          }));
        }
      } catch (parseError) {
        // If parsing fails, wrap the raw secret in our expected structure
        console.error('Parse error, wrapping raw secret:', parseError);
        setRecoveredSecret(JSON.stringify({
          secret: decryptedSecret,
          fileURLs: []
        }));
      }
    } catch (err) {
      console.error('Recovery error:', err);
      setError(err instanceof Error ? err.message : 'Failed to restore secret');
    } finally {
      setLoading(false);
    }
  };

  const formatSecretContent = (content: string): FormattedSecret => {
    try {
      const parsed = JSON.parse(content);
      
      // Handle both possible structures: direct string or object with secret field
      if (typeof parsed === 'string') {
        return {
          secret: parsed.replace(/\\n/g, ' ').replace(/\\t/g, ' ').replace(/\\r/g, ' '),
          fileURLs: []
        };
      }
      
      return {
        secret: typeof parsed.secret === 'string' 
          ? parsed.secret.replace(/\\n/g, ' ').replace(/\\t/g, ' ').replace(/\\r/g, ' ')
          : parsed.secret,
        fileURLs: Array.isArray(parsed.fileURLs) ? parsed.fileURLs : []
      };
    } catch (error) {
      console.error('Format error:', error);
      return { secret: content, fileURLs: [] };
    }
  };

  const handleCopyRaw = async () => {
    try {
      const parsed = JSON.parse(recoveredSecret || '');
      await navigator.clipboard.writeText(parsed.secret || '');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const handleCopyURL = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch (error) {
      console.error('Failed to copy URL to clipboard:', error);
    }
  };

  return (
    <>
      <SEO
        title="Recover Secret - Restore Your Beacon"
        description="Recover your secret by combining the required number of shares. Securely restore your sensitive information using our advanced secret sharing system."
        keywords={[
          ...keywordCategories.security,
          ...keywordCategories.sharing,
          'recover secret',
          'restore beacon',
          'combine shares',
          'secret recovery',
          'secure restoration',
          'trusted recovery'
        ]}
        type="website"
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Restore Beacon
            </h2>
            <button
              onClick={toggleScanning}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {isScanning ? "Stop Scanning" : "Scan QR Code"}
            </button>
          </div>

          {isScanning ? (
            <div className={`relative ${!isCameraReady ? 'min-h-[400px] bg-gray-100 animate-pulse rounded-lg' : ''}`}>
              <Scanner
                onScan={handleScan}
                onError={handleScanError}
                components={{ audio: false, torch: true, }}
                constraints={{
                  facingMode: "environment",
                  aspectRatio: 1
                }}
                styles={{
                  container: {
                    width: "100%",
                    maxWidth: "400px",
                    margin: "0 auto",
                  },
                  video: { width: "100%", height: "400px", objectFit: "cover" },
                }}
                scanDelay={500}
                paused={!isScanning}
              />
              {scanError && (
                <div className="mt-2 text-red-500 text-sm text-center">
                  {scanError}
                </div>
              )}
            </div>
          ) : (
            <div>
              <label
                htmlFor="shareInput"
                className="block text-sm font-medium text-gray-700"
              >
                Enter Share JSON
              </label>
              <textarea
                id="shareInput"
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                rows={3}
                onChange={handleShareInput}
                placeholder='Paste a share JSON here (e.g., {"keyShare": "...", "secretShare": "..."})'
              />
            </div>
          )}

          {/* Display added shares */}
          {shares.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-gray-700">
                Added Shares ({shares.length}):
              </h3>
              <div className="grid gap-2">
                {shares.map((share, index) => {
                  const shareData: SharePair = JSON.parse(share);
                  return (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-md"
                    >
                      <div className="space-y-1">
                        <span className="text-sm font-medium">
                          Share #{index + 1}
                        </span>
                        <div className="text-xs text-gray-500">
                          Key and Secret share pair added
                        </div>
                      </div>
                      <button
                        onClick={() => removeShare(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {error && <div className="text-red-500 text-sm">{error}</div>}

        {/* Recover button */}
        <div>
          <button
            onClick={handleRecover}
            disabled={shares.length < 2 || loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? "Recovering..." : "Restore Beacon"}
          </button>
        </div>

        {/* Recovered secret */}
        {recoveredSecret && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md space-y-4">
            <div className="flex justify-between items-start">
              <h3 className="text-sm font-medium text-green-800">
                Recovered Secret:
              </h3>
              <button
                onClick={handleCopyRaw}
                className="text-sm text-green-700 hover:text-green-900"
              >
                Copy Secret Only
              </button>
            </div>
            <div className="bg-white rounded-md p-4 overflow-x-auto">
              <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                {JSON.stringify(formatSecretContent(recoveredSecret), null, 2)}
              </pre>
            </div>
            {(() => {
              const formatted = formatSecretContent(recoveredSecret);
              return formatted.fileURLs.length > 0 && (
                <div className="bg-white rounded-md p-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Associated Files:</h4>
                  <div className="space-y-2">
                    {formatted.fileURLs.map((url: string, index: number) => (
                      <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                        <span className="text-sm text-gray-600 break-all mr-4">{url}</span>
                        <button
                          onClick={() => handleCopyURL(url)}
                          className="shrink-0 text-sm text-indigo-600 hover:text-indigo-800"
                        >
                          Copy URL
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </>
  );
} 