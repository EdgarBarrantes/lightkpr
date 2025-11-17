-- Migration: Fix Schema Mismatch (App-Breaking Issue #1)
-- Date: 2025-11-17
-- Description: Adds missing columns that the application code expects but don't exist in the database
-- This fixes the CreateSecret component which tries to insert storage_types and has_files

-- Add storage_types column (array of text to store selected storage options)
ALTER TABLE secrets
ADD COLUMN IF NOT EXISTS storage_types text[] DEFAULT '{}';

-- Add has_files column (boolean to indicate if files are attached)
ALTER TABLE secrets
ADD COLUMN IF NOT EXISTS has_files boolean DEFAULT false;

-- Add index for filtering secrets with files
CREATE INDEX IF NOT EXISTS idx_secrets_has_files ON secrets(has_files);

-- Add comments for documentation
COMMENT ON COLUMN secrets.storage_types IS 'Array of storage type IDs (self-hosted, arweave, s3)';
COMMENT ON COLUMN secrets.has_files IS 'Indicates if this secret has file attachments';
