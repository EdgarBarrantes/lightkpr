# LightKPR - Dead Man's Switch

A secure, privacy-focused dead man's switch implementation using Shamir's Secret Sharing.

## Features

- Split secrets into multiple shares using Shamir's Secret Sharing
- Generate QR codes for easy share scanning
- Create printable PDF documents for shares
- Client-side encryption using Web Crypto API
- Automated check-in system
- Supabase integration for secure and efficient data storage

## Technology Stack

- Frontend: React + TypeScript
- Backend: Supabase
  - Database: PostgreSQL (managed by Supabase)
  - Authentication: Supabase Auth
  - Email: Supabase SMTP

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
  │   └── EncryptionService.ts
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
