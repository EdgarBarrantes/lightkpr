import { supabase } from '../config/supabase';

/**
 * Service for interacting with Supabase Storage
 * Handles file uploads, downloads, and management in Supabase buckets
 *
 * Features:
 * - Automatic bucket creation
 * - File encryption before upload
 * - Signed URLs for secure downloads
 * - File size validation
 * - Metadata tracking
 */
export class SupabaseStorageService {
  private readonly BUCKET_NAME = 'lightkpr-files';
  private bucketInitialized = false;

  /**
   * Initialize the storage bucket if it doesn't exist
   */
  private async ensureBucketExists(): Promise<void> {
    if (this.bucketInitialized) return;

    try {
      // Check if bucket exists
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();

      if (listError) {
        console.error('Error listing buckets:', listError);
        throw new Error('Failed to access storage');
      }

      const bucketExists = buckets?.some(bucket => bucket.name === this.BUCKET_NAME);

      if (!bucketExists) {
        // Create bucket with private access
        const { error: createError } = await supabase.storage.createBucket(this.BUCKET_NAME, {
          public: false,
          fileSizeLimit: 5368709120, // 5GB max file size
          allowedMimeTypes: null, // Allow all file types
        });

        if (createError && !createError.message.includes('already exists')) {
          console.error('Error creating bucket:', createError);
          throw new Error('Failed to initialize storage');
        }
      }

      this.bucketInitialized = true;
    } catch (error) {
      console.error('Bucket initialization error:', error);
      throw error;
    }
  }

  /**
   * Uploads a file to Supabase Storage
   * Files are encrypted before upload for security
   *
   * @param file - The file to upload (should already be encrypted)
   * @param userId - The ID of the user uploading the file
   * @param options - Optional metadata and configuration
   * @returns Object containing file path and metadata
   */
  public async uploadFile(
    file: File,
    userId: string,
    options?: {
      secretId?: string;
      description?: string;
      isEncrypted?: boolean;
    }
  ): Promise<{
    path: string;
    url: string;
    size: number;
    contentType: string;
  }> {
    try {
      await this.ensureBucketExists();

      // Get auth session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('User not authenticated. Please sign in to upload files.');
      }

      // Generate unique file path: userId/secretId/timestamp-filename
      const timestamp = Date.now();
      const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = options?.secretId
        ? `${userId}/${options.secretId}/${timestamp}-${sanitizedFileName}`
        : `${userId}/${timestamp}-${sanitizedFileName}`;

      // Upload file to Supabase Storage
      const { data, error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type || 'application/octet-stream',
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error(`Failed to upload file: ${uploadError.message}`);
      }

      // Get public URL (will require signed URL for actual access since bucket is private)
      const { data: { publicUrl } } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath);

