import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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