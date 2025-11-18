# LightKPR File Upload Integration Analysis

**Analysis Date:** 2025-11-18  
**Status:** Current Implementation: ~30% file upload ready  
**Recommendation:** Enhance existing file upload system for better integration

---

## Executive Summary

LightKPR already has **foundational file upload architecture** in place. The system includes:
- File upload UI in the secret creation process
- Arweave integration for decentralized storage
- Database support for file metadata
- Multiple storage backend options

However, the implementation is **incomplete and limited to secrets**. File attachments should be extended to contacts, profiles, and beneficiary documents.

---

## 1. Current File Upload Infrastructure

### 1.1 Where File Uploads Are Already Implemented

#### **Secrets Component** ✅
**Location:** `/home/user/lightkpr/src/components/secret/CreateSecret.tsx`

**What Works:**
- File upload input with drag-and-drop support
- File size tracking and display
- Multiple file selection
- File removal from upload queue
- Integration with Arweave storage backend
- Storage option selection (self-hosted, Arweave, Enterprise Cloud)

**Database Support:**
- `secrets.has_files` - Boolean flag indicating files attached
- `secrets.storage_types` - Array of storage backend types used
- Created by migration: `/home/user/lightkpr/supabase/migrations/001_fix_schema_mismatch.sql`

**Code Features:**
```typescript
// File state management in CreateSecret.tsx
const [files, setFiles] = useState<File[]>([]);
const [selectedStorages, setSelectedStorages] = useState<StorageSelection[]>([]);
const [selfStorageUrls, setSelfStorageUrls] = useState<string[]>(['']);

// File upload handler
const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  if (e.target.files) {
    const newFiles = Array.from(e.target.files);
    setFiles([...files, ...newFiles]);
  }
};

// Upload to storage backends
const uploadFiles = async (files: File[]): Promise<string[]> => {
  // Handles: Arweave, S3 (TODO), and self-hosted URLs
};
```

**Storage Backends Available:**
1. **Self-Hosted** (Free) - User provides URLs to their own storage
2. **Arweave** (Paid - Lite/Unlimited) - Decentralized permanent storage
3. **Enterprise Cloud** (Paid - Premium) - AWS S3 integration (TODO)

---

### 1.2 Arweave File Upload Service

**Location:** `/home/user/lightkpr/src/services/ArweaveService.ts`  
**API Endpoint:** `/api/upload-to-arweave.ts`

**Capabilities:**
- Upload encrypted files to Arweave blockchain
- Generate transaction IDs for permanent reference
- Download files using transaction IDs
- Estimate upload costs
- Validate transaction IDs
- Mock mode for testing

**File Size Limits (by plan):**
- Lite: 10 MB
- Unlimited: 5 GB

