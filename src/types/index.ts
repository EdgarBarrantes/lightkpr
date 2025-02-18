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
}

export interface User {
  id: string;
  email: string;
  createdAt: Date;
}

