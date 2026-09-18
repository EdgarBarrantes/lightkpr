import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../hooks/useAuth';
import { SecretSplittingService } from '../../services/SecretSplittingService';
import { PDFService } from '../../services/PDFService';
import { EncryptionService } from '../../services/EncryptionService';
import { ArweaveService } from '../../services/ArweaveService';
import { SupabaseStorageService } from '../../services/SupabaseStorageService';
import { CloudflareR2Service } from '../../services/CloudflareR2Service';
import { SharePair, EncryptionAlgorithm } from '../../types/index';
import { SEO } from '../common/SEO';

const secretSplittingService = new SecretSplittingService();
const pdfService = new PDFService();
const encryptionService = new EncryptionService();
const arweaveService = new ArweaveService();
const supabaseStorageService = new SupabaseStorageService();
const r2Service = new CloudflareR2Service();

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
  },
  {
    id: 'supabase',
    name: 'Supabase Storage',
    description: 'Secure cloud storage with automatic encryption',
    isPaid: false,
    requiredPlan: undefined
  },
  {
    id: 'r2',
    name: 'Cloudflare R2',
    description: 'Zero egress fees, 40% cheaper than S3 - Best value!',
    isPaid: false,
    requiredPlan: undefined
  },
  {
    id: 'arweave',
    name: 'Arweave',
    description: 'Permanent decentralized storage',
    isPaid: true,
    requiredPlan: 'lite'
  },
  {
    id: 'enterprise',
    name: 'Enterprise Cloud',
    description: 'Enterprise-grade secure cloud storage powered by AWS',
    isPaid: true,
    requiredPlan: 'unlimited'
  }
];

interface StorageSelection {
  id: string;
  urls: string[];
}

