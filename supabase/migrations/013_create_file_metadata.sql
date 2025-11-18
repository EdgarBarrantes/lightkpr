-- Migration: Create file metadata tracking system
-- Description: Adds comprehensive file tracking for secrets, contacts, and user documents
-- Created: 2025-11-18

-- ============================================================================
-- SECRET FILES TABLE
-- ============================================================================
-- Tracks files attached to secrets with full metadata
CREATE TABLE IF NOT EXISTS secret_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_id UUID NOT NULL REFERENCES secrets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- File information
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL, -- Size in bytes
  content_type TEXT NOT NULL,

  -- Storage information
  storage_type TEXT NOT NULL CHECK (storage_type IN ('self', 'arweave', 'supabase', 'r2', 'enterprise')),
  storage_path TEXT NOT NULL, -- Path in storage (URL for self/arweave, path for supabase/enterprise)
  is_encrypted BOOLEAN NOT NULL DEFAULT true,
  encryption_key_id TEXT, -- Reference to encryption key if using separate key management

  -- Metadata
  description TEXT,
  file_hash TEXT, -- SHA-256 hash for integrity verification
  mime_type TEXT,

  -- Access tracking
  upload_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ,
  access_count INTEGER NOT NULL DEFAULT 0,

  -- Status
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_secret_files_secret_id ON secret_files(secret_id);
CREATE INDEX IF NOT EXISTS idx_secret_files_user_id ON secret_files(user_id);
CREATE INDEX IF NOT EXISTS idx_secret_files_storage_type ON secret_files(storage_type);
CREATE INDEX IF NOT EXISTS idx_secret_files_created_at ON secret_files(created_at DESC);

