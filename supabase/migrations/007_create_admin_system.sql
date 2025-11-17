-- Migration: Create Admin Panel System
-- Date: 2025-11-17
-- Description: Creates admin roles, permissions, and audit logging system

-- Create admin_roles enum
CREATE TYPE admin_role AS ENUM (
  'super_admin',
  'admin',
  'moderator',
  'support'
);

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  role admin_role NOT NULL DEFAULT 'support',
  is_active boolean DEFAULT true,
  permissions jsonb DEFAULT '{}',
  created_by uuid REFERENCES admin_users(id),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  last_login_at timestamp with time zone
);

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_user_id uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamp with time zone DEFAULT now()
);

-- Create admin_sessions table (track admin activity)
CREATE TABLE IF NOT EXISTS admin_sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_user_id uuid REFERENCES admin_users(id) ON DELETE CASCADE NOT NULL,
  started_at timestamp with time zone DEFAULT now(),
  ended_at timestamp with time zone,
  ip_address inet,
  user_agent text,
  is_active boolean DEFAULT true
);

-- Enable RLS
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for admin_users (only admins can view)
CREATE POLICY "Admins can view admin users"
  ON admin_users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.user_id = auth.uid()
      AND au.is_active = true
    )
  );

CREATE POLICY "Super admins can manage admin users"
  ON admin_users FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.user_id = auth.uid()
      AND au.role = 'super_admin'
      AND au.is_active = true
    )
  );

-- RLS Policies for audit_logs
CREATE POLICY "Admins can view audit logs"
  ON audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.user_id = auth.uid()
      AND au.is_active = true
    )
  );

CREATE POLICY "System can insert audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (true);