export function CreateSecret() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'input' | 'review' | 'download'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | React.ReactElement | null>(null);

  const [secret, setSecret] = useState('');
  const [description, setDescription] = useState('');
  const [totalShares, setTotalShares] = useState(3);
  const [threshold, setThreshold] = useState(2);
  const [checkInInterval, setCheckInInterval] = useState(30);
  const [gracePeriodDays, setGracePeriodDays] = useState(7);
  const [shares, setShares] = useState<SharePair[]>([]);
  const [encryptionAlgorithm, setEncryptionAlgorithm] = useState<EncryptionAlgorithm>('AES-GCM');
  
  // Updated state for file upload
  const [files, setFiles] = useState<File[]>([]);
  const [selectedStorages, setSelectedStorages] = useState<StorageSelection[]>([]);
  const [selfStorageUrls, setSelfStorageUrls] = useState<string[]>(['']);
  const [hasExternalFiles, setHasExternalFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles([...files, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleStorageSelect = (storageId: string) => {
    const option = storageOptions.find(opt => opt.id === storageId);
    if (option?.isPaid && !user?.user_metadata?.isPremium) {
      setError(
        <div className="space-y-4">
          <p>This storage option requires a paid plan.</p>
          <div className="flex justify-center space-x-4">
            <Link
              to={`/checkout/${option.requiredPlan}`}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 dark:bg-navy-500 dark:hover:bg-navy-600"
            >
              Upgrade Now
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              View Plans
            </Link>
          </div>
        </div>
      );
      return;
    }

    setSelectedStorages(prev => {
      const exists = prev.find(s => s.id === storageId);
      if (exists) {
        return prev.filter(s => s.id !== storageId);
      }
      return [...prev, { id: storageId, urls: [] }];
    });
    setError(null);
  };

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

  const uploadFiles = async (files: File[]): Promise<string[]> => {
    const uploadPromises = files.map(async (file) => {
      const urls: string[] = [];

      for (const storage of selectedStorages) {
        let url = '';
        switch (storage.id) {
          case 'arweave':
            try {
              // Upload to Arweave via backend API
              // Backend handles wallet, payment, and environment (production/testing)
              const transactionId = await arweaveService.uploadFile(file, {
                'App-Name': 'LightKPR',
                'Encrypted': 'true',
                'Upload-Date': new Date().toISOString(),
              });

              url = `arweave://${transactionId}`;
            } catch (error) {
              console.error('Arweave upload failed:', error);
              throw new Error(`Failed to upload ${file.name} to Arweave: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
            break;
          case 'enterprise':
            // TODO: Implement S3 upload
            url = 's3://not-implemented';
            break;
          case 'self':
            // Use provided URLs
            urls.push(...selfStorageUrls.filter(url => url.trim() !== ''));
            break;
        }
        if (url) urls.push(url);
      }

      return urls;
    });

    const results = await Promise.all(uploadPromises);
    return results.flat();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validate inputs
      secretSplittingService.validateInputs(secret, totalShares, threshold);

      // Validate self storage URLs if selected
      if (selectedStorages.some(s => s.id === 'self')) {
        const validUrls = selfStorageUrls.filter(url => url.trim() !== '');
        if (validUrls.length === 0) {
          throw new Error('Please provide at least one valid URL for Self Storage');
        }
      }

      // Handle file uploads
      let fileURLs: string[] = [];
      if (files.length > 0) {
        fileURLs = await uploadFiles(files);
      }

      // Add self storage URLs if selected
      if (selectedStorages.some(s => s.id === 'self')) {
        fileURLs.push(...selfStorageUrls.filter(url => url.trim() !== ''));
      }

      // Create the beacon object
      const secretObject = {
        secret,
        fileURLs
      };

      // Encrypt the secret with selected algorithm
      const { encrypted, key, algorithm, mlkemCiphertext } = await encryptionService.encrypt(
        JSON.stringify(secretObject),
        encryptionAlgorithm
      );

      // Split both the encrypted beacon and the key
      const sharePairs = await secretSplittingService.splitSecretAndKey(
        encrypted,
        key,
        totalShares,
        threshold
      );

      // Add algorithm and mlkemCiphertext to each share for recovery
      const sharePairsWithAlgorithm = sharePairs.map(share => ({
        ...share,
        algorithm,
        mlkemCiphertext
      }));

      setShares(sharePairsWithAlgorithm);

      // Store the beacon metadata in Supabase
      const { error: dbError } = await supabase.from('secrets').insert({
        user_id: user?.id,
        description,
        total_shares: totalShares,
        threshold,
        verification_hash: key,
        check_in_interval: checkInInterval,
        grace_period_days: gracePeriodDays,
        last_check_in: new Date().toISOString(),
        storage_types: selectedStorages.map(s => s.id),
        has_files: fileURLs.length > 0,
        encryption_algorithm: algorithm,
        mlkem_ciphertext: mlkemCiphertext
      });

      if (dbError) throw dbError;

      setStep('review');
    } catch (error) {
      console.error('Light beacon error:', error);
      setError(error instanceof Error ? error.message : 'Failed to light beacon');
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600 dark:border-navy-400"></div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Light a Beacon - Secure Information Sharing"
        description="Create and split your sensitive information into secure shares using Shamir's Secret Sharing. Protect your digital assets with military-grade encryption."
        keywords={[
          'create secret',
          'secret sharing',
          'secure storage',
          'create beacon',
          'light beacon',
          'encryption',
          'digital assets',
          'shamir secret sharing',
          'secure sharing'
        ]}
        type="article"
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        {step === 'input' && (
          <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div>
              <label htmlFor="secret" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Secret
              </label>
              <textarea
                id="secret"
                rows={4}
                className="mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                required
              />
            </div>

            {/* File Upload Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Files
              </label>
              <div className="mt-1 space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="hasFiles"
                      checked={files.length > 0 || hasExternalFiles}
                      onChange={(e) => {
                        if (!e.target.checked) {
                          setFiles([]);
                          setHasExternalFiles(false);
                          setSelfStorageUrls(['']);
                          setSelectedStorages([]);
                        } else {
                          setHasExternalFiles(true);
                          setSelectedStorages([{ id: 'self', urls: [] }]);
                        }
                      }}
                      className="h-4 w-4 text-navy-600 focus:ring-navy-500 border-gray-300 dark:border-gray-600 dark:bg-gray-700 rounded"
                    />
                    <label htmlFor="hasFiles" className="text-sm text-gray-700 dark:text-gray-300">
                      Include Files
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Storage Options and File Upload */}
            {(files.length > 0 || hasExternalFiles) && (
              <div className="space-y-6">
                {/* Storage Options */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Storage Options
                  </label>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {storageOptions.map((option) => (
                      <div
                        key={option.id}
                        className={`relative rounded-lg border p-4 cursor-pointer hover:border-navy-500 dark:hover:border-navy-400 bg-white dark:bg-gray-800 ${
                          selectedStorages.some(s => s.id === option.id) ? 'border-navy-500 dark:border-navy-400 ring-2 ring-navy-500 dark:ring-navy-400' : 'border-gray-300 dark:border-gray-600'
                        }`}
                        onClick={() => handleStorageSelect(option.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {option.name}
                              {option.isPaid && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-navy-100 dark:bg-navy-900 text-navy-800 dark:text-navy-200">
                                  Premium
                                </span>
                              )}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                              {option.description}
                            </p>
                          </div>
                          {selectedStorages.some(s => s.id === option.id) && (
                            <svg className="h-5 w-5 text-navy-600 dark:text-navy-400" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Self Storage URLs */}
                {selectedStorages.some(s => s.id === 'self') && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Self Storage URLs
                      </label>
                      <button
                        type="button"
                        onClick={addSelfStorageUrl}
                        className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-navy-600 dark:text-navy-400 hover:text-navy-900 dark:hover:text-navy-300"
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
                          className="flex-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm placeholder-gray-400 dark:placeholder-gray-500"
                        />
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => removeSelfStorageUrl(index)}
                            className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* File Upload for Arweave or Enterprise Cloud */}
                {selectedStorages.some(s => s.id === 'arweave' || s.id === 'enterprise') && (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
                    >
                      Upload Files
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      multiple
                    />
                    {files.length > 0 && (
                      <div className="space-y-2">
                        {files.map((file, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900 rounded-md">
                            <div className="flex flex-col">
                              <span className="text-sm text-gray-900 dark:text-gray-100">{file.name}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(file.size)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Description
              </label>
              <input
                type="text"
                id="description"
                className="mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm placeholder-gray-400 dark:placeholder-gray-500"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="encryptionAlgorithm" className="block text-sm font-medium text-gray-700">
                Encryption Algorithm
              </label>
              <select
                id="encryptionAlgorithm"
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                value={encryptionAlgorithm}
                onChange={(e) => setEncryptionAlgorithm(e.target.value as EncryptionAlgorithm)}
              >
                <option value="AES-GCM">AES-256-GCM (Standard)</option>
                <option value="ML-KEM-768">ML-KEM-768 (Quantum-Resistant)</option>
                <option value="ML-KEM-1024">ML-KEM-1024 (Quantum-Resistant - High Security)</option>
              </select>
              <p className="mt-2 text-sm text-gray-500">
                {encryptionAlgorithm === 'AES-GCM' && 'Standard AES-256-GCM encryption with 256-bit keys. Fast and secure for classical computers.'}
                {encryptionAlgorithm === 'ML-KEM-768' && 'Post-quantum encryption using ML-KEM-768 (NIST FIPS 203). Resistant to quantum computer attacks. Security level equivalent to AES-192.'}
                {encryptionAlgorithm === 'ML-KEM-1024' && 'Post-quantum encryption using ML-KEM-1024 (NIST FIPS 203). Maximum quantum resistance. Security level equivalent to AES-256.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="totalShares" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Total Shares
                </label>
                <input
                  type="number"
                  id="totalShares"
                  min="2"
                  max="10"
                  className="mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm"
                  value={totalShares}
                  onChange={(e) => setTotalShares(parseInt(e.target.value))}
                />
              </div>

              <div>
                <label htmlFor="threshold" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Threshold
                </label>
                <input
                  type="number"
                  id="threshold"
                  min="2"
                  max={totalShares}
                  className="mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm"
                  value={threshold}
                  onChange={(e) => setThreshold(parseInt(e.target.value))}
                />
              </div>

              <div>
                <label htmlFor="checkInInterval" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Check-in Interval (days)
                </label>
                <input
                  type="number"
                  id="checkInInterval"
                  min="1"
                  className="mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm"
                  value={checkInInterval}
                  onChange={(e) => setCheckInInterval(parseInt(e.target.value))}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  How often you need to check in to keep this secret from being released
                </p>
              </div>

              <div>
                <label htmlFor="gracePeriod" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Grace Period (days)
                </label>
                <input
                  type="number"
                  id="gracePeriod"
                  min="0"
                  max="365"
                  className="mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm"
                  value={gracePeriodDays}
                  onChange={(e) => setGracePeriodDays(parseInt(e.target.value))}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Buffer period after missed check-in before automatic release. You'll receive warnings during this time.
                </p>
              </div>
            </div>

            {error && (
              <div className="text-red-500 dark:text-red-400 text-sm">{error}</div>
            )}

            <div>
              <button
                type="submit"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-navy-600 hover:bg-navy-700 dark:bg-navy-500 dark:hover:bg-navy-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
              >
                Light a Beacon
              </button>
            </div>
          </form>
        )}

        {step === 'review' && (
          <div className="space-y-8">
            {/* <div className="bg-lime-100 border border-lime-200 rounded-md p-4">
              <h3 className="text-lg font-medium text-black-800 mb-2">Important: Save Your Encryption Key</h3>
              <p className="text-sm text-black-700 mb-4">
                This is your encryption key. You will need it to restore your secret. Store it in a safe place.
              </p>
              <div className="bg-white p-3 rounded-md font-mono text-sm break-all">
                {encryptionKey}
              </div>
            </div> */}

            <div className="bg-lime-100 dark:bg-lime-900 border border-lime-200 dark:border-lime-700 rounded-md p-4">
              <h3 className="text-lg font-medium text-black-800 dark:text-lime-100 mb-2">Process Complete</h3>
              <p className="text-sm text-black-700 dark:text-lime-200 mb-4">
                The process is complete. You can download the shares now.
              </p>
            </div>

            {/* All Shares Summary Card */}
            <div className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg p-6 space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-medium text-gray-900 dark:text-gray-100">Shares</h3>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    These shares are used to restore your secret. You need at least {threshold} shares to restore the secret.
                    Each share contains both a secret share and a key share. Distribute them to trusted individuals and keep them secure.
                  </p>
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={copyAllShares}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    Copy All
                  </button>
                  <button
                    onClick={handleDownloadAll}
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700 dark:bg-navy-500 dark:hover:bg-navy-600"
                  >
                    Download All
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {shares.map((share, index) => (
                  <div key={index} className="flex items-center justify-between py-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Share #{share.index + 1}</span>
                    <button
                      onClick={() => copyToClipboard(share.combinedShare)}
                      className="text-navy-600 dark:text-navy-400 hover:text-navy-800 dark:hover:text-navy-300 text-sm font-medium"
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
                <div key={index} className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg p-6 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Share #{share.index + 1}</h3>
                    <div className="flex space-x-4">
                      <button
                        onClick={() => copyToClipboard(JSON.stringify({ keyShare: share.keyShare, secretShare: share.secretShare }, null, 2))}
                        className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        Copy JSON
                      </button>
                      <button
                        onClick={() => handleDownload(index)}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-navy-700 dark:text-navy-300 bg-navy-100 dark:bg-navy-900 hover:bg-navy-200 dark:hover:bg-navy-800"
                      >
                        Download PDF
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    {share.qrCode ? (
                      <img
                        src={share.qrCode}
                        alt={`QR Code for share ${share.index + 1}`}
                        className="w-64 h-64"
                      />
                    ) : (
                      <div className="w-64 h-64 flex items-center justify-center bg-gray-100 rounded-lg border-2 border-dashed border-gray-300">
                        <div className="text-center p-4">
                          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                          <p className="mt-2 text-sm text-gray-500 font-medium">QR Code Too Large</p>
                          <p className="mt-1 text-xs text-gray-400">
                            Quantum-resistant shares are too large for QR codes.
                            <br />Use PDF or JSON export instead.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Share JSON
                        </label>
                        <button
                          onClick={() => copyToClipboard(JSON.stringify({ keyShare: share.keyShare, secretShare: share.secretShare }, null, 2))}
                          className="text-navy-600 dark:text-navy-400 hover:text-navy-800 dark:hover:text-navy-300 text-sm font-medium"
                        >
                          Copy
                        </button>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md">
                        <pre className="text-sm font-mono whitespace-pre-wrap overflow-x-auto text-gray-900 dark:text-gray-100">
                          {JSON.stringify({ keyShare: share.keyShare, secretShare: share.secretShare }, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="text-red-500 dark:text-red-400 text-sm">{error}</div>
            )}

            <div className="flex justify-end space-x-4">
              <button
                onClick={() => navigate('/beacons')}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700 dark:bg-navy-500 dark:hover:bg-navy-600"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
} 