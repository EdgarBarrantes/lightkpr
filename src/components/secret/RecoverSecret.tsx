import React, { useEffect, useState } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { useLocation } from 'react-router-dom';
import { SecretSplittingService } from '../../services/SecretSplittingService';
import { EncryptionService } from '../../services/EncryptionService';
import { ArweaveService } from '../../services/ArweaveService';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';
import type { SecretFileRef, SecretPayload } from '../../types/index';

const secretSplittingService = new SecretSplittingService();
const encryptionService = new EncryptionService();
const arweaveService = new ArweaveService();

function normalizePayload(decrypted: string): SecretPayload {
  try {
    const parsed = JSON.parse(decrypted);
    if (parsed && typeof parsed === 'object' && 'secret' in parsed) {
      return {
        v: typeof parsed.v === 'number' ? parsed.v : 1,
        secret: typeof parsed.secret === 'string' ? parsed.secret : JSON.stringify(parsed.secret),
        fileURLs: Array.isArray(parsed.fileURLs) ? parsed.fileURLs.filter((u: unknown) => typeof u === 'string') : [],
        fileKey: typeof parsed.fileKey === 'string' ? parsed.fileKey : undefined,
        files: Array.isArray(parsed.files) ? parsed.files : undefined,
      };
    }
    return { secret: typeof parsed === 'string' ? parsed : decrypted, fileURLs: [] };
  } catch {
    return { secret: decrypted, fileURLs: [] };
  }
}

