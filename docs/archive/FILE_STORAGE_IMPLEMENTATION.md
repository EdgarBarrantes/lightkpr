# File Storage Implementation Guide

## Overview

LightKPR now supports multiple file storage backends with comprehensive metadata tracking, encryption, and secure download capabilities.

## Storage Backends

### 1. **Supabase Storage** ✅ NEW
- **Cost:** Free (1GB) then ~$0.021/GB/month
- **Features:**
  - Automatic bucket creation
  - Private bucket with Row Level Security
  - Signed URLs for secure downloads
  - Up to 5GB file size limit
  - Perfect for encrypted files
- **Best for:** General use, cost-effective cloud storage

### 2. **Arweave** ✅ EXISTING
- **Cost:** One-time payment based on file size
- **Features:**
  - Permanent decentralized storage
  - Cannot be deleted or modified
  - 10MB limit (Lite) / 5GB limit (Unlimited)
- **Best for:** Long-term archival, important documents
- **Requires:** Lite or Unlimited plan

### 3. **Self Storage** ✅ EXISTING
- **Cost:** Free (uses your own storage)
- **Features:**
  - User provides URLs
  - No file uploads to LightKPR
  - Unlimited files
- **Best for:** Users with their own infrastructure

### 4. **Enterprise Cloud (AWS S3)** ⚠️ PLANNED
- **Cost:** Premium pricing
- **Features:**
  - Enterprise-grade AWS S3
  - Advanced security features
  - Compliance certifications
- **Best for:** Enterprise customers
- **Requires:** Unlimited plan
- **Status:** Not yet implemented

---

## File Metadata Tracking

All uploaded files are tracked in the database with comprehensive metadata:

### Database Tables

#### 1. `secret_files`
Tracks files attached to secrets/beacons:
```typescript
{
  id: UUID
  secret_id: UUID              // Which secret this file belongs to
  user_id: UUID
  file_name: string             // Original filename
  file_size: bigint            // Size in bytes
  content_type: string         // MIME type
  storage_type: string         // 'self' | 'arweave' | 'supabase' | 'enterprise'
  storage_path: string         // Path/URL to file in storage
  is_encrypted: boolean        // Whether file is encrypted
  description?: string         // Optional description
  file_hash?: string          // SHA-256 hash for integrity
  upload_date: timestamp
  access_count: integer       // Download counter
  is_deleted: boolean         // Soft delete flag
}
```

#### 2. `contact_documents`
Tracks documents attached to contacts/beneficiaries:
```typescript
{
  // Same as secret_files, plus:
  contact_id: UUID
  document_type: 'identity' | 'proof_of_relationship' | 'legal' | 'instructions' | 'other'
}
```

#### 3. `user_documents`
Tracks general user documents:
```typescript
{
  // Same as secret_files, plus:
  document_type: 'profile_photo' | 'will' | 'emergency_card' | 'backup' | 'other'
  is_active: boolean
}
```

#### 4. `storage_usage`
Tracks storage quota usage per user:
```typescript
{
  user_id: UUID
  total_bytes: bigint
  supabase_bytes: bigint
  arweave_bytes: bigint
  enterprise_bytes: bigint
  total_files: integer
  quota_limit_bytes?: bigint
  last_calculated_at: timestamp
}
```

---

## Setup Instructions

### 1. Run Database Migration

```bash
# Navigate to your project
cd lightkpr

# Run the migration (if using Supabase CLI)
supabase db push

# Or apply manually through Supabase Dashboard:
# Go to SQL Editor and run: supabase/migrations/013_create_file_metadata.sql
```

### 2. Create Supabase Storage Bucket

The bucket is created automatically on first upload. No manual setup needed!

**Or create manually:**
1. Go to Supabase Dashboard → Storage
2. Create new bucket: `lightkpr-files`
3. Set to **Private**
4. File size limit: 5GB
5. Allowed MIME types: All

### 3. Configure Row Level Security (RLS)

RLS policies are automatically created by the migration. They ensure:
- Users can only access their own files
- All operations (SELECT, INSERT, UPDATE, DELETE) are restricted to file owners

---

## Usage Examples

