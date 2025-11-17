-- Migration: Add Payment & Subscription Tables (App-Breaking Issue #3)
-- Date: 2025-11-17
-- Description: Creates tables to track user subscriptions and payment history
-- This fixes the issue where payments are accepted but premium features aren't activated

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  plan_type text NOT NULL CHECK (plan_type IN ('free', 'lite', 'unlimited')),
  status text NOT NULL CHECK (status IN ('active', 'cancelled', 'expired', 'pending')),
  paypal_subscription_id text,
  paypal_payer_id text,
  amount_paid decimal(10,2),
  currency text DEFAULT 'USD',
  started_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone,
  cancelled_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, plan_type, status)
);

-- Create payment_history table
CREATE TABLE IF NOT EXISTS payment_history (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  subscription_id uuid REFERENCES subscriptions(id) ON DELETE SET NULL,
  transaction_id text NOT NULL UNIQUE,
  paypal_order_id text,
  amount decimal(10,2) NOT NULL,
  currency text DEFAULT 'USD',
  status text NOT NULL CHECK (status IN ('completed', 'pending', 'failed', 'refunded')),
  plan_type text NOT NULL,
  payment_method text DEFAULT 'paypal',
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_history ENABLE ROW LEVEL SECURITY;

-- Subscriptions RLS Policies
CREATE POLICY "Users can view their own subscriptions"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscriptions"
  ON subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscriptions"
  ON subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- Payment History RLS Policies
CREATE POLICY "Users can view their own payment history"
  ON payment_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own payment history"
  ON payment_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_expires_at ON subscriptions(expires_at);
CREATE INDEX IF NOT EXISTS idx_payment_history_user_id ON payment_history(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_transaction_id ON payment_history(transaction_id);

-- Function to get user's active subscription
CREATE OR REPLACE FUNCTION get_active_subscription(p_user_id uuid)
RETURNS TABLE (
  plan_type text,
  status text,
  expires_at timestamp with time zone
) AS $$
BEGIN
  RETURN QUERY
  SELECT s.plan_type, s.status, s.expires_at
  FROM subscriptions s
  WHERE s.user_id = p_user_id
    AND s.status = 'active'
    AND (s.expires_at IS NULL OR s.expires_at > now())
  ORDER BY
    CASE s.plan_type
      WHEN 'unlimited' THEN 3
      WHEN 'lite' THEN 2
      WHEN 'free' THEN 1
    END DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has premium access
CREATE OR REPLACE FUNCTION is_premium_user(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  has_premium boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM subscriptions
    WHERE user_id = p_user_id
      AND plan_type IN ('lite', 'unlimited')
      AND status = 'active'
      AND (expires_at IS NULL OR expires_at > now())
  ) INTO has_premium;

  RETURN has_premium;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments for documentation
COMMENT ON TABLE subscriptions IS 'Tracks user subscription plans and status';
COMMENT ON TABLE payment_history IS 'Records all payment transactions';
COMMENT ON FUNCTION get_active_subscription IS 'Returns the highest tier active subscription for a user';
COMMENT ON FUNCTION is_premium_user IS 'Checks if user has an active premium plan (lite or unlimited)';
