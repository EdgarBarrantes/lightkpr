export interface Secret {
  id: string;
  description: string;
  total_shares: number;
  threshold: number;
  last_check_in: string;
  check_in_interval: number;
  grace_period_days?: number;
  grace_period_warning_sent?: boolean;
  is_revealed?: boolean;
  revealed_at?: string | null;
  release_reason?: string | null;
  allow_server_custody?: boolean;
  encryption_algorithm?: string;
} 