### Upload Files with Supabase Storage

```typescript
import { SupabaseStorageService } from '../services/SupabaseStorageService';
import { saveSecretFile } from '../lib/files';

const storageService = new SupabaseStorageService();

// Upload a file
const file = /* File from input */;
const userId = user.id;
const secretId = 'secret-uuid';

// 1. Upload to Supabase Storage
const result = await storageService.uploadFile(file, userId, {
  secretId: secretId,
  description: 'Important document',
  isEncrypted: true,
});

// 2. Save metadata to database
const fileMetadata = await saveSecretFile({
  secret_id: secretId,
  file_name: file.name,
  file_size: file.size,
  content_type: file.type,
  storage_type: 'supabase',
  storage_path: result.path,
  is_encrypted: true,
  description: 'Important document',
});
```

### Upload Multiple Files

```typescript
const files = [file1, file2, file3];

const results = await storageService.uploadMultipleFiles(
  files,
  userId,
  {
    secretId: secretId,
    onProgress: (uploaded, total) => {
      console.log(`Uploaded ${uploaded}/${total} files`);
    }
  }
);

// Save all metadata
for (const result of results) {
  await saveSecretFile({
    secret_id: secretId,
    file_name: result.fileName,
    file_size: result.size,
    content_type: result.contentType,
    storage_type: 'supabase',
    storage_path: result.path,
  });
}
```

### Download Files

```typescript
// Get file metadata
const files = await getSecretFiles(secretId);

// Download a file
const file = files[0];
const blob = await storageService.downloadFile(file.storage_path);

// Or get a signed URL (valid for 1 hour)
const signedUrl = await storageService.getSignedUrl(file.storage_path, 3600);
window.open(signedUrl, '_blank');
```

### Use the FileViewer Component

```typescript
import { FileViewer } from '../components/files/FileViewer';
import { getSecretFiles } from '../lib/files';

function MyComponent() {
  const [files, setFiles] = useState([]);

  useEffect(() => {
    async function loadFiles() {
      const secretFiles = await getSecretFiles(secretId);
      setFiles(secretFiles);
    }
    loadFiles();
  }, [secretId]);

  return (
    <FileViewer
      files={files}
      encryptionKey={encryptionKey}  // If files are encrypted
      allowDelete={true}
      onDelete={async (fileId) => {
        await deleteSecretFile(fileId);
        // Refresh files list
        const updated = await getSecretFiles(secretId);
        setFiles(updated);
      }}
    />
  );
}
```

### Check Storage Usage

```typescript
import { getStorageUsage, formatFileSize } from '../lib/files';

const usage = await getStorageUsage();

if (usage) {
  console.log(`Total storage: ${formatFileSize(usage.total_bytes)}`);
  console.log(`Supabase: ${formatFileSize(usage.supabase_bytes)}`);
  console.log(`Arweave: ${formatFileSize(usage.arweave_bytes)}`);
  console.log(`Total files: ${usage.total_files}`);
}
```

---

## Security Features

### 1. **Encryption**
- Files can be encrypted before upload using `EncryptionService`
- Encryption keys are managed separately
- Encrypted files are decrypted client-side before download

### 2. **Access Control**
- Row Level Security ensures users can only access their own files
- Signed URLs expire after a configurable time (default: 1 hour)
- All storage buckets are private by default

### 3. **Integrity Verification**
- SHA-256 file hashes can be stored and verified
- Prevents file tampering and corruption

### 4. **Soft Deletes**
- Files are soft-deleted (marked as deleted, not removed)
- Allows for recovery and audit trails
- Physical deletion can be performed separately

---

## API Reference

### SupabaseStorageService

#### `uploadFile(file, userId, options?)`
Upload a single file to Supabase Storage.

**Parameters:**
- `file`: File to upload
- `userId`: User ID
- `options`: { secretId?, description?, isEncrypted? }

**Returns:** `{ path, url, size, contentType }`

#### `uploadMultipleFiles(files, userId, options?)`
Upload multiple files in parallel.

**Parameters:**
- `files`: Array of files
- `userId`: User ID
- `options`: { secretId?, onProgress? }

**Returns:** Array of upload results