function saveBlob(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

export function RecoverSecret() {
  const [shares, setShares] = useState<string[]>([]);
  const [payload, setPayload] = useState<SecretPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsScanning(false);
    setIsCameraReady(false);
  }, [location]);

  const addShare = (text: string): boolean => {
    const canonical = secretSplittingService.canonicalShare(text);
    if (shares.includes(canonical)) {
      return false;
    }
    setShares((prev) => [...prev, canonical]);
    setError(null);
    return true;
  };

  const handleShareInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value.trim();
    if (!text) return;
    try {
      if (addShare(text)) {
        e.target.value = '';
      } else {
        setError('This share has already been added.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid share format. Please enter a valid share.');
    }
  };

  const handleScan = (detectedCodes: { rawValue: string }[]) => {
    if (!isCameraReady) setIsCameraReady(true);
    if (detectedCodes.length === 0) return;
    try {
      if (addShare(detectedCodes[0].rawValue)) {
        setIsScanning(false);
        setIsCameraReady(false);
        setScanError(null);
      } else {
        setScanError('This share has already been added.');
      }
    } catch {
      setScanError('Invalid QR code. Please try again.');
    }
  };

  const handleScanError = (err: unknown) => {
    console.error('QR scanner error:', err);
    setIsCameraReady(true);
    setScanError('Failed to access camera. Please check your permissions and try again.');
  };

  const handleRecover = async () => {
    setError(null);
    setLoading(true);
    setPayload(null);
    try {
      const combined = await secretSplittingService.combineShares(shares);
      const decrypted = await encryptionService.decrypt(combined.secret, combined.key, combined.algorithm, combined.mlkemCiphertext);
      setPayload(normalizePayload(decrypted));
    } catch (err) {
      console.error('Recovery error:', err);
      setError(err instanceof Error ? err.message : 'Failed to restore beacon');
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const isArweaveUrl = (url: string) => url.startsWith('arweave://') || url.startsWith('https://arweave.net/');
  const arweaveId = (url: string) => url.replace('arweave://', '').replace('https://arweave.net/', '');

  const downloadAttachment = async (file: SecretFileRef) => {
    if (!payload) return;
    try {
      setDownloading(file.url);
      setError(null);
      let blob: Blob;
      if (file.storage === 'arweave' || isArweaveUrl(file.url)) {
        blob = await arweaveService.downloadFile(arweaveId(file.url));
      } else {
        const response = await fetch(file.url);
        if (!response.ok) throw new Error(`Download failed with status ${response.status}`);
        blob = await response.blob();
      }
      if (file.encrypted) {
        if (!payload.fileKey) throw new Error('This beacon has no file key; the file cannot be decrypted');
        const plain = await encryptionService.decryptBytes(new Uint8Array(await blob.arrayBuffer()), payload.fileKey);
        blob = new Blob([plain], { type: file.type || 'application/octet-stream' });
      }
      saveBlob(blob, file.name);
    } catch (err) {
      console.error('Failed to download attachment:', err);
      setError(err instanceof Error ? `Failed to download file: ${err.message}` : 'Failed to download file');
    } finally {
      setDownloading(null);
    }
  };

  const downloadLegacyArweave = async (url: string) => {
    try {
      setDownloading(url);
      const id = arweaveId(url);
      saveBlob(await arweaveService.downloadFile(id), `arweave-file-${id.substring(0, 8)}.dat`);
    } catch (err) {
      setError(err instanceof Error ? `Failed to download file: ${err.message}` : 'Failed to download file from Arweave');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <>
      <SEO
        title="Restore a Beacon"
        description="Restore a beacon by combining the required number of shares. Everything happens in your browser; no account is needed."
        keywords={[...keywordCategories.security, ...keywordCategories.sharing, 'recover secret', 'restore beacon', 'combine shares']}
        type="website"
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Restore Beacon</h2>
            <button
              onClick={() => {
                setIsScanning((s) => !s);
                setIsCameraReady(false);
                setScanError(null);
              }}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
            >
              {isScanning ? 'Stop scanning' : 'Scan QR code'}
            </button>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Add shares by scanning their QR codes or pasting the share text from the PDF. Nothing you enter here is sent to a server.
          </p>

          {isScanning ? (
            <div className={`relative ${!isCameraReady ? 'min-h-[400px] bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg' : ''}`}>
              <Scanner
                onScan={handleScan}
                onError={handleScanError}
                components={{ audio: false, torch: true }}
                constraints={{ facingMode: 'environment', aspectRatio: 1 }}
                styles={{ container: { width: '100%', maxWidth: '400px', margin: '0 auto' }, video: { width: '100%', height: '400px', objectFit: 'cover' } }}
                scanDelay={500}
                paused={!isScanning}
              />
              {scanError && <div className="mt-2 text-red-500 text-sm text-center">{scanError}</div>}
            </div>
          ) : (
            <div>
              <label htmlFor="shareInput" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Paste share text
              </label>
              <textarea
                id="shareInput"
                className="mt-1 block w-full border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-mono"
                rows={3}
                onChange={handleShareInput}
                placeholder='{"v":2,"secretShare":"...","keyShare":"...","algorithm":"AES-GCM"}'
              />
            </div>
          )}

          {shares.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Added shares ({shares.length})</h3>
              <div className="grid gap-2">
                {shares.map((_, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Share {index + 1}</span>
                    <button onClick={() => setShares((prev) => prev.filter((_, i) => i !== index))} className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm">
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && <div className="text-red-500 text-sm">{error}</div>}

        <button
          onClick={handleRecover}
          disabled={shares.length < 2 || loading}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Restoring...' : 'Restore beacon'}
        </button>

        {payload && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-md space-y-4">
            <div className="flex justify-between items-start">
              <h3 className="text-sm font-medium text-green-800 dark:text-green-200">Restored beacon</h3>
              <button onClick={() => copy(payload.secret)} className="text-sm text-green-700 dark:text-green-300 hover:text-green-900 dark:hover:text-green-100">
                {copied ? 'Copied' : 'Copy secret'}
              </button>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-md p-4 overflow-x-auto">
              <pre className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-wrap">{payload.secret}</pre>
            </div>

            {(payload.files?.length || payload.fileURLs.length > 0) && (
              <div className="bg-white dark:bg-gray-800 rounded-md p-4 space-y-2">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Attachments</h4>
                {payload.files?.map((file, index) => (
                  <div key={`${file.url}-${index}`} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div className="flex-1 mr-4">
                      <span className="text-sm text-gray-800 dark:text-gray-200">{file.name}</span>
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-navy-100 dark:bg-navy-900 text-navy-800 dark:text-navy-200 capitalize">
                        {file.storage}
                      </span>
                      {file.encrypted && <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">encrypted</span>}
                    </div>
                    <button
                      onClick={() => downloadAttachment(file)}
                      disabled={downloading === file.url}
                      className="text-sm text-green-600 dark:text-green-400 hover:text-green-800 disabled:text-gray-400 disabled:cursor-not-allowed"
                    >
                      {downloading === file.url ? 'Downloading...' : 'Download and decrypt'}
                    </button>
                  </div>
                ))}
                {payload.fileURLs.map((url, index) => (
                  <div key={`${url}-${index}`} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <span className="text-sm text-gray-600 dark:text-gray-300 break-all flex-1 mr-4">{url}</span>
                    <div className="flex shrink-0 space-x-3">
                      <button onClick={() => copy(url)} className="text-sm text-navy-600 dark:text-navy-400 hover:text-navy-800">
                        Copy link
                      </button>
                      {isArweaveUrl(url) && (
                        <button onClick={() => downloadLegacyArweave(url)} disabled={downloading === url} className="text-sm text-green-600 dark:text-green-400 hover:text-green-800 disabled:text-gray-400">
                          {downloading === url ? 'Downloading...' : 'Download'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
