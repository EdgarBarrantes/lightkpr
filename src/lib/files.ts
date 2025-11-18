import { supabase } from '../config/supabase';

/**
 * File metadata types
 */
export interface SecretFile {
  id: string;
  secret_id: string;
  user_id: string;
  file_name: string;
  file_size: number;
  content_type: string;
  storage_type: 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';
  storage_path: string;
  is_encrypted: boolean;
  encryption_key_id?: string;
  description?: string;
  file_hash?: string;
  mime_type?: string;
  upload_date: string;
  last_accessed_at?: string;
  access_count: number;
  is_deleted: boolean;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ContactDocument {
  id: string;
  contact_id: string;
  user_id: string;
  file_name: string;
  file_size: number;
  content_type: string;
  storage_type: 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';
  storage_path: string;
  is_encrypted: boolean;
  document_type?: 'identity' | 'proof_of_relationship' | 'legal' | 'instructions' | 'other';
  description?: string;
  file_hash?: string;
  upload_date: string;
  last_accessed_at?: string;
  access_count: number;
  is_deleted: boolean;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface UserDocument {
  id: string;
  user_id: string;
  file_name: string;
  file_size: number;
  content_type: string;
  storage_type: 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';
  storage_path: string;
  is_encrypted: boolean;
  document_type?: 'profile_photo' | 'will' | 'emergency_card' | 'backup' | 'other';
  description?: string;
  file_hash?: string;
  upload_date: string;
  last_accessed_at?: string;
  access_count: number;
  is_active: boolean;
  is_deleted: boolean;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface StorageUsage {
  id: string;
  user_id: string;
  total_bytes: number;
  supabase_bytes: number;
  r2_bytes: number;
  arweave_bytes: number;
  enterprise_bytes: number;
  total_files: number;
  quota_limit_bytes?: number;
  last_calculated_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * ============================================================================
 * SECRET FILES
 * ============================================================================
 */

/**
 * Save secret file metadata to database
 */
export async function saveSecretFile(params: {
  secret_id: string;
  file_name: string;
  file_size: number;
  content_type: string;
  storage_type: 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';
  storage_path: string;
  is_encrypted?: boolean;
  description?: string;
  file_hash?: string;
}): Promise<SecretFile> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('secret_files')
    .insert({
      user_id: user.id,
      ...params,
      is_encrypted: params.is_encrypted ?? true,
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving secret file:', error);
    throw new Error(`Failed to save file metadata: ${error.message}`);
  }

  return data;
}

/**
 * Get files for a secret
 */
export async function getSecretFiles(secretId: string): Promise<SecretFile[]> {
  const { data, error } = await supabase
    .from('secret_files')
    .select('*')
    .eq('secret_id', secretId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching secret files:', error);
    throw new Error(`Failed to fetch files: ${error.message}`);
  }

  return data || [];
}

/**
 * Delete a secret file (soft delete)
 */
export async function deleteSecretFile(fileId: string): Promise<void> {
  const { error } = await supabase
    .from('secret_files')
    .update({
      is_deleted: true,
      deleted_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    console.error('Error deleting secret file:', error);
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}

/**
 * Increment file access count
 */
export async function incrementFileAccess(fileId: string): Promise<void> {
  const { error } = await supabase.rpc('increment_file_access', {
    p_table_name: 'secret_files',
    p_file_id: fileId,
  });

  if (error) {
    console.error('Error incrementing file access:', error);
    // Don't throw - this is not critical
  }
}

/**
 * ============================================================================
 * CONTACT DOCUMENTS
 * ============================================================================
 */

/**
 * Save contact document metadata to database
 */
export async function saveContactDocument(params: {
  contact_id: string;
  file_name: string;
  file_size: number;
  content_type: string;
  storage_type: 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';
  storage_path: string;
  is_encrypted?: boolean;
  document_type?: 'identity' | 'proof_of_relationship' | 'legal' | 'instructions' | 'other';
  description?: string;
  file_hash?: string;
}): Promise<ContactDocument> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('contact_documents')
    .insert({
      user_id: user.id,
      ...params,
      is_encrypted: params.is_encrypted ?? true,
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving contact document:', error);
    throw new Error(`Failed to save document metadata: ${error.message}`);
  }

  return data;
}

/**
 * Get documents for a contact
 */
export async function getContactDocuments(contactId: string): Promise<ContactDocument[]> {
  const { data, error } = await supabase
    .from('contact_documents')
    .select('*')
    .eq('contact_id', contactId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching contact documents:', error);
    throw new Error(`Failed to fetch documents: ${error.message}`);
  }

  return data || [];
}

/**
 * ============================================================================
 * USER DOCUMENTS
 * ============================================================================
 */

/**
 * Save user document metadata to database
 */
export async function saveUserDocument(params: {
  file_name: string;
  file_size: number;
  content_type: string;
  storage_type: 'self' | 'arweave' | 'supabase' | 'r2' | 'enterprise';
  storage_path: string;
  is_encrypted?: boolean;
  document_type?: 'profile_photo' | 'will' | 'emergency_card' | 'backup' | 'other';
  description?: string;
  file_hash?: string;
}): Promise<UserDocument> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('user_documents')
    .insert({
      user_id: user.id,
      ...params,
      is_encrypted: params.is_encrypted ?? true,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving user document:', error);
    throw new Error(`Failed to save document metadata: ${error.message}`);
  }

  return data;
}

/**
 * Get all user documents
 */
export async function getUserDocuments(): Promise<UserDocument[]> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('user_documents')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user documents:', error);
    throw new Error(`Failed to fetch documents: ${error.message}`);
  }

  return data || [];
}

/**
 * ============================================================================
 * STORAGE USAGE
 * ============================================================================
 */

/**
 * Get storage usage for current user
 */
export async function getStorageUsage(): Promise<StorageUsage | null> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('storage_usage')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No row found - user hasn't uploaded any files yet
      return null;
    }
    console.error('Error fetching storage usage:', error);
    throw new Error(`Failed to fetch storage usage: ${error.message}`);
  }

  return data;
}

/**
 * Update storage usage for current user
 */
export async function updateStorageUsage(): Promise<void> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('User not authenticated');
  }

  const { error } = await supabase.rpc('update_storage_usage', {
    p_user_id: user.id,
  });

  if (error) {
    console.error('Error updating storage usage:', error);
    throw new Error(`Failed to update storage usage: ${error.message}`);
  }
}

/**
 * Format bytes to human-readable size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Calculate SHA-256 hash of a file
 */
export async function calculateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}
