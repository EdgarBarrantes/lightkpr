import { supabase } from '../config/supabase';

export interface R2UploadResult {
  key: string;
  /** Capability URL (relative) that returns the stored bytes without a login. */
  downloadUrl: string;
  size: number;
  contentType: string;
}

/**
 * Cloudflare R2 storage. The browser never sees R2 credentials: it asks the API for a
 * presigned PUT URL and uploads the (already encrypted) bytes directly.
 */
export class CloudflareR2Service {
  private async authHeaders(): Promise<Record<string, string>> {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session) {
      throw new Error('User not authenticated. Please sign in to upload files.');
    }
    return { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' };
  }

  /** Uploads encrypted bytes and returns the object key plus a download reference. */
  public async uploadBytes(bytes: Uint8Array, fileName: string, contentType = 'application/octet-stream'): Promise<R2UploadResult> {
    const response = await fetch('/api/r2-upload-url', {
      method: 'POST',
      headers: await this.authHeaders(),
      body: JSON.stringify({ fileName, fileType: contentType, size: bytes.byteLength }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Failed to prepare upload');
    }

    const put = await fetch(data.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: bytes,
    });
    if (!put.ok) {
      throw new Error(`Upload to Cloudflare R2 failed with status ${put.status}`);
    }

    // The server verifies the stored size against the plan and discards oversize objects.
    const finalize = await fetch('/api/r2-finalize', {
      method: 'POST',
      headers: await this.authHeaders(),
      body: JSON.stringify({ key: data.key }),
    });
    const finalized = await finalize.json().catch(() => ({}));
    if (!finalize.ok) {
      throw new Error(finalized.error || 'Upload could not be verified');
    }

    return { key: data.key, downloadUrl: finalized.downloadUrl ?? data.downloadUrl, size: finalized.size ?? bytes.byteLength, contentType };
  }

  /** Downloads bytes using the capability URL stored in the beacon (no login required). */
  public async downloadFile(reference: string): Promise<Blob> {
    const url = reference.startsWith('/api/') || reference.startsWith('http') ? reference : `/api/r2-download?key=${encodeURIComponent(reference)}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }
    return response.blob();
  }

  /** Owner-only signed URL for a file the current user uploaded. */
  public async getSignedUrl(fileKey: string, expiresIn = 3600): Promise<string> {
    const response = await fetch('/api/r2-signed-url', {
      method: 'POST',
      headers: await this.authHeaders(),
      body: JSON.stringify({ fileKey, expiresIn }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Failed to generate signed URL');
    }
    return data.signedUrl;
  }

  public async deleteFile(fileKey: string): Promise<void> {
    const response = await fetch('/api/r2-delete', {
      method: 'POST',
      headers: await this.authHeaders(),
      body: JSON.stringify({ fileKey }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to delete file');
    }
  }

  public isValidKey(key: string): boolean {
    return !key.startsWith('/') && !key.includes('../') && key.length > 0;
  }
}
