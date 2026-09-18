import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useSubscription } from '../../hooks/useSubscription';
import { SecretSplittingService, MAX_SHARES } from '../../services/SecretSplittingService';
import { PDFService } from '../../services/PDFService';
import { EncryptionService } from '../../services/EncryptionService';
import { ArweaveService } from '../../services/ArweaveService';
import { SupabaseStorageService } from '../../services/SupabaseStorageService';
import { CloudflareR2Service } from '../../services/CloudflareR2Service';
import { saveSecretFile } from '../../lib/files';
import { ARWEAVE_MAX_FILE_BYTES, PLANS } from '../../config/plans';
import type { EncryptionAlgorithm, SecretFileRef, SecretPayload, SharePair, StorageType } from '../../types/index';
import { SEO } from '../common/SEO';
import { ShareAssignment } from './ShareAssignment';

const secretSplittingService = new SecretSplittingService();
const pdfService = new PDFService();
const encryptionService = new EncryptionService();
const arweaveService = new ArweaveService();
const supabaseStorageService = new SupabaseStorageService();
const r2Service = new CloudflareR2Service();

interface StorageOption {
  id: StorageType;
  name: string;
  description: string;
  requiresPaidPlan: boolean;
}

const storageOptions: StorageOption[] = [
  { id: 'self', name: 'Self storage', description: 'Link to files you host yourself', requiresPaidPlan: false },
  { id: 'supabase', name: 'LightKPR cloud', description: 'Encrypted in your browser, stored in our cloud', requiresPaidPlan: false },
  { id: 'r2', name: 'Cloudflare R2', description: 'Encrypted in your browser, stored on Cloudflare', requiresPaidPlan: false },
  { id: 'arweave', name: 'Arweave', description: 'Permanent decentralized storage (max 3 MB per file)', requiresPaidPlan: true },
];

