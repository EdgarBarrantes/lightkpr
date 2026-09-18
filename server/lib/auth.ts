import type { VercelRequest } from '@vercel/node';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { HttpError } from './http';

export type PlanType = 'free' | 'lite' | 'unlimited';

let adminClient: SupabaseClient | null = null;

/** Service-role client. Bypasses RLS: only use after authenticating the caller. */
export function getAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new HttpError(503, 'Server is not configured (SUPABASE_SERVICE_ROLE_KEY missing)');
  }
  adminClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return adminClient;
}

/** Validates the bearer token and returns the Supabase user. */
export async function authenticateRequest(req: VercelRequest): Promise<User> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new HttpError(401, 'Missing or invalid authorization header');
  }
  const token = header.slice('Bearer '.length).trim();
  const { data, error } = await getAdminClient().auth.getUser(token);
  if (error || !data.user) {
    throw new HttpError(401, 'Invalid authentication token');
  }
  return data.user;
}

/** The plan the database considers active for this user. Never trusts user_metadata. */
export async function getPlanForUser(userId: string): Promise<PlanType> {
  const { data, error } = await getAdminClient().rpc('plan_for_user', { p_user_id: userId });
  if (error) {
    console.error('plan_for_user failed:', error);
    return 'free';
  }
  return data === 'lite' || data === 'unlimited' ? data : 'free';
}

/** Per-plan upload limits in bytes. Serverless request bodies are capped at ~4.5 MB. */
export const PLAN_LIMITS: Record<PlanType, { maxFileBytes: number; arweave: boolean }> = {
  free: { maxFileBytes: 25 * 1024 * 1024, arweave: false },
  lite: { maxFileBytes: 100 * 1024 * 1024, arweave: true },
  unlimited: { maxFileBytes: 1024 * 1024 * 1024, arweave: true },
};

export const SERVERLESS_BODY_LIMIT_BYTES = 3 * 1024 * 1024;
