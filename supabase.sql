-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Drop existing tables and functions if they exist
drop function if exists check_in;
drop table if exists secrets;

-- Create secrets table
create table secrets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) not null,
  description text,
  total_shares integer not null check (total_shares >= 2),
  threshold integer not null check (threshold >= 2 and threshold <= total_shares),
  verification_hash text not null,
  created_at timestamp with time zone default now(),
  check_in_interval interval not null,
  last_check_in timestamp with time zone default now(),
  is_revealed boolean default false,
  encryption_algorithm varchar(50) default 'AES-GCM' not null,
  mlkem_ciphertext text -- Stores ML-KEM ciphertext for quantum-resistant decryption
);

-- Enable RLS
alter table secrets enable row level security;

-- RLS Policies
drop policy if exists "Users can create their own secrets" on secrets;
drop policy if exists "Users can view their own secrets" on secrets;
drop policy if exists "Users can update their own secrets" on secrets;

create policy "Users can create their own secrets"
  on secrets for insert
  with check (auth.uid() = user_id);

create policy "Users can view their own secrets"
  on secrets for select
  using (auth.uid() = user_id);

create policy "Users can update their own secrets"
  on secrets for update
  using (auth.uid() = user_id);

-- Check-in function
create or replace function check_in(user_id uuid)
returns void as $$
begin
  update secrets
  set last_check_in = now()
  where user_id = auth.uid()
  and is_revealed = false;
end;
$$ language plpgsql security definer;

-- Indexes for better performance
create index if not exists idx_secrets_user_id on secrets(user_id);
create index if not exists idx_secrets_created_at on secrets(created_at);
create index if not exists idx_secrets_last_check_in on secrets(last_check_in);
create index if not exists idx_secrets_is_revealed on secrets(is_revealed);

-- Function to check for expired secrets
create or replace function check_expired_secrets()
returns void as $$
begin
  update secrets
  set is_revealed = true
  where is_revealed = false
  and now() > last_check_in + check_in_interval;
end;
$$ language plpgsql security definer;

-- Create a cron job to check for expired secrets (requires pg_cron extension)
create extension if not exists pg_cron;

select cron.schedule(
  'check-expired-secrets',
  '*/5 * * * *', -- Run every 5 minutes
  $$
    select check_expired_secrets();
  $$
); 