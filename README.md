# LightKPR - Dead Man's Switch

A secure, privacy-focused dead man's switch implementation using Shamir's Secret Sharing.

## 📚 Documentation

- **[Deployment Guide](DEPLOYMENT.md)** - Complete deployment instructions for Vercel
- **[Testing Guide](TESTING.md)** - Test cases and validation procedures
- **README.md** (this file) - Project overview and setup

## Features

- Split secrets into multiple shares using Shamir's Secret Sharing
- Generate QR codes for easy share scanning
- Create printable PDF documents for shares
- Client-side encryption using Web Crypto API
- Automated check-in system
- Supabase integration for secure data storage
- **Arweave integration for permanent decentralized file storage**

## Technology Stack

- Frontend: React + TypeScript
- Backend: Supabase
  - Database: PostgreSQL (managed by Supabase)
  - Authentication: Supabase Auth
  - Email: Supabase SMTP
- Storage: Arweave (decentralized permanent storage)
  - Client: Arweave JS SDK
  - Optional: Irys SDK for batched uploads

## Getting Started

### Prerequisites

- Node.js 18 or higher
- pnpm package manager
- Supabase account and project

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/edgarbarrantes/lightkpr.git
   cd lightkpr
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Copy the environment file and configure your variables:
   ```bash
   cp .env.example .env
   ```

4. Update `.env` with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

5. Start the development server:
   ```bash
   pnpm dev
   ```

### Database Setup

1. Create a new Supabase project

2. Run the following SQL in the Supabase SQL editor:
   ```sql
   -- Secrets table
   create table secrets (
     id uuid primary key default uuid_generate_v4(),
     user_id uuid references auth.users(id),
     description text,
     total_shares integer,
     threshold integer,
     verification_hash text,
     created_at timestamp with time zone default now(),
     check_in_interval interval,
     last_check_in timestamp with time zone default now()
   );

   -- Create RLS policies
   alter table secrets enable row level security;

   create policy "Users can create their own secrets"
     on secrets for insert
     with check (auth.uid() = user_id);

   create policy "Users can view their own secrets"
     on secrets for select
     using (auth.uid() = user_id);
   ```

### Arweave Integration Setup

LightKPR uses **server-side Arweave uploads** where your backend wallet pays for storage while users pay you via subscriptions. Files are encrypted client-side before upload.

#### Architecture

```
User → Upload File (encrypted) → Backend API → Arweave Network
                                      ↓
                                Your Wallet Pays
```

#### Environment Variables (Vercel Dashboard)

Add these in **Vercel Dashboard → Project Settings → Environment Variables**:

**Required:**
```bash
# Production Arweave wallet (already configured in your Vercel)
ARWEAVE_WALLET_KEY={"kty":"RSA","n":"...","e":"AQAB","d":"..."}

# Supabase Service Role Key (for user validation)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**Optional (for testing):**
```bash
# Testing environment mode
ARWEAVE_ENVIRONMENT=testing

# Testing wallet (if not set, uses mock mode)
ARWEAVE_WALLET_KEY_TESTING={"kty":"RSA","n":"...","e":"AQAB","d":"..."}
```

#### How It Works

1. **Production Mode** (default)
   - Uses `ARWEAVE_WALLET_KEY`
   - Real uploads to Arweave network
   - You pay ~$0.20/GB permanently

2. **Testing Mode** (`ARWEAVE_ENVIRONMENT=testing`)
   - Uses `ARWEAVE_WALLET_KEY_TESTING` if available
   - Falls back to mock mode if not configured
   - Perfect for staging/development

3. **Mock Mode** (automatic fallback)
   - No wallet configured
   - Generates fake transaction IDs
   - Files not actually uploaded
   - Great for local development

#### Upload Flow

1. User selects Arweave storage (requires Lite/Unlimited plan)
2. File encrypted client-side (AES-GCM)
3. Frontend calls `/api/upload-to-arweave` with encrypted file + auth token
4. Backend validates user's subscription plan and file size
5. Backend uploads to Arweave using your wallet (you pay)
6. Backend returns transaction ID to frontend
7. Transaction ID stored in secret metadata

#### Recovery Flow

1. User recovers secret with threshold shares
2. Arweave transaction IDs displayed with "Arweave" badge
3. Click "Download" to retrieve file from Arweave (free, client-side)
4. File automatically decrypted with recovered key

#### Storage Options

- **Self Storage** (Free): User provides their own URLs
- **Arweave** (Lite/Unlimited plans): Permanent decentralized storage
- **Enterprise Cloud** (Unlimited plan): Coming soon - AWS S3 backup

#### Cost Estimates

Arweave charges are approximately:
- ~$0.20 per GB for permanent storage
- One-time payment for lifetime storage
- Costs are absorbed in LightKPR subscription pricing

#### API Reference

**Frontend (`ArweaveService`):**
```typescript
// Upload file via backend API (requires authentication)
await arweaveService.uploadFile(file, metadata);
// Returns: transaction ID