**Code Example:**
```typescript
// Upload with ArweaveService
const transactionId = await arweaveService.uploadFile(file, {
  'App-Name': 'LightKPR',
  'Encrypted': 'true',
  'Upload-Date': new Date().toISOString(),
});

const url = `arweave://${transactionId}`;
```

---

## 2. Missing File Upload Opportunities

### 2.1 Contacts/Beneficiaries Profile Documents

**Current Status:** ❌ Not Implemented

**What's Possible:**
Users could attach documents to contacts, such as:
- Identity verification (government ID, passport)
- Proof of relationship (birth certificate, marriage license)
- Power of attorney documents
- Emergency contact cards

**Database Structure Needed:**
```sql
CREATE TABLE contact_documents (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE,
  document_type text, -- 'identity', 'relationship_proof', 'legal_doc', etc.
  file_url text,
  file_name text,
  file_size integer,
  mime_type text,
  uploaded_at timestamp,
  storage_type text -- 'arweave', 's3', 'self'
);
```

**UI Placement:**
- Contact Management page (add file upload to contact form)
- Edit Contact modal (attach supporting documents)

**Priority:** Medium (nice-to-have feature)

---

### 2.2 User Profile/Account Documents

**Current Status:** ❌ Not Implemented

**What's Possible:**
Users could maintain personal documents:
- Profile photo/avatar
- Identity documents
- Emergency notification preferences document
- Will or estate planning document
- Authorized contacts list

**Database Structure Needed:**
```sql
CREATE TABLE user_documents (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type text, -- 'profile_photo', 'will', 'emergency_card', etc.
  file_url text,
  file_name text,
  file_size integer,
  mime_type text,
  uploaded_at timestamp,
  storage_type text
);
```

**UI Placement:**
- Account Settings page (add document section)
- Profile management area
- Security Settings (backup codes, emergency documents)

**Priority:** Low (enhancement feature)

---

### 2.3 Secret Attachments (Enhanced)

**Current Status:** ⚠️ Partial (URLs only, no direct file data storage)

**Improvement Opportunity:**
While file URLs are stored, there's no dedicated table tracking file metadata:
- File descriptions
- File categories/tags
- File access logs
- File retention policies

**Enhanced Database Structure:**
```sql
CREATE TABLE secret_files (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  secret_id uuid REFERENCES secrets(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_size integer,
  mime_type text,
  file_url text, -- URL to the file (Arweave, S3, etc.)
  storage_type text, -- 'arweave', 's3', 'self'
  file_hash text, -- SHA-256 hash for integrity
  description text,
  uploaded_at timestamp,
  is_encrypted boolean DEFAULT true
);
```

**Priority:** High (improves current functionality)

---

### 2.4 Contact's Share Documents

**Current Status:** ❌ Not Implemented

**What's Possible:**
When shares are distributed to contacts, could attach:
- Instructions document
- Backup recovery guide
- Contact's copy of the secret share certificate
- Signed acknowledgment of receipt

**Database Structure:**
```sql
CREATE TABLE secret_share_documents (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  secret_share_id uuid REFERENCES secret_shares(id) ON DELETE CASCADE,
  document_type text, -- 'instructions', 'receipt', 'guide', etc.
  file_url text,
  file_name text,
  uploaded_at timestamp,
  storage_type text
);
```

**UI Placement:**
- Share Assignment modal (attach instruction documents)
- Contact's share delivery email (include document links)

**Priority:** Medium (improves UX for beneficiaries)

---

## 3. Current Architecture & Design Patterns

### 3.1 Storage Pattern

The system uses a **URL-based storage pattern**:
```typescript
// File is uploaded to external service
const transactionId = await arweaveService.uploadFile(file);

// URL is stored in database
const fileUrl = `arweave://${transactionId}`;

// Later, file is retrieved by URL
const blob = await arweaveService.downloadFile(transactionId);
```

**Advantages:**
- Files not stored in database (saves space)
- Flexible storage backends
- Supports multiple storage types per secret
- Encryption handled client-side

**Limitations:**
- No file metadata tracking (only URLs)
- Limited file organization/categorization
- No file access logging
- No file retention/cleanup policies

---

### 3.2 Encryption & Security

**Current Approach:**
- Files encrypted **before upload** using `EncryptionService`
- Encryption key is part of the secret shares
- Arweave stores encrypted files only
- No server-side access to unencrypted content

**Pattern:**
```typescript
// Encrypt before upload
const { encrypted, key } = await encryptionService.encrypt(fileData);

// Upload encrypted file
const transactionId = await arweaveService.uploadFile(encryptedFile);

// Store URL with key for recovery
```

---

### 3.3 Plan-Based File Limits

Current system enforces limits by plan:
```typescript
// In upload-to-arweave.ts API
const maxSize = plan === 'lite'
  ? 10 * 1024 * 1024        // 10MB for Lite
  : 5 * 1024 * 1024 * 1024; // 5GB for Unlimited
```

---

## 4. Best Places to Integrate File Attachments

### Priority 1: Enhanced Secret Files (HIGH)
**Effort:** 1-2 days  
**Impact:** High - improves core functionality

**Tasks:**
1. Create `secret_files` table to track file metadata
2. Add file upload to secret creation UI (already has UI, needs better tracking)
3. Display attached files in secret details
4. Add file management (rename, delete, replace)
5. Implement file access logging

**Files to Modify:**
- `/home/user/lightkpr/supabase/migrations/013_create_secret_files.sql` (new)
- `/home/user/lightkpr/src/components/secret/CreateSecret.tsx` (enhance)
- `/home/user/lightkpr/src/components/secret/SecretList.tsx` (add file display)
- `/home/user/lightkpr/src/components/secret/EditSecretModal.tsx` (add file management)

---

### Priority 2: Contact Document Attachments (MEDIUM)
**Effort:** 2-3 days  
**Impact:** Medium - improves contact trust

**Tasks:**
1. Create `contact_documents` table
2. Add file upload to contact form
3. Create contact document management UI
4. Display documents in contact details
5. Implement file deletion

**Files to Modify/Create:**
- `/home/user/lightkpr/supabase/migrations/013_create_contact_documents.sql` (new)
- `/home/user/lightkpr/src/components/contacts/ContactManagement.tsx` (enhance)
- `/home/user/lightkpr/src/components/contacts/ContactDocuments.tsx` (new)
- `/home/user/lightkpr/src/lib/contacts.ts` (add document functions)

---

### Priority 3: User Profile Documents (LOW)
**Effort:** 1-2 days  
**Impact:** Low - nice enhancement

**Tasks:**
1. Create `user_documents` table
2. Add document upload to Account Settings
3. Create document management UI
4. Implement file deletion

**Files to Modify/Create:**
- `/home/user/lightkpr/supabase/migrations/014_create_user_documents.sql` (new)
- `/home/user/lightkpr/src/components/account/AccountSettings.tsx` (enhance)
- `/home/user/lightkpr/src/components/account/UserDocuments.tsx` (new)

---

### Priority 4: Share Instructions & Guides (MEDIUM)
**Effort:** 2-3 days  
**Impact:** Medium - improves beneficiary experience

**Tasks:**
1. Create `secret_share_documents` table
2. Add document upload when assigning shares
3. Include document links in share delivery emails
4. Create share document management UI

**Files to Modify/Create:**
- `/home/user/lightkpr/supabase/migrations/015_create_share_documents.sql` (new)
- `/home/user/lightkpr/src/components/secret/ShareAssignment.tsx` (enhance)

---

## 5. Incomplete Implementations to Complete

### 5.1 Enterprise Cloud Storage (S3)
**Status:** TODO in code

**Location:** `/home/user/lightkpr/src/components/secret/CreateSecret.tsx` (line 169)
```typescript
case 'enterprise':
  // TODO: Implement S3 upload
  url = 's3://not-implemented';
  break;
```

**To Implement:**
1. Create AWS S3 API integration service
2. Add S3 upload handler
3. Implement S3 download/retrieval
4. Add S3 bucket configuration
5. Handle IAM/credentials securely

**Estimated Effort:** 2-3 days

---

### 5.2 File Download/Retrieval
**Status:** Partial

The system stores file URLs but:
- No download button in secret details
- No way to retrieve files from Arweave
- No file preview functionality
- No file versioning

**To Implement:**
```typescript
// Add to secret details view
const downloadFile = async (fileUrl: string) => {
  if (fileUrl.startsWith('arweave://')) {
    const transactionId = fileUrl.replace('arweave://', '');
    const blob = await arweaveService.downloadFile(transactionId);
    // Trigger download
  }
};
```

---

## 6. Storage Backend Comparison

| Feature | Self-Hosted | Arweave | S3 Enterprise |
|---------|------------|---------|--------------|
| Plan Required | Free | Lite+ | Premium |
| File Size Limit | Unlimited | 10MB-5GB | Unlimited |
| Cost Model | User pays | Network fee | Per GB |
| Data Permanence | User responsible | Permanent (50+ years) | As configured |
| Access Speed | User's server | Slower | Fast |
| Encryption | Client-side | Client-side | Client-side |
| Status | ✅ Ready | ✅ Ready | ❌ TODO |

---

## 7. Recommended Implementation Order

```
1. [Week 1] Enhance secret files with metadata table
   └─ Create secret_files table
   └─ Add file tracking to CreateSecret
   └─ Show files in secret details

2. [Week 2] Add contact document support
   └─ Create contact_documents table
   └─ Enhance contact form with file upload
   └─ Create contact document viewer

3. [Week 3] Implement S3 enterprise storage
   └─ Build S3 integration service
   └─ Add S3 option to file upload
   └─ Test with sample files

4. [Week 4] Add user profile documents
   └─ Create user_documents table
   └─ Enhance account settings
   └─ Add document management UI

5. [Future] Add share instruction documents
   └─ Create share_documents table
   └─ Enhance share assignment UI
```

---

## 8. Technical Considerations

### File Size Management
- Implement client-side file size validation
- Add progress indicators for large uploads
- Consider chunking for very large files
- Implement bandwidth throttling

### Storage Quota Tracking
```sql
CREATE TABLE storage_usage (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  total_bytes_used bigint DEFAULT 0,
  total_bytes_limit bigint, -- Based on plan
  updated_at timestamp DEFAULT now()
);
```

### Security
- Validate file MIME types
- Scan files for malware (consider third-party service)
- Implement file access logging
- Encrypt metadata in database

### Performance
- Implement file lazy loading
- Add caching for file metadata
- Optimize database queries for file listings
- Consider CDN for S3/Arweave delivery

---

## 9. Type Definitions Needed

```typescript
// Enhanced file types
interface SecretFile {
  id: string;
  secret_id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  file_url: string;
  storage_type: 'arweave' | 's3' | 'self';
  file_hash: string;
  description?: string;
  uploaded_at: Date;
  is_encrypted: boolean;
}

interface ContactDocument {
  id: string;
  contact_id: string;
  document_type: 'identity' | 'relationship_proof' | 'legal' | 'other';
  file_url: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  uploaded_at: Date;
  storage_type: string;
}

interface UserDocument {
  id: string;
  user_id: string;
  document_type: 'profile_photo' | 'will' | 'emergency_card' | 'other';
  file_url: string;
  file_name: string;
  uploaded_at: Date;
  storage_type: string;
}
```

---

## 10. Migration Strategy

### Phase 1: Stabilize Secret Files
- Add metadata table for existing file URLs
- Backfill data from secrets table
- Enhance UI with file management

### Phase 2: Extend to Contacts
- Add contact documents support
- Update contact forms
- Add document viewers

### Phase 3: Complete S3 Integration
- Build S3 service
- Add to upload options
- Handle enterprise credentials

### Phase 4: Polish & Optimize
- Add file preview
- Implement access logging
- Optimize performance
- Add analytics

---

## Summary of Recommendations

| Area | Status | Priority | Effort | Recommendation |
|------|--------|----------|--------|-----------------|
| Secret file uploads | ⚠️ Partial | HIGH | 1-2 days | Enhance with metadata table |
| Contact documents | ❌ Missing | MEDIUM | 2-3 days | Add contact_documents table |
| User profile docs | ❌ Missing | LOW | 1-2 days | Add user_documents table |
| S3 enterprise | ❌ TODO | MEDIUM | 2-3 days | Complete implementation |
| File download | ❌ Missing | HIGH | 1 day | Add retrieval UI |
| Share documents | ❌ Missing | MEDIUM | 2-3 days | Add for beneficiaries |

---

## Quick Start for Next Developer

1. **Review these files first:**
   - `/home/user/lightkpr/src/components/secret/CreateSecret.tsx` - Current implementation
   - `/home/user/lightkpr/api/upload-to-arweave.ts` - File upload API
   - `/home/user/lightkpr/src/services/ArweaveService.ts` - Arweave integration

2. **Database to study:**
   - `secrets` table (has `has_files` and `storage_types` columns)
   - `contacts` table (ready for documents)
   - Migrations folder (see patterns for creating new tables)

3. **Key services:**
   - `ArweaveService` - Use as pattern for other storage backends
   - `EncryptionService` - Encryption/decryption
   - Contact management functions in `/src/lib/contacts.ts`

4. **Start with:** Adding `secret_files` table and metadata tracking for existing functionality
