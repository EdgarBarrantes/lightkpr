-- Migration: Add quantum-resistant encryption support
-- This migration adds support for ML-KEM (quantum-resistant) encryption algorithms

-- Add encryption_algorithm column to track which algorithm was used
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS encryption_algorithm VARCHAR(50) DEFAULT 'AES-GCM' NOT NULL;

-- Add mlkem_ciphertext column to store ML-KEM ciphertext for quantum-resistant decryption
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS mlkem_ciphertext TEXT;

-- Update existing records to have the default algorithm
UPDATE secrets SET encryption_algorithm = 'AES-GCM' WHERE encryption_algorithm IS NULL;

-- Create index on encryption_algorithm for faster queries
CREATE INDEX IF NOT EXISTS idx_secrets_encryption_algorithm ON secrets(encryption_algorithm);

-- Comment on new columns
COMMENT ON COLUMN secrets.encryption_algorithm IS 'Encryption algorithm used: AES-GCM (standard), ML-KEM-768 (quantum-resistant), or ML-KEM-1024 (quantum-resistant high security)';
COMMENT ON COLUMN secrets.mlkem_ciphertext IS 'ML-KEM ciphertext for quantum-resistant decryption (only used when encryption_algorithm is ML-KEM-768 or ML-KEM-1024)';
