import { supabase } from '../config/supabase';

/**
 * Service for interacting with Cloudflare R2 Storage
 * R2 is S3-compatible storage with zero egress fees
 *
 * Benefits over S3:
 * - Zero egress fees (S3 charges $0.09/GB for downloads)
 * - ~40% cheaper storage ($0.015/GB/month vs $0.023/GB/month)
 * - S3-compatible API (easy migration)
 * - Global edge network via Cloudflare
 *
 * Features:
 * - File upload via backend API (server-side)
 * - Signed URLs for secure downloads
 * - File encryption before upload
 * - Metadata tracking
 */
export class CloudflareR2Service {
  /**
   * Uploads a file to Cloudflare R2 via backend API
   * The backend handles R2 credentials and signing
   *
   * @param file - The file to upload (should already be encrypted)
   * @param metadata - Optional metadata to attach
   * @returns Object containing file key and URL
   */
  public async uploadFile(
    file: File,
    metadata?: { [key: string]: string }
  ): Promise<{
    key: string;
    url: string;
    size: number;
    contentType: string;
  }> {
    try {
      // Get auth session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('User not authenticated. Please sign in to upload files.');
      }

      // Convert file to base64
      const fileBuffer = await file.arrayBuffer();
      const base64Data = btoa(
        new Uint8Array(fileBuffer).reduce(
          (data, byte) => data + String.fromCharCode(byte),
          ''
        )
      );

      // Call backend API
      const response = await fetch('/api/upload-to-r2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          fileData: base64Data,
          fileName: file.name,
          fileType: file.type,
          metadata,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.message || 'Upload failed');
      }

      const result = await response.json();

      console.log(`Successfully uploaded to Cloudflare R2: ${result.key}`);

      return {
        key: result.key,
        url: result.url,
        size: file.size,
        contentType: file.type,
      };

    } catch (error) {
      console.error('Cloudflare R2 upload error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to upload to Cloudflare R2: ${error.message}`
          : 'Failed to upload to Cloudflare R2'
      );
    }
  }

  /**
   * Uploads multiple files in parallel
   *
   * @param files - Array of files to upload
   * @param onProgress - Optional progress callback
   * @returns Array of upload results
   */
  public async uploadMultipleFiles(
    files: File[],
    onProgress?: (uploaded: number, total: number) => void
  ): Promise<Array<{
    key: string;
    url: string;
    size: number;
    contentType: string;
    fileName: string;
  }>> {
    const results: Array<{
      key: string;
      url: string;
      size: number;
      contentType: string;
      fileName: string;
    }> = [];

    let uploaded = 0;

    for (const file of files) {
      try {
        const result = await this.uploadFile(file);
        results.push({
          ...result,
          fileName: file.name,
        });
        uploaded++;
        onProgress?.(uploaded, files.length);
      } catch (error) {
        console.error(`Failed to upload ${file.name}:`, error);
        throw error;
      }
    }

    return results;
  }

  /**
   * Gets a signed URL for secure file download from R2
   * The URL is generated server-side to keep credentials secure
   *
   * @param fileKey - The R2 object key
   * @param expiresIn - How long the URL should be valid (in seconds, default: 1 hour)
   * @returns Signed URL for downloading the file
   */
  public async getSignedUrl(fileKey: string, expiresIn: number = 3600): Promise<string> {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('User not authenticated');
      }

      const response = await fetch('/api/r2-signed-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          fileKey,
          expiresIn,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate signed URL');
      }

      const result = await response.json();
      return result.signedUrl;

    } catch (error) {
      console.error('Error generating R2 signed URL:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to generate signed URL: ${error.message}`
          : 'Failed to generate signed URL'
      );
    }
  }

  /**
   * Downloads a file from R2 using its key
   *
   * @param fileKey - The R2 object key
   * @returns The file data as a Blob
   */
  public async downloadFile(fileKey: string): Promise<Blob> {
    try {
      // Get signed URL
      const signedUrl = await this.getSignedUrl(fileKey);

      // Download file
      const response = await fetch(signedUrl);

      if (!response.ok) {
        throw new Error(`Download failed with status ${response.status}`);
      }

      return await response.blob();

    } catch (error) {
      console.error('R2 download error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to download from R2: ${error.message}`
          : 'Failed to download from R2'
      );
    }
  }

  /**
   * Deletes a file from R2
   *
   * @param fileKey - The R2 object key to delete
   */
  public async deleteFile(fileKey: string): Promise<void> {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('User not authenticated');
      }

      const response = await fetch('/api/r2-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          fileKey,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete file');
      }

    } catch (error) {
      console.error('R2 delete error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to delete from R2: ${error.message}`
          : 'Failed to delete from R2'
      );
    }
  }

  /**
   * Validates an R2 object key format
   *
   * @param key - The key to validate
   * @returns Whether the key is valid
   */
  public isValidKey(key: string): boolean {
    // R2 keys should not start with / and should not contain ../
    return !key.startsWith('/') && !key.includes('../') && key.length > 0;
  }

  /**
   * Gets the public URL for an R2 file (if bucket has public access)
   * Note: For private buckets, use getSignedUrl instead
   *
   * @param fileKey - The R2 object key
   * @param customDomain - Optional custom domain (e.g., files.example.com)
   * @returns The public URL
   */
  public getPublicUrl(fileKey: string, customDomain?: string): string {
    if (customDomain) {
      return `https://${customDomain}/${fileKey}`;
    }
    // Default R2 public URL pattern (if configured)
    const accountId = process.env.VITE_R2_ACCOUNT_ID;
    const bucketName = process.env.VITE_R2_BUCKET_NAME;

    if (accountId && bucketName) {
      return `https://${bucketName}.${accountId}.r2.cloudflarestorage.com/${fileKey}`;
    }

    throw new Error('R2 configuration missing or custom domain required');
  }
}
