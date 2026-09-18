export type EncryptionAlgorithm = 'AES-GCM' | 'ML-KEM-768' | 'ML-KEM-1024';

export interface EncryptionResult {
  encrypted: string;
  key: string;
  algorithm: EncryptionAlgorithm;
  mlkemCiphertext?: string; // Only for ML-KEM algorithms
}

export interface SecretShare {
  index: number;
  share: string;
  qrCode: string;
}

export interface SharePair {
  index: number;
  secretShare: string;
  keyShare: string;
  combinedShare: string;
  qrCode: string;
  algorithm?: EncryptionAlgorithm; // Track encryption algorithm used
  mlkemCiphertext?: string; // Store ML-KEM ciphertext for quantum-resistant decryption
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
  mlkemCiphertext?: string; // Stores ML-KEM ciphertext for quantum-resistant decryption
}

export interface User {
  id: string;
  email: string;
  createdAt: Date;
}

