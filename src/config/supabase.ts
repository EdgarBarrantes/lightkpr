import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Without Supabase settings the site runs in its free, browser-only mode: lighting a beacon
// without an account (/light) and restoring (/restore) work; accounts show a "not open yet" note.
export const accountsOpen = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(
  supabaseUrl || 'https://accounts-not-open.invalid',
  supabaseAnonKey || 'accounts-not-open'
);

// Database types
export type Tables = {
  secrets: {
    Row: {
      id: string;
      user_id: string;
      description: string;
      total_shares: number;
      threshold: number;
      verification_hash: string;
      created_at: string;
      check_in_interval: number;
      last_check_in: string;
    };
    Insert: Omit<Tables['secrets']['Row'], 'id' | 'created_at'>;
    Update: Partial<Tables['secrets']['Insert']>;
  };
}; 