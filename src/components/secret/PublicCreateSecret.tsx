import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { SecretSplittingService } from '../../services/SecretSplittingService';
import { PDFService } from '../../services/PDFService';
import { EncryptionService } from '../../services/EncryptionService';
import { SharePair } from '../../types/index';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';

const secretSplittingService = new SecretSplittingService();
const pdfService = new PDFService();
const encryptionService = new EncryptionService();

interface StorageOption {
  id: string;
  name: string;
  description: string;
  isPaid: boolean;
  allowMultipleUrls?: boolean;
  requiredPlan?: string;
}

const storageOptions: StorageOption[] = [
  {
    id: 'self',
    name: 'Self Storage',
    description: 'Use your own storage solution',
    isPaid: false,
    allowMultipleUrls: true
  }
];

export function PublicCreateSecret() {
  const [step, setStep] = useState<'input' | 'review'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | React.ReactElement | null>(null);

  const [secret, setSecret] = useState('');
  const [description, setDescription] = useState('');
  const [totalShares, setTotalShares] = useState(3);
  const [threshold, setThreshold] = useState(2);
  const [shares, setShares] = useState<SharePair[]>([]);
  const [encryptionKey, setEncryptionKey] = useState<string>('');
  
  // File storage state
  const [files, setFiles] = useState<File[]>([]);
  const [selfStorageUrls, setSelfStorageUrls] = useState<string[]>(['']);
  const [hasExternalFiles, setHasExternalFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelfStorageUrlChange = (index: number, value: string) => {
    const newUrls = [...selfStorageUrls];
    newUrls[index] = value;
    setSelfStorageUrls(newUrls);
  };

  const addSelfStorageUrl = () => {
    setSelfStorageUrls([...selfStorageUrls, '']);
  };

  const removeSelfStorageUrl = (index: number) => {
    setSelfStorageUrls(selfStorageUrls.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validate inputs
      secretSplittingService.validateInputs(secret, totalShares, threshold);

      // Validate self storage URLs if files are included
      if (hasExternalFiles) {
        const validUrls = selfStorageUrls.filter(url => url.trim() !== '');
        if (validUrls.length === 0) {
          throw new Error('Please provide at least one valid URL for Self Storage');
        }
      }

      // Create the secret object
      const secretObject = {
        secret,
        fileURLs: hasExternalFiles ? selfStorageUrls.filter(url => url.trim() !== '') : []
      };

      // Encrypt the secret
      const { encrypted, key } = await encryptionService.encrypt(
        JSON.stringify(secretObject)
      );

      // Split both the encrypted secret and the key
      const sharePairs = await secretSplittingService.splitSecretAndKey(
        encrypted,
        key,
        totalShares,
        threshold
      );
      
      setShares(sharePairs);
      setEncryptionKey(key);
      setStep('review');
    } catch (error) {
      console.error('Light a beacon error:', error);
      setError(error instanceof Error ? error.message : 'Failed to light a beacon');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (shareIndex: number) => {
    try {
      setError(null);
      const share = shares[shareIndex];
      const pdf = await pdfService.generateShareDocument(share, {
        includeQR: true,
        includeText: true,
        includeInstructions: true,
      });

      // Create a download link
      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `secret-share-${share.index + 1}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      setError('Failed to generate PDF. Please try again.');
    }
  };

  const handleDownloadAll = async () => {
    try {
      setError(null);
      const pdf = await pdfService.generateAllSharesDocument(shares);

      // Create a download link
      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'all-shares.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      setError('Failed to generate PDF. Please try again.');
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const copyAllShares = async () => {
    const allShares = shares.map(share => share.combinedShare).join('\n\n');
    await copyToClipboard(allShares);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Create Secure Beacon - Free Secret Sharing"
        description="Create a secure beacon to protect and share your sensitive information. Split your secret into multiple shares and distribute them to trusted parties."
        keywords={[
          ...keywordCategories.security,
          ...keywordCategories.sharing,
          'create beacon',
          'free secret sharing',
          'secure sharing',
          'split secret',
          'trusted sharing',
          'secure storage'
        ]}
        type="website"
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        {/* Premium Features Notice */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-md p-4">
          <h3 className="text-lg font-medium text-indigo-800 mb-2">Premium Features Available</h3>
          <p className="text-sm text-indigo-700 mb-4">
            Create an account to access premium features:
          </p>
          <ul className="list-disc list-inside text-sm text-indigo-700 space-y-1">
            <li>Automated check-in system</li>
            <li>Email notifications</li>
            <li>Permanent decentralized storage (Arweave)</li>
            <li>Enterprise cloud storage</li>
            <li>Secret management dashboard</li>
          </ul>
          <div className="mt-4">
            <Link
              to="/signup"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Sign Up Now
            </Link>
          </div>
        </div>

        {step === 'input' && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="secret" className="block text-sm font-medium text-gray-700">
                Secret
              </label>
              <textarea
                id="secret"
                rows={4}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                required
              />
            </div>

            {/* File Upload Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Files (Self-hosted Only)
              </label>
              <div className="mt-1 space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="hasFiles"
                      checked={hasExternalFiles}
                      onChange={(e) => {
                        setHasExternalFiles(e.target.checked);
                        if (!e.target.checked) {
                          setSelfStorageUrls(['']);
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="hasFiles" className="text-sm text-gray-700">
                      Include Self-hosted Files
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Self Storage URLs */}
            {hasExternalFiles && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-gray-700">
                    Self Storage URLs
                  </label>
                  <button
                    type="button"
                    onClick={addSelfStorageUrl}
                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-indigo-600 hover:text-indigo-900"
                  >
                    Add URL
                  </button>
                </div>
                {selfStorageUrls.map((url, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => handleSelfStorageUrlChange(index, e.target.value)}
                      placeholder="Enter storage URL"
                      className="flex-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeSelfStorageUrl(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <input
                type="text"
                id="description"
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="totalShares" className="block text-sm font-medium text-gray-700">
                  Total Shares
                </label>
                <input
                  type="number"
                  id="totalShares"
                  min="2"
                  max="10"
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={totalShares}
                  onChange={(e) => setTotalShares(parseInt(e.target.value))}
                />
              </div>

              <div>
                <label htmlFor="threshold" className="block text-sm font-medium text-gray-700">
                  Threshold
                </label>
                <input
                  type="number"
                  id="threshold"
                  min="2"
                  max={totalShares}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={threshold}
                  onChange={(e) => setThreshold(parseInt(e.target.value))}
                />
              </div>
            </div>

            {error && (
              <div className="text-red-500 text-sm">{error}</div>
            )}

            <div>
              <button
                type="submit"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Light a Beacon
              </button>
            </div>
          </form>
        )}

        {step === 'review' && (
          <div className="space-y-8">
            <div className="bg-lime-100 border border-lime-200 rounded-md p-4">
              <h3 className="text-lg font-medium text-black-800 mb-2">Process Complete</h3>
              <p className="text-sm text-black-700 mb-4">
                The process is complete. You can download the shares now.
              </p>
            </div>

            {/* All Shares Summary Card */}
            <div className="border rounded-lg p-6 space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-medium text-gray-900">Shares</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    These shares are used to restore your secret. You need at least {threshold} shares to restore the secret.
                    Each share contains both a beacon share and a key share. Distribute them to trusted individuals and keep them secure.
                  </p>
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={copyAllShares}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    Copy All
                  </button>
                  <button
                    onClick={handleDownloadAll}
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                  >
                    Download All
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {shares.map((share, index) => (
                  <div key={index} className="flex items-center justify-between py-2">
                    <span className="text-sm font-medium text-gray-900">Share #{share.index + 1}</span>
                    <button
                      onClick={() => copyToClipboard(share.combinedShare)}
                      className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Individual Share Cards */}
            <div className="space-y-6">
              {shares.map((share, index) => (
                <div key={index} className="border rounded-lg p-6 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">Share #{share.index + 1}</h3>
                    <div className="flex space-x-4">
                      <button
                        onClick={() => copyToClipboard(JSON.stringify({ keyShare: share.keyShare, secretShare: share.secretShare }, null, 2))}
                        className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                      >
                        Copy JSON
                      </button>
                      <button
                        onClick={() => handleDownload(index)}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
                      >
                        Download PDF
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <img
                      src={share.qrCode}
                      alt={`QR Code for share ${share.index + 1}`}
                      className="w-64 h-64"
                    />
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Share JSON
                        </label>
                        <button
                          onClick={() => copyToClipboard(JSON.stringify({ keyShare: share.keyShare, secretShare: share.secretShare }, null, 2))}
                          className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                        >
                          Copy
                        </button>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-md">
                        <pre className="text-sm font-mono whitespace-pre-wrap overflow-x-auto">
                          {JSON.stringify({ keyShare: share.keyShare, secretShare: share.secretShare }, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="text-red-500 text-sm">{error}</div>
            )}

            <div className="flex justify-end space-x-4">
              <Link
                to="/"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Done
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
} 