-- RLS Policies for admin_sessions
CREATE POLICY "Admins can view their own sessions"
  ON admin_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.id = admin_sessions.admin_user_id
      AND au.user_id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_users_user_id ON admin_users(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_users_is_active ON admin_users(is_active);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_user_id ON audit_logs(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_user_id ON admin_sessions(admin_user_id);

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(p_user_id uuid DEFAULT auth.uid())
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE user_id = p_user_id
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get admin role
CREATE OR REPLACE FUNCTION get_admin_role(p_user_id uuid DEFAULT auth.uid())
RETURNS admin_role AS $$
DECLARE
  v_role admin_role;
BEGIN
  SELECT role INTO v_role
  FROM admin_users
  WHERE user_id = p_user_id
  AND is_active = true;

  RETURN v_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log admin action
CREATE OR REPLACE FUNCTION log_admin_action(
  p_action text,
  p_entity_type text,
  p_entity_id uuid DEFAULT NULL,
  p_old_values jsonb DEFAULT NULL,
  p_new_values jsonb DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  v_admin_user_id uuid;
  v_log_id uuid;
BEGIN
  -- Get admin user ID
  SELECT id INTO v_admin_user_id
  FROM admin_users
  WHERE user_id = auth.uid();

  -- Create audit log
  INSERT INTO audit_logs (
    admin_user_id,
    action,
    entity_type,
    entity_id,
    old_values,
    new_values
  ) VALUES (
    v_admin_user_id,
    p_action,
    p_entity_type,
    p_entity_id,
    p_old_values,
    p_new_values
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get admin dashboard stats
CREATE OR REPLACE FUNCTION get_admin_dashboard_stats()
RETURNS jsonb AS $$
DECLARE
  v_stats jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM auth.users),
    'active_users', (SELECT COUNT(*) FROM auth.users WHERE last_sign_in_at > now() - interval '30 days'),
    'total_secrets', (SELECT COUNT(*) FROM secrets),
    'active_secrets', (SELECT COUNT(*) FROM secrets WHERE is_revealed = false),
    'total_contacts', (SELECT COUNT(*) FROM contacts WHERE is_active = true),
    'total_notifications', (SELECT COUNT(*) FROM notification_logs WHERE created_at > now() - interval '7 days'),
    'pending_notifications', (SELECT COUNT(*) FROM notifications WHERE status = 'pending'),
    'total_payments', (SELECT COALESCE(SUM(amount), 0) FROM payment_history WHERE status = 'completed'),
    'active_subscriptions', (SELECT COUNT(*) FROM subscriptions WHERE status = 'active'),
    'premium_users', (SELECT COUNT(DISTINCT user_id) FROM subscriptions WHERE status = 'active' AND plan_type IN ('lite', 'unlimited'))
  ) INTO v_stats;

  RETURN v_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get recent user activity
CREATE OR REPLACE FUNCTION get_recent_user_activity(p_limit integer DEFAULT 50)
RETURNS TABLE (
  user_id uuid,
  user_email text,
  action text,
  created_at timestamp with time zone
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    u.id as user_id,
    u.email as user_email,
    'signed_in' as action,
    u.last_sign_in_at as created_at
  FROM auth.users u
  WHERE u.last_sign_in_at IS NOT NULL
  ORDER BY u.last_sign_in_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to search users
CREATE OR REPLACE FUNCTION search_users(
  p_search_term text,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  email text,
  created_at timestamp with time zone,
  last_sign_in_at timestamp with time zone,
  total_secrets bigint,
  total_contacts bigint,
  subscription_plan text
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    u.id,
    u.email,
    u.created_at,
    u.last_sign_in_at,
    (SELECT COUNT(*) FROM secrets WHERE user_id = u.id) as total_secrets,
    (SELECT COUNT(*) FROM contacts WHERE user_id = u.id AND is_active = true) as total_contacts,
    COALESCE((SELECT plan_type FROM subscriptions WHERE user_id = u.id AND status = 'active' ORDER BY created_at DESC LIMIT 1), 'free') as subscription_plan
  FROM auth.users u
  WHERE
    p_search_term = '' OR
    u.email ILIKE '%' || p_search_term || '%' OR
    u.id::text = p_search_term
  ORDER BY u.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user details for admin
CREATE OR REPLACE FUNCTION get_user_admin_details(p_user_id uuid)
RETURNS jsonb AS $$
DECLARE
  v_details jsonb;
BEGIN
  SELECT jsonb_build_object(
    'user', (SELECT row_to_json(u.*) FROM auth.users u WHERE id = p_user_id),
    'secrets', (SELECT COUNT(*) FROM secrets WHERE user_id = p_user_id),
    'contacts', (SELECT COUNT(*) FROM contacts WHERE user_id = p_user_id AND is_active = true),
    'notifications_sent', (SELECT COUNT(*) FROM notification_logs WHERE user_id = p_user_id),
    'subscription', (SELECT row_to_json(s.*) FROM subscriptions s WHERE user_id = p_user_id AND status = 'active' ORDER BY created_at DESC LIMIT 1),
    'payment_history', (SELECT json_agg(row_to_json(ph.*)) FROM payment_history ph WHERE user_id = p_user_id ORDER BY created_at DESC),
    'recent_activity', (SELECT json_agg(row_to_json(nl.*)) FROM notification_logs nl WHERE user_id = p_user_id ORDER BY created_at DESC LIMIT 10)
  ) INTO v_details;

  RETURN v_details;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert first super admin (UPDATE THIS WITH YOUR EMAIL!)
-- IMPORTANT: Change this email to your admin email address
INSERT INTO admin_users (user_id, role, is_active)
SELECT id, 'super_admin', true
FROM auth.users
WHERE email = 'admin@lightkpr.com' -- CHANGE THIS!
ON CONFLICT (user_id) DO NOTHING;

-- Add comments for documentation
COMMENT ON TABLE admin_users IS 'Admin users with elevated permissions';
COMMENT ON TABLE audit_logs IS 'Audit log of all admin actions';
COMMENT ON TABLE admin_sessions IS 'Track admin login sessions';
COMMENT ON FUNCTION is_admin IS 'Check if user has admin privileges';
COMMENT ON FUNCTION get_admin_role IS 'Get admin role for user';
COMMENT ON FUNCTION log_admin_action IS 'Log an admin action to audit trail';
COMMENT ON FUNCTION get_admin_dashboard_stats IS 'Get statistics for admin dashboard';
COMMENT ON FUNCTION search_users IS 'Search users with filters';
COMMENT ON FUNCTION get_user_admin_details IS 'Get detailed user information for admin';