// Download file (free, client-side)
await arweaveService.downloadFile(transactionId);
// Returns: Blob

// Get transaction URL
arweaveService.getTransactionUrl(transactionId);
// Returns: https://arweave.net/{txId}

// Check transaction status
await arweaveService.getTransactionStatus(transactionId);
// Returns: { confirmed, blockHeight }
```

**Backend (`/api/upload-to-arweave`):**
```typescript
POST /api/upload-to-arweave
Headers:
  Authorization: Bearer {supabase-jwt-token}
  Content-Type: application/json

Body:
  {
    fileData: string (base64),
    fileName: string,
    fileType: string,
    metadata?: { [key: string]: string }
  }

Response:
  {
    success: true,
    transactionId: string,
    url: string,
    mock: boolean,
    environment: string
  }
```

#### Security & Validation

- **Authentication**: Required via Supabase JWT
- **Plan Validation**: Arweave requires Lite or Unlimited plan
- **File Size Limits**: 10MB (Lite), 5GB (Unlimited)
- **Zero-Knowledge**: Files encrypted client-side before upload
- **Wallet Security**: Keys stored server-side only (Vercel env vars)

## Security Features

- Client-side encryption using AES-GCM
- Shamir's Secret Sharing for secure secret splitting
- Zero-knowledge architecture - secrets are never sent to the server
- Row Level Security in Supabase
- PDF generation with QR codes and manual entry backup

## Development

### Project Structure

```
src/
  ├── components/     # React components
  ├── services/      # Core services
  │   ├── SecretSplittingService.ts
  │   ├── PDFService.ts
  │   ├── EncryptionService.ts
  │   └── ArweaveService.ts
  ├── types/         # TypeScript types
  ├── utils/         # Utility functions
  ├── hooks/         # Custom React hooks
  └── pages/         # Page components
```

### Building for Production

```bash
pnpm build
```

The build output will be in the `dist` directory.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Security Considerations

- Always use HTTPS in production
- Keep shares physically separated
- Use strong passwords for user accounts
- Regular security audits
- Never share all parts with a single person

## Quick Start - Arweave Integration

### ⚡ Enable Arweave in 3 Steps

1. **Add Supabase Service Role Key to Vercel**
   - Supabase Dashboard → Settings → API → Copy `service_role` key
   - Vercel Dashboard → Settings → Environment Variables
   - Add: `SUPABASE_SERVICE_ROLE_KEY` = `[your-service-role-key]`
   - Apply to: Production, Preview, Development

2. **Verify Arweave Wallet is Configured**
   - Check Vercel Environment Variables
   - `ARWEAVE_WALLET_KEY` should already exist (you mentioned it's configured)
   - If not, see [DEPLOYMENT.md](DEPLOYMENT.md) for wallet setup

3. **Deploy**
   ```bash
   git push origin main
   ```
   - Vercel auto-deploys
   - Arweave uploads now enabled for Lite/Unlimited users!

### 🧪 Test It Works

1. Log in with a paid account (Lite or Unlimited)
2. Create a beacon with Arweave storage
3. Upload a small test file
4. Check console for: "Successfully uploaded to Arweave: [txId]"

**See [DEPLOYMENT.md](DEPLOYMENT.md) for complete setup** | **[TESTING.md](TESTING.md) for test cases**

---

## Acknowledgments

- Inspired by Shamir's Secret Sharing algorithm
- Built with React and Supabase
- Uses the Web Crypto API for encryption
- Powered by Arweave for permanent decentralized storage