-- Row Level Security
ALTER TABLE secret_files ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own secret files
CREATE POLICY "Users can view own secret files"
  ON secret_files
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own secret files
CREATE POLICY "Users can insert own secret files"
  ON secret_files
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own secret files
CREATE POLICY "Users can update own secret files"
  ON secret_files
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy: Users can delete their own secret files
CREATE POLICY "Users can delete own secret files"
  ON secret_files
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- CONTACT DOCUMENTS TABLE
-- ============================================================================
-- Tracks documents attached to contacts/beneficiaries
CREATE TABLE IF NOT EXISTS contact_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- File information
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  content_type TEXT NOT NULL,

  -- Storage information
  storage_type TEXT NOT NULL CHECK (storage_type IN ('self', 'arweave', 'supabase', 'r2', 'enterprise')),
  storage_path TEXT NOT NULL,
  is_encrypted BOOLEAN NOT NULL DEFAULT true,

  -- Document categorization
  document_type TEXT CHECK (document_type IN ('identity', 'proof_of_relationship', 'legal', 'instructions', 'other')),
  description TEXT,

  -- Metadata
  file_hash TEXT,

  -- Access tracking
  upload_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ,
  access_count INTEGER NOT NULL DEFAULT 0,

  -- Status
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_contact_documents_contact_id ON contact_documents(contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_documents_user_id ON contact_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_contact_documents_document_type ON contact_documents(document_type);

-- Row Level Security
ALTER TABLE contact_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own contact documents"
  ON contact_documents
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contact documents"
  ON contact_documents
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own contact documents"
  ON contact_documents
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own contact documents"
  ON contact_documents
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- USER DOCUMENTS TABLE
-- ============================================================================
-- Tracks general documents attached to user profiles
CREATE TABLE IF NOT EXISTS user_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- File information
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  content_type TEXT NOT NULL,

  -- Storage information
  storage_type TEXT NOT NULL CHECK (storage_type IN ('self', 'arweave', 'supabase', 'r2', 'enterprise')),
  storage_path TEXT NOT NULL,
  is_encrypted BOOLEAN NOT NULL DEFAULT true,

  -- Document categorization
  document_type TEXT CHECK (document_type IN ('profile_photo', 'will', 'emergency_card', 'backup', 'other')),
  description TEXT,

  -- Metadata
  file_hash TEXT,

  -- Access tracking
  upload_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ,
  access_count INTEGER NOT NULL DEFAULT 0,

  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_documents_user_id ON user_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_user_documents_document_type ON user_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_user_documents_is_active ON user_documents(is_active);

-- Row Level Security
ALTER TABLE user_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own documents"
  ON user_documents
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own documents"
  ON user_documents
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own documents"
  ON user_documents
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own documents"
  ON user_documents
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- STORAGE USAGE TRACKING
-- ============================================================================
-- Tracks storage usage per user for quota management
CREATE TABLE IF NOT EXISTS storage_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Usage by storage type (bytes)
  total_bytes BIGINT NOT NULL DEFAULT 0,
  supabase_bytes BIGINT NOT NULL DEFAULT 0,
  r2_bytes BIGINT NOT NULL DEFAULT 0,
  arweave_bytes BIGINT NOT NULL DEFAULT 0,
  enterprise_bytes BIGINT NOT NULL DEFAULT 0,

  -- File counts
  total_files INTEGER NOT NULL DEFAULT 0,

  -- Quota limits (null = unlimited)
  quota_limit_bytes BIGINT,

  -- Timestamps
  last_calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_storage_usage_user_id ON storage_usage(user_id);

-- Row Level Security
ALTER TABLE storage_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own storage usage"
  ON storage_usage
  FOR SELECT
  USING (auth.uid() = user_id);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update storage usage for a user
CREATE OR REPLACE FUNCTION update_storage_usage(p_user_id UUID)
RETURNS void AS $$
DECLARE
  v_total_bytes BIGINT;
  v_supabase_bytes BIGINT;
  v_r2_bytes BIGINT;
  v_arweave_bytes BIGINT;
  v_enterprise_bytes BIGINT;
  v_total_files INTEGER;
BEGIN
  -- Calculate totals from all file tables
  SELECT
    COALESCE(SUM(file_size), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'supabase' THEN file_size ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'r2' THEN file_size ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'arweave' THEN file_size ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'enterprise' THEN file_size ELSE 0 END), 0),
    COUNT(*)
  INTO v_total_bytes, v_supabase_bytes, v_r2_bytes, v_arweave_bytes, v_enterprise_bytes, v_total_files
  FROM (
    SELECT file_size, storage_type FROM secret_files WHERE user_id = p_user_id AND NOT is_deleted
    UNION ALL
    SELECT file_size, storage_type FROM contact_documents WHERE user_id = p_user_id AND NOT is_deleted
    UNION ALL
    SELECT file_size, storage_type FROM user_documents WHERE user_id = p_user_id AND NOT is_deleted
  ) all_files;

  -- Upsert storage usage
  INSERT INTO storage_usage (
    user_id,
    total_bytes,
    supabase_bytes,
    r2_bytes,
    arweave_bytes,
    enterprise_bytes,
    total_files,
    last_calculated_at,
    updated_at
  ) VALUES (
    p_user_id,
    v_total_bytes,
    v_supabase_bytes,
    v_r2_bytes,
    v_arweave_bytes,
    v_enterprise_bytes,
    v_total_files,
    now(),
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    total_bytes = EXCLUDED.total_bytes,
    supabase_bytes = EXCLUDED.supabase_bytes,
    r2_bytes = EXCLUDED.r2_bytes,
    arweave_bytes = EXCLUDED.arweave_bytes,
    enterprise_bytes = EXCLUDED.enterprise_bytes,
    total_files = EXCLUDED.total_files,
    last_calculated_at = now(),
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment file access count
CREATE OR REPLACE FUNCTION increment_file_access(
  p_table_name TEXT,
  p_file_id UUID
)
RETURNS void AS $$
BEGIN
  CASE p_table_name
    WHEN 'secret_files' THEN
      UPDATE secret_files
      SET access_count = access_count + 1,
          last_accessed_at = now(),
          updated_at = now()
      WHERE id = p_file_id;
    WHEN 'contact_documents' THEN
      UPDATE contact_documents
      SET access_count = access_count + 1,
          last_accessed_at = now(),
          updated_at = now()
      WHERE id = p_file_id;
    WHEN 'user_documents' THEN
      UPDATE user_documents
      SET access_count = access_count + 1,
          last_accessed_at = now(),
          updated_at = now()
      WHERE id = p_file_id;
  END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to update storage usage when files are added/removed/modified
CREATE OR REPLACE FUNCTION trigger_update_storage_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'DELETE') THEN
    PERFORM update_storage_usage(OLD.user_id);
    RETURN OLD;
  ELSIF (TG_OP = 'UPDATE') THEN
    PERFORM update_storage_usage(NEW.user_id);
    RETURN NEW;
  ELSIF (TG_OP = 'INSERT') THEN
    PERFORM update_storage_usage(NEW.user_id);
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all file tables
CREATE TRIGGER secret_files_storage_usage_trigger
  AFTER INSERT OR UPDATE OR DELETE ON secret_files
  FOR EACH ROW EXECUTE FUNCTION trigger_update_storage_usage();

CREATE TRIGGER contact_documents_storage_usage_trigger
  AFTER INSERT OR UPDATE OR DELETE ON contact_documents
  FOR EACH ROW EXECUTE FUNCTION trigger_update_storage_usage();

CREATE TRIGGER user_documents_storage_usage_trigger
  AFTER INSERT OR UPDATE OR DELETE ON user_documents
  FOR EACH ROW EXECUTE FUNCTION trigger_update_storage_usage();

-- Update timestamps trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER secret_files_updated_at
  BEFORE UPDATE ON secret_files
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER contact_documents_updated_at
  BEFORE UPDATE ON contact_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER user_documents_updated_at
  BEFORE UPDATE ON user_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER storage_usage_updated_at
  BEFORE UPDATE ON storage_usage
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE secret_files IS 'Stores metadata for files attached to secrets';
COMMENT ON TABLE contact_documents IS 'Stores metadata for documents attached to contacts/beneficiaries';
COMMENT ON TABLE user_documents IS 'Stores metadata for general user documents';
COMMENT ON TABLE storage_usage IS 'Tracks storage usage per user for quota management';

COMMENT ON FUNCTION update_storage_usage IS 'Recalculates and updates storage usage for a user';
COMMENT ON FUNCTION increment_file_access IS 'Increments access count for a file';