const ALGORITHM_HELP: Record<EncryptionAlgorithm, string> = {
  'AES-GCM': 'AES-256-GCM. A 256-bit key is already considered safe against known quantum attacks. Shares fit in a QR code.',
  'ML-KEM-768': 'Hybrid: ML-KEM-768 (NIST FIPS 203) key encapsulation plus AES-256-GCM. Shares are larger and will not fit in a QR code; use the PDF text.',
  'ML-KEM-1024': 'Hybrid: ML-KEM-1024 (NIST FIPS 203) key encapsulation plus AES-256-GCM. Shares are larger and will not fit in a QR code; use the PDF text.',
};

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function downloadBytes(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

export function CreateSecret() {
  const { user } = useAuth();
  const { plan, isPremium } = useSubscription();
  const [step, setStep] = useState<'input' | 'review'>('input');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | React.ReactElement | null>(null);

  const [secret, setSecret] = useState('');
  const [description, setDescription] = useState('');
  const [totalShares, setTotalShares] = useState(3);
  const [threshold, setThreshold] = useState(2);
  const [checkInInterval, setCheckInInterval] = useState(30);
  const [gracePeriodDays, setGracePeriodDays] = useState(7);
  const [encryptionAlgorithm, setEncryptionAlgorithm] = useState<EncryptionAlgorithm>('AES-GCM');

  const [includeFiles, setIncludeFiles] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [selectedStorages, setSelectedStorages] = useState<StorageType[]>([]);
  const [selfStorageUrls, setSelfStorageUrls] = useState<string[]>(['']);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [shares, setShares] = useState<SharePair[]>([]);
  const [createdSecretId, setCreatedSecretId] = useState<string | null>(null);

  const planLimits = PLANS[plan];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files as FileList)]);
    }
  };

  const removeFile = (index: number) => setFiles((prev) => prev.filter((_, i) => i !== index));

  const toggleStorage = (storageId: StorageType) => {
    const option = storageOptions.find((opt) => opt.id === storageId);
    if (option?.requiresPaidPlan && !isPremium) {
      setError(
        <div className="space-y-4">
          <p>This storage option requires a paid plan.</p>
          <div className="flex justify-center space-x-4">
            <Link to="/checkout/lite" className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
              Upgrade now
            </Link>
            <Link to="/pricing" className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300">
              View plans
            </Link>
          </div>
        </div>
      );
      return;
    }
    setSelectedStorages((prev) => (prev.includes(storageId) ? prev.filter((s) => s !== storageId) : [...prev, storageId]));
    setError(null);
  };

  const uploadFiles = async (fileKey: string): Promise<SecretFileRef[]> => {
    const uploadTargets = selectedStorages.filter((s) => s !== 'self');
    const refs: SecretFileRef[] = [];
    let index = 0;
    for (const file of files) {
      index += 1;
      setProgress(`Encrypting and uploading ${file.name} (${index}/${files.length})...`);
      const plain = new Uint8Array(await file.arrayBuffer());
      const encrypted = await encryptionService.encryptBytes(plain, fileKey);
      const encryptedName = `${file.name}.enc`;

      for (const storage of uploadTargets) {
        let url: string;
        switch (storage) {
          case 'arweave': {
            if (encrypted.byteLength > ARWEAVE_MAX_FILE_BYTES) {
              throw new Error(`${file.name} is too large for Arweave (max ${formatFileSize(ARWEAVE_MAX_FILE_BYTES)})`);
            }
            const transactionId = await arweaveService.uploadBytes(encrypted, encryptedName, 'application/octet-stream');
            url = `arweave://${transactionId}`;
            break;
          }
          case 'supabase': {
            const result = await supabaseStorageService.uploadBytes(encrypted, encryptedName);
            url = result.downloadUrl;
            break;
          }
          case 'r2': {
            const result = await r2Service.uploadBytes(encrypted, encryptedName);
            url = result.downloadUrl;
            break;
          }
          default:
            continue;
        }
        refs.push({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, storage, url, encrypted: true });
      }
    }
    return refs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setProgress(null);

    try {
      if (!user) throw new Error('You must be signed in');
      secretSplittingService.validateInputs(secret, totalShares, threshold);
      if (!Number.isInteger(checkInInterval) || checkInInterval < 1 || checkInInterval > 3650) {
        throw new Error('Check-in interval must be between 1 and 3650 days');
      }
      if (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0 || gracePeriodDays > 365) {
        throw new Error('Grace period must be between 0 and 365 days');
      }

      const selfUrls = includeFiles && selectedStorages.includes('self') ? selfStorageUrls.map((u) => u.trim()).filter(Boolean) : [];
      if (includeFiles && selectedStorages.includes('self') && selfUrls.length === 0) {
        throw new Error('Please provide at least one URL for self storage');
      }
      if (includeFiles && files.length > 0 && !selectedStorages.some((s) => s !== 'self')) {
        throw new Error('Choose where the uploaded files should be stored');
      }
      for (const file of files) {
        if (file.size > planLimits.maxFileBytes) {
          throw new Error(`${file.name} exceeds the ${formatFileSize(planLimits.maxFileBytes)} limit of the ${planLimits.name} plan`);
        }
      }

      const payload: SecretPayload = { v: 2, secret, fileURLs: selfUrls };
      if (includeFiles && files.length > 0) {
        payload.fileKey = await encryptionService.generateRawKey();
        payload.files = await uploadFiles(payload.fileKey);
      }

      setProgress('Encrypting and splitting your beacon...');
      const { encrypted, key, algorithm, mlkemCiphertext } = await encryptionService.encrypt(JSON.stringify(payload), encryptionAlgorithm);
      const sharePairs = await secretSplittingService.splitSecretAndKey(encrypted, key, totalShares, threshold, { algorithm, mlkemCiphertext });
      const verificationHash = await encryptionService.hashKey(key);

      const { data: created, error: dbError } = await supabase
        .from('secrets')
        .insert({
          user_id: user.id,
          description,
          total_shares: totalShares,
          threshold,
          verification_hash: verificationHash,
          check_in_interval: checkInInterval,
          grace_period_days: gracePeriodDays,
          last_check_in: new Date().toISOString(),
          storage_types: includeFiles ? selectedStorages : [],
          has_files: (payload.files?.length ?? 0) + selfUrls.length > 0,
          encryption_algorithm: algorithm,
        })
        .select('id')
        .single();
      if (dbError) throw dbError;

      // File metadata (names, sizes, locations) helps the owner manage storage; the bytes stay encrypted.
      for (const ref of payload.files ?? []) {
        try {
          await saveSecretFile({
            secret_id: created.id,
            file_name: ref.name,
            file_size: ref.size,
            content_type: ref.type,
            storage_type: ref.storage,
            storage_path: ref.url,
            is_encrypted: true,
          });
        } catch (metaError) {
          console.warn('Could not record file metadata:', metaError);
        }
      }

      setShares(sharePairs);
      setCreatedSecretId(created.id);
      setStep('review');
    } catch (err) {
      console.error('Light beacon error:', err);
      setError(err instanceof Error ? err.message : 'Failed to light beacon');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleDownload = async (shareIndex: number) => {
    try {
      setError(null);
      const share = shares[shareIndex];
      const pdf = await pdfService.generateShareDocument(share, { includeQR: true, includeText: true, includeInstructions: true });
      downloadBytes(pdf, `beacon-share-${share.index + 1}.pdf`);
    } catch {
      setError('Failed to generate PDF. Please try again.');
    }
  };

  const handleDownloadAll = async () => {
    try {
      setError(null);
      const pdf = await pdfService.generateAllSharesDocument(shares);
      downloadBytes(pdf, 'beacon-all-shares.pdf');
    } catch {
      setError('Failed to generate PDF. Please try again.');
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const inputClass =
    'mt-1 block w-full border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-navy-500 focus:border-navy-500 sm:text-sm';
  const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300';

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600 dark:border-navy-400"></div>
        {progress && <p className="text-sm text-gray-600 dark:text-gray-300">{progress}</p>}
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Light a Beacon - Secure Information Sharing"
        description="Create and split your sensitive information into secure shares using Shamir's Secret Sharing. Everything is encrypted in your browser."
        keywords={['create secret', 'secret sharing', 'secure storage', 'create beacon', 'light beacon', 'encryption', 'shamir secret sharing']}
        type="article"
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {step === 'input' && (
          <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div>
              <label htmlFor="description" className={labelClass}>
                Description
              </label>
              <input
                id="description"
                type="text"
                className={inputClass}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Family estate instructions"
                maxLength={200}
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                The description is stored on our servers unencrypted and appears in emails to your contacts. Do not put secrets in it.
              </p>
            </div>

            <div>
              <label htmlFor="secret" className={labelClass}>
                Secret
              </label>
              <textarea id="secret" rows={5} className={inputClass} value={secret} onChange={(e) => setSecret(e.target.value)} required />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Encrypted in your browser before anything leaves this page.</p>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="hasFiles"
                checked={includeFiles}
                onChange={(e) => {
                  setIncludeFiles(e.target.checked);
                  if (!e.target.checked) {
                    setFiles([]);
                    setSelectedStorages([]);
                    setSelfStorageUrls(['']);
                  }
                }}
                className="h-4 w-4 text-navy-600 focus:ring-navy-500 border-gray-300 dark:border-gray-600 dark:bg-gray-700 rounded"
              />
              <label htmlFor="hasFiles" className="text-sm text-gray-700 dark:text-gray-300">
                Attach files or links
              </label>
            </div>

            {includeFiles && (
              <div className="space-y-6">
                <div>
                  <label className={`${labelClass} mb-2`}>Where should attachments live?</label>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {storageOptions.map((option) => {
                      const selected = selectedStorages.includes(option.id);
                      return (
                        <button
                          type="button"
                          key={option.id}
                          onClick={() => toggleStorage(option.id)}
                          className={`text-left rounded-lg border p-4 hover:border-navy-500 dark:hover:border-navy-400 bg-white dark:bg-gray-800 ${
                            selected ? 'border-navy-500 dark:border-navy-400 ring-2 ring-navy-500 dark:ring-navy-400' : 'border-gray-300 dark:border-gray-600'
                          }`}
                        >
                          <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {option.name}
                            {option.requiresPaidPlan && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-navy-100 dark:bg-navy-900 text-navy-800 dark:text-navy-200">
                                Paid plans
                              </span>
                            )}
                          </h3>
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{option.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedStorages.includes('self') && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className={labelClass}>Links to your own storage</label>
                      <button type="button" onClick={() => setSelfStorageUrls((prev) => [...prev, ''])} className="text-sm font-medium text-navy-600 dark:text-navy-400">
                        Add link
                      </button>
                    </div>
                    {selfStorageUrls.map((url, index) => (
                      <div key={index} className="flex space-x-2">
                        <input
                          type="url"
                          className={inputClass}
                          placeholder="https://..."
                          value={url}
                          onChange={(e) => setSelfStorageUrls((prev) => prev.map((u, i) => (i === index ? e.target.value : u)))}
                        />
                        {selfStorageUrls.length > 1 && (
                          <button type="button" onClick={() => setSelfStorageUrls((prev) => prev.filter((_, i) => i !== index))} className="text-sm text-red-600 dark:text-red-400">
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                    <p className="text-xs text-gray-500 dark:text-gray-400">Links are stored inside the encrypted beacon. Files you host yourself are not encrypted by LightKPR.</p>
                  </div>
                )}

                {selectedStorages.some((s) => s !== 'self') && (
                  <div className="space-y-3">
                    <label className={labelClass}>Files to upload (max {formatFileSize(planLimits.maxFileBytes)} each on the {planLimits.name} plan)</label>
                    <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="block w-full text-sm text-gray-700 dark:text-gray-300" />
                    {files.length > 0 && (
                      <ul className="divide-y divide-gray-200 dark:divide-gray-700 border border-gray-200 dark:border-gray-700 rounded-md">
                        {files.map((file, index) => (
                          <li key={`${file.name}-${index}`} className="flex items-center justify-between px-3 py-2 text-sm">
                            <span className="text-gray-900 dark:text-gray-100 truncate">
                              {file.name} <span className="text-gray-500">({formatFileSize(file.size)})</span>
                            </span>
                            <button type="button" onClick={() => removeFile(index)} className="text-red-600 dark:text-red-400">
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Files are encrypted with a key that only exists inside your beacon. Whoever restores the beacon can download and decrypt them.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="encryptionAlgorithm" className={labelClass}>
                Encryption
              </label>
              <select id="encryptionAlgorithm" className={inputClass} value={encryptionAlgorithm} onChange={(e) => setEncryptionAlgorithm(e.target.value as EncryptionAlgorithm)}>
                <option value="AES-GCM">AES-256-GCM (recommended)</option>
                <option value="ML-KEM-768">ML-KEM-768 + AES-256-GCM (experimental)</option>
                <option value="ML-KEM-1024">ML-KEM-1024 + AES-256-GCM (experimental)</option>
              </select>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{ALGORITHM_HELP[encryptionAlgorithm]}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="totalShares" className={labelClass}>
                  Total shares
                </label>
                <input id="totalShares" type="number" min={2} max={MAX_SHARES} className={inputClass} value={totalShares} onChange={(e) => setTotalShares(parseInt(e.target.value, 10) || 2)} required />
              </div>
              <div>
                <label htmlFor="threshold" className={labelClass}>
                  Needed to restore
                </label>
                <input id="threshold" type="number" min={2} max={totalShares} className={inputClass} value={threshold} onChange={(e) => setThreshold(parseInt(e.target.value, 10) || 2)} required />
              </div>
              <div>
                <label htmlFor="checkInInterval" className={labelClass}>
                  Check-in every (days)
                </label>
                <input id="checkInInterval" type="number" min={1} max={3650} className={inputClass} value={checkInInterval} onChange={(e) => setCheckInInterval(parseInt(e.target.value, 10) || 1)} required />
              </div>
              <div>
                <label htmlFor="gracePeriod" className={labelClass}>
                  Grace period (days)
                </label>
                <input id="gracePeriod" type="number" min={0} max={365} className={inputClass} value={gracePeriodDays} onChange={(e) => setGracePeriodDays(parseInt(e.target.value, 10) || 0)} required />
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              If you miss a check-in, you and your contacts are warned. Shares you stored with LightKPR are released to their contacts once the grace period ends.
            </p>

            <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500">
              Light beacon
            </button>
          </form>
        )}

        {step === 'review' && (
          <div className="space-y-8">
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-md p-4">
              <h2 className="text-lg font-medium text-green-800 dark:text-green-200">Your beacon is lit</h2>
              <p className="mt-1 text-sm text-green-700 dark:text-green-300">
                Download or copy every share now. LightKPR does not keep them: once you leave this page they are gone unless you assign them to contacts below.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={handleDownloadAll} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
                  Download all shares (PDF)
                </button>
                <button onClick={() => copyToClipboard(shares.map((s) => s.combinedShare).join('\n\n'))} className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800">
                  Copy all shares
                </button>
                <Link to="/beacons" className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800">
                  Go to my beacons
                </Link>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {shares.map((share) => (
                <div key={share.index} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow space-y-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Share #{share.index + 1}</h3>
                  <div className="flex justify-center">
                    {share.qrCode ? (
                      <img src={share.qrCode} alt={`QR code for share ${share.index + 1}`} className="w-56 h-56" />
                    ) : (
                      <div className="w-56 h-56 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 text-center p-4">
                        <p className="text-sm text-gray-500 dark:text-gray-400">This share is too large for a QR code. Use the PDF or copy the text.</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => handleDownload(share.index)} className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
                      Download PDF
                    </button>
                    <button onClick={() => copyToClipboard(share.combinedShare)} className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800">
                      Copy share
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {createdSecretId && (
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
                <ShareAssignment secretId={createdSecretId} totalShares={totalShares} threshold={threshold} shares={shares.map((s) => s.combinedShare)} />
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
