# LightKPR - Dead Man's Switch

A secure, privacy-focused dead man's switch implementation using Shamir's Secret Sharing.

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

LightKPR supports permanent decentralized storage via Arweave for premium users. Files are encrypted client-side before upload.

#### Development/Testing Setup

1. **Mock Mode (Default)**
   - No configuration needed
   - Files aren't actually uploaded
   - Perfect for local development and testing

2. **Test Mode (Optional)**
   - Generate an Arweave test wallet:
     ```bash
     npm install -g arweave
     arweave key-create test-wallet.json
     ```
   - Get test AR tokens from the faucet: https://faucet.arweave.net/
   - Add to your `.env` file:
     ```
     VITE_ARWEAVE_WALLET_KEY='{"your":"wallet","json":"here"}'
     ```

#### Production Setup

**⚠️ IMPORTANT: Never expose your Arweave wallet key in client-side code!**

For production, implement server-side upload handling:

1. **Option 1: Vercel Serverless Functions**
   ```typescript
   // api/upload-to-arweave.ts
   import Arweave from 'arweave';

   export default async function handler(req, res) {
     const arweave = Arweave.init({ /* config */ });
     const wallet = JSON.parse(process.env.ARWEAVE_WALLET_KEY);

     // Handle upload logic here
     // Return transaction ID to client
   }
   ```

2. **Option 2: Dedicated Backend Service**
   - Create a separate Node.js backend
   - Handle Arweave uploads server-side
   - Expose a secure API endpoint

#### How It Works

1. **File Upload Flow**:
   - User selects Arweave storage option (requires paid plan)
   - File is encrypted client-side using AES-GCM
   - Encrypted file is uploaded to Arweave
   - Transaction ID is stored in the secret metadata
   - File is permanently stored on Arweave network

2. **File Recovery Flow**:
   - User combines threshold shares to recover secret
   - Arweave transaction IDs are displayed
   - Click "Download" to retrieve encrypted file
   - File is automatically downloaded from Arweave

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

The `ArweaveService` provides:

```typescript
// Upload file (requires wallet configuration)
await arweaveService.uploadFile(file, metadata);

// Download file (free, no auth required)
await arweaveService.downloadFile(transactionId);

// Get transaction URL
arweaveService.getTransactionUrl(transactionId);

// Check transaction status
await arweaveService.getTransactionStatus(transactionId);

// Estimate upload cost
await arweaveService.estimateCost(bytes);
```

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

## Acknowledgments

- Inspired by Shamir's Secret Sharing algorithm
- Built with React and Supabase
- Uses the Web Crypto API for encryption
