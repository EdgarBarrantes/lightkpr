import React, { useState, useEffect } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { SecretSplittingService } from '../../services/SecretSplittingService';
import { EncryptionService } from '../../services/EncryptionService';
import { ArweaveService } from '../../services/ArweaveService';
import { useLocation } from 'react-router-dom';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';
import type { EncryptionAlgorithm } from '../../types/index';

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
const arweaveService = new ArweaveService();

export function RecoverSecret() {
  const [shares, setShares] = useState<string[]>([]);
  const [recoveredSecret, setRecoveredSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const location = useLocation();

  // Stop scanning when component unmounts or route changes
  useEffect(() => {
    return () => {
      if (isScanning) {
        setIsScanning(false);
        setIsCameraReady(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount cleanup only
  }, []);

  // Stop scanning when route changes
  useEffect(() => {
    if (isScanning) {
      setIsScanning(false);
      setIsCameraReady(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stop scanning on navigation only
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
    } catch {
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
    } catch {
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
        } catch {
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

  /**
   * Checks if a URL is an Arweave URL
   */
  const isArweaveUrl = (url: string): boolean => {
    return url.startsWith('arweave://') || url.startsWith('https://arweave.net/');
  };

  /**
   * Extracts transaction ID from Arweave URL
   */
  const extractArweaveTransactionId = (url: string): string => {
    if (url.startsWith('arweave://')) {
      return url.replace('arweave://', '');
    }
    if (url.startsWith('https://arweave.net/')) {
      return url.replace('https://arweave.net/', '');
    }
    return url;
  };

  /**
   * Downloads a file from Arweave
   */
  const handleDownloadArweaveFile = async (url: string) => {
    try {
      setDownloadingFile(url);
      const transactionId = extractArweaveTransactionId(url);

      // Download file from Arweave
      const blob = await arweaveService.downloadFile(transactionId);

      // Create download link
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `arweave-file-${transactionId.substring(0, 8)}.dat`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download Arweave file:', error);
      setError(
        error instanceof Error
          ? `Failed to download file: ${error.message}`
          : 'Failed to download file from Arweave'
      );
    } finally {
      setDownloadingFile(null);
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
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Restore Beacon
            </h2>
            <button
              onClick={toggleScanning}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
            >
              {isScanning ? "Stop Scanning" : "Scan QR Code"}
            </button>
          </div>

          {isScanning ? (
            <div className={`relative ${!isCameraReady ? 'min-h-[400px] bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg' : ''}`}>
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
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Enter Share JSON
              </label>
              <textarea
                id="shareInput"
                className="mt-1 block w-full border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                rows={3}
                onChange={handleShareInput}
                placeholder='Paste a share JSON here (e.g., {"keyShare": "...", "secretShare": "..."})'
              />
            </div>
          )}

          {/* Display added shares */}
          {shares.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Added Shares ({shares.length}):
              </h3>
              <div className="grid gap-2">
                {shares.map((_share, index) => {
                  return (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-md"
                    >
                      <div className="space-y-1">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          Share #{index + 1}
                        </span>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Key and Secret share pair added
                        </div>
                      </div>
                      <button
                        onClick={() => removeShare(index)}
                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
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
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? "Recovering..." : "Restore Beacon"}
          </button>
        </div>

        {/* Recovered secret */}
        {recoveredSecret && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-md space-y-4">
            <div className="flex justify-between items-start">
              <h3 className="text-sm font-medium text-green-800 dark:text-green-200">
                Recovered Secret:
              </h3>
              <button
                onClick={handleCopyRaw}
                className="text-sm text-green-700 dark:text-green-300 hover:text-green-900 dark:hover:text-green-100"
              >
                Copy Secret Only
              </button>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-md p-4 overflow-x-auto">
              <pre className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-wrap">
                {JSON.stringify(formatSecretContent(recoveredSecret), null, 2)}
              </pre>
            </div>
            {(() => {
              const formatted = formatSecretContent(recoveredSecret);
              return formatted.fileURLs.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-md p-4">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Associated Files:</h4>
                  <div className="space-y-2">
                    {formatted.fileURLs.map((url: string, index: number) => {
                      const isArweave = isArweaveUrl(url);
                      const isDownloading = downloadingFile === url;

                      return (
                        <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                          <div className="flex-1 mr-4">
                            <span className="text-sm text-gray-600 dark:text-gray-300 break-all">{url}</span>
                            {isArweave && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-navy-100 dark:bg-navy-900 text-navy-800 dark:text-navy-200">
                                Arweave
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 space-x-2">
                            <button
                              onClick={() => handleCopyURL(url)}
                              className="text-sm text-navy-600 dark:text-navy-400 hover:text-navy-800 dark:hover:text-navy-300"
                            >
                              Copy URL
                            </button>
                            {isArweave && (
                              <button
                                onClick={() => handleDownloadArweaveFile(url)}
                                disabled={isDownloading}
                                className="text-sm text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 disabled:text-gray-400 dark:disabled:text-gray-600 disabled:cursor-not-allowed"
                              >
                                {isDownloading ? 'Downloading...' : 'Download'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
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