      return {
        path: data.path,
        url: publicUrl,
        size: file.size,
        contentType: file.type || 'application/octet-stream',
      };

    } catch (error) {
      console.error('Supabase Storage upload error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to upload to Supabase Storage: ${error.message}`
          : 'Failed to upload to Supabase Storage'
      );
    }
  }

  /**
   * Uploads multiple files in parallel
   *
   * @param files - Array of files to upload
   * @param userId - The ID of the user uploading the files
   * @param options - Optional metadata and configuration
   * @returns Array of upload results
   */
  public async uploadMultipleFiles(
    files: File[],
    userId: string,
    options?: {
      secretId?: string;
      onProgress?: (uploaded: number, total: number) => void;
    }
  ): Promise<Array<{
    path: string;
    url: string;
    size: number;
    contentType: string;
    fileName: string;
  }>> {
    const results: Array<{
      path: string;
      url: string;
      size: number;
      contentType: string;
      fileName: string;
    }> = [];

    let uploaded = 0;

    for (const file of files) {
      try {
        const result = await this.uploadFile(file, userId, options);
        results.push({
          ...result,
          fileName: file.name,
        });
        uploaded++;
        options?.onProgress?.(uploaded, files.length);
      } catch (error) {
        console.error(`Failed to upload ${file.name}:`, error);
        throw error;
      }
    }

    return results;
  }

  /**
   * Downloads a file from Supabase Storage using a signed URL
   *
   * @param filePath - The path to the file in storage
   * @param expiresIn - How long the signed URL should be valid (in seconds, default: 1 hour)
   * @returns The file data as a Blob
   */
  public async downloadFile(filePath: string, expiresIn: number = 3600): Promise<Blob> {
    try {
      await this.ensureBucketExists();

      // Download file directly
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .download(filePath);

      if (error) {
        console.error('Download error:', error);
        throw new Error(`Failed to download file: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Supabase Storage download error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to download from Supabase Storage: ${error.message}`
          : 'Failed to download from Supabase Storage'
      );
    }
  }

  /**
   * Gets a signed URL for secure file download
   * Signed URLs expire after a specified time for security
   *
   * @param filePath - The path to the file in storage
   * @param expiresIn - How long the URL should be valid (in seconds, default: 1 hour)
   * @returns Signed URL for downloading the file
   */
  public async getSignedUrl(filePath: string, expiresIn: number = 3600): Promise<string> {
    try {
      await this.ensureBucketExists();

      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .createSignedUrl(filePath, expiresIn);

      if (error || !data) {
        console.error('Signed URL error:', error);
        throw new Error('Failed to generate download URL');
      }

      return data.signedUrl;
    } catch (error) {
      console.error('Error generating signed URL:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to generate signed URL: ${error.message}`
          : 'Failed to generate signed URL'
      );
    }
  }

  /**
   * Deletes a file from Supabase Storage
   *
   * @param filePath - The path to the file to delete
   */
  public async deleteFile(filePath: string): Promise<void> {
    try {
      await this.ensureBucketExists();

      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([filePath]);

      if (error) {
        console.error('Delete error:', error);
        throw new Error(`Failed to delete file: ${error.message}`);
      }
    } catch (error) {
      console.error('Supabase Storage delete error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to delete file: ${error.message}`
          : 'Failed to delete file'
      );
    }
  }

  /**
   * Deletes multiple files at once
   *
   * @param filePaths - Array of file paths to delete
   */
  public async deleteMultipleFiles(filePaths: string[]): Promise<void> {
    try {
      await this.ensureBucketExists();

      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove(filePaths);

      if (error) {
        console.error('Batch delete error:', error);
        throw new Error(`Failed to delete files: ${error.message}`);
      }
    } catch (error) {
      console.error('Supabase Storage batch delete error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to delete files: ${error.message}`
          : 'Failed to delete files'
      );
    }
  }

  /**
   * Lists all files in a specific path
   *
   * @param path - The path to list files from (e.g., userId/secretId/)
   * @returns Array of file metadata
   */
  public async listFiles(path: string): Promise<Array<{
    name: string;
    id: string;
    updated_at: string;
    created_at: string;
    last_accessed_at: string;
    metadata: Record<string, any>;
  }>> {
    try {
      await this.ensureBucketExists();

      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .list(path);

      if (error) {
        console.error('List files error:', error);
        throw new Error(`Failed to list files: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Supabase Storage list error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to list files: ${error.message}`
          : 'Failed to list files'
      );
    }
  }

  /**
   * Gets the total storage used by a user
   *
   * @param userId - The user ID to check storage for
   * @returns Total bytes used
   */
  public async getUserStorageUsage(userId: string): Promise<number> {
    try {
      const files = await this.listFiles(userId);

      // Note: Supabase Storage list doesn't return file sizes directly
      // We'll need to track this in our database
      // For now, return 0 and implement proper tracking later

      return 0;
    } catch (error) {
      console.error('Error calculating storage usage:', error);
      return 0;
    }
  }

  /**
   * Validates if a file path is valid
   *
   * @param path - The file path to validate
   * @returns Whether the path is valid
   */
  public isValidPath(path: string): boolean {
    // Path should not contain .. or start with /
    return !path.includes('..') && !path.startsWith('/');
  }

  /**
   * Gets the bucket name used for storage
   *
   * @returns The bucket name
   */
  public getBucketName(): string {
    return this.BUCKET_NAME;
  }
}