#### `downloadFile(filePath, expiresIn?)`
Download a file as a Blob.

**Parameters:**
- `filePath`: Path to file in storage
- `expiresIn`: Expiry in seconds (default: 3600)

**Returns:** Blob

#### `getSignedUrl(filePath, expiresIn?)`
Get a temporary signed URL for file access.

**Returns:** Signed URL string

#### `deleteFile(filePath)`
Permanently delete a file from storage.

#### `deleteMultipleFiles(filePaths)`
Delete multiple files at once.

#### `listFiles(path)`
List all files in a specific path.

**Returns:** Array of file metadata

---

## Database Functions

### `update_storage_usage(user_id)`
Recalculates total storage usage for a user.

**Usage:**
```sql
SELECT update_storage_usage('user-uuid');
```

### `increment_file_access(table_name, file_id)`
Increments the access counter for a file.

**Usage:**
```sql
SELECT increment_file_access('secret_files', 'file-uuid');
```

---

## Triggers

### Storage Usage Auto-Update
Automatically recalculates storage usage when files are added/removed/modified.

### Updated At Timestamp
Automatically updates `updated_at` timestamp on row changes.

---

## File Size Limits

| Storage Type | Free Tier | Lite Plan | Unlimited Plan |
|--------------|-----------|-----------|----------------|
| Supabase | 5GB | 5GB | 5GB |
| Arweave | N/A | 10MB | 5GB |
| Self | Unlimited | Unlimited | Unlimited |
| Enterprise | N/A | N/A | Custom |

---

## Cost Comparison

| Storage | Cost | Egress | Best For |
|---------|------|--------|----------|
| **Supabase** | $0.021/GB/month | $0.09/GB | General use |
| **Arweave** | One-time (~$5/GB) | Free | Permanent storage |
| **Self** | Free | Free | Own infrastructure |
| **S3 (planned)** | $0.023/GB/month | $0.09/GB | Enterprise |
| **Cloudflare R2*** | $0.015/GB/month | **FREE** | High download traffic |

*Cloudflare R2 is recommended if you need to add another backend in the future.

---

## Next Steps

### Immediate
1. Run database migration
2. Test file upload/download
3. Add file upload UI to secret creation flow

### Future Enhancements
1. Implement Enterprise Cloud (AWS S3) backend
2. Add Cloudflare R2 as an option (better than S3 for egress)
3. Add file preview for images/PDFs
4. Implement file versioning
5. Add bulk download (zip files)
6. Add file sharing with expiry links
7. Implement file scanning for malware
8. Add file compression before upload

---

## Troubleshooting

### "Bucket not found" Error
- The bucket is created automatically on first upload
- Or create manually: Supabase Dashboard → Storage → Create bucket `lightkpr-files`

### "File too large" Error
- Check file size limits for your plan
- Supabase: max 5GB
- Arweave Lite: max 10MB
- Arweave Unlimited: max 5GB

### "Permission denied" Error
- Ensure RLS policies are applied (run migration)
- Check user authentication
- Verify file ownership

### Files Not Showing
- Check `is_deleted` flag
- Verify `secret_id` or `contact_id` matches
- Check browser console for errors

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the code examples
3. Check Supabase Storage logs
4. Review database migration status

---

## Architecture Diagram

```
┌─────────────┐
│   Browser   │
│   (React)   │
└──────┬──────┘
       │
       │ 1. Upload File
       ▼
┌─────────────────────────────┐
│ SupabaseStorageService      │
│ - uploadFile()              │
│ - downloadFile()            │
└──────┬──────────────────────┘
       │
       │ 2. Store File
       ▼
┌─────────────────────────────┐
│ Supabase Storage            │
│ Bucket: lightkpr-files      │
│ (Private, RLS enabled)      │
└──────┬──────────────────────┘
       │
       │ 3. Save Metadata
       ▼
┌─────────────────────────────┐
│ PostgreSQL (Supabase)       │
│ - secret_files              │
│ - contact_documents         │
│ - user_documents            │
│ - storage_usage             │
└─────────────────────────────┘
```

---

## License

This implementation is part of the LightKPR project.
