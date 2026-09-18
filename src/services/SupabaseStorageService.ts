import { supabase } from '../config/supabase';

/** Ten years, in seconds. Signed URLs stored inside a beacon must outlive the owner. */
const LONG_LIVED_SIGNED_URL_SECONDS = 10 * 365 * 24 * 60 * 60;

export interface SupabaseUploadResult {
  path: string;
  /** Long-lived signed URL that beneficiaries can use without an account. Only ever yields ciphertext. */
  downloadUrl: string;
  size: number;
  contentType: string;
}

/**
 * Supabase Storage backend. The bucket (lightkpr-files, private) and its object policies
 * are created by supabase/migrations/014_authorization_hardening.sql; users may only touch
 * objects under their own user-id folder.
 */
export class SupabaseStorageService {
  private readonly BUCKET_NAME = 'lightkpr-files';

  /** Uploads encrypted bytes under `<userId>/<random>/<name>`. */
  public async uploadBytes(bytes: Uint8Array, fileName: string, contentType = 'application/octet-stream'): Promise<SupabaseUploadResult> {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session) {
      throw new Error('User not authenticated. Please sign in to upload files.');
    }
    const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 150) || 'file';
    const filePath = `${session.user.id}/${crypto.randomUUID()}/${sanitized}`;

    const { data, error } = await supabase.storage.from(this.BUCKET_NAME).upload(filePath, bytes, {
      cacheControl: '3600',
      upsert: false,
      contentType,
    });
    if (error) {
      throw new Error(`Failed to upload to Supabase Storage: ${error.message}`);
    }

    const downloadUrl = await this.getSignedUrl(data.path, LONG_LIVED_SIGNED_URL_SECONDS);
    return { path: data.path, downloadUrl, size: bytes.byteLength, contentType };
  }

  /** Downloads a file as its owner. */
  public async downloadFile(filePath: string): Promise<Blob> {
    const { data, error } = await supabase.storage.from(this.BUCKET_NAME).download(filePath);
    if (error) {
      throw new Error(`Failed to download from Supabase Storage: ${error.message}`);
    }
    return data;
  }

  public async getSignedUrl(filePath: string, expiresIn = 3600): Promise<string> {
    const { data, error } = await supabase.storage.from(this.BUCKET_NAME).createSignedUrl(filePath, expiresIn);
    if (error || !data) {
      throw new Error('Failed to generate download URL');
    }
    return data.signedUrl;
  }

  public async deleteFile(filePath: string): Promise<void> {
    const { error } = await supabase.storage.from(this.BUCKET_NAME).remove([filePath]);
    if (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  public async deleteMultipleFiles(filePaths: string[]): Promise<void> {
    const { error } = await supabase.storage.from(this.BUCKET_NAME).remove(filePaths);
    if (error) {
      throw new Error(`Failed to delete files: ${error.message}`);
    }
  }

  public async listFiles(path: string) {
    const { data, error } = await supabase.storage.from(this.BUCKET_NAME).list(path);
    if (error) {
      throw new Error(`Failed to list files: ${error.message}`);
    }
    return data || [];
  }

  public isValidPath(path: string): boolean {
    return !path.includes('..') && !path.startsWith('/');
  }

  public getBucketName(): string {
    return this.BUCKET_NAME;
  }
}
