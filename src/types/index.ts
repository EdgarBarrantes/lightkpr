export type EncryptionAlgorithm = 'AES-GCM' | 'ML-KEM-768' | 'ML-KEM-1024';

export interface EncryptionResult {
  encrypted: string;
  key: string;
  algorithm: EncryptionAlgorithm;
  mlkemCiphertext?: string; // Only for ML-KEM algorithms
}

/** Metadata that must travel with every share so a beacon can be restored without the server. */
export interface ShareMetadata {
  algorithm: EncryptionAlgorithm;
  mlkemCiphertext?: string;
}

export interface SecretShare {
  index: number;
  share: string;
  qrCode: string;
}

export interface SharePair extends ShareMetadata {
  index: number;
  secretShare: string;
  keyShare: string;
  /** JSON document printed on the PDF / encoded in the QR code. This is what the restore page consumes. */
  combinedShare: string;
  /** Data URL of the QR code, or an empty string when the share is too large for a QR code. */
  qrCode: string;
}

/** Result of combining a threshold of shares. */
export interface CombinedShares extends ShareMetadata {
  secret: string;
  key: string;
}

export type StorageType = 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';

/** Reference to an attached file, stored inside the encrypted beacon payload. */
export interface SecretFileRef {
  name: string;
  type: string;
  size: number;
  storage: StorageType;
  /** Where to fetch the (encrypted) bytes from. For self storage this is a user supplied URL. */
  url: string;
  /** True when the bytes were encrypted client-side with the payload's fileKey. */
  encrypted: boolean;
}

/** The plaintext document that gets encrypted and split. Version 2 adds file metadata and the file key. */
export interface SecretPayload {
  v?: number;
  secret: string;
  fileURLs: string[];
  /** Base64 AES-256-GCM key used to encrypt attached files. Only present when files were uploaded. */
  fileKey?: string;
  files?: SecretFileRef[];
}

export interface PDFOptions {
  includeQR: boolean;
  includeText: boolean;
  includeInstructions: boolean;
}

export interface CheckInConfig {
  interval: number; // days
  method: 'email' | 'manual';
}

export interface Secret {
  id: string;
  userId: string;
  description: string;
  totalShares: number;
  threshold: number;
  verificationHash: string;
  createdAt: Date;
  checkInInterval: number; // in days
  lastCheckIn: Date;
  encryptionAlgorithm?: EncryptionAlgorithm; // Tracks which algorithm was used
}

export interface User {
  id: string;
  email: string;
  createdAt: Date;
}
