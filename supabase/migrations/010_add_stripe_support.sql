-- Migration: Add Stripe Support to Payment Tables
-- Date: 2025-11-18
-- Description: Adds Stripe-specific columns to subscriptions and payment_history tables

-- Add Stripe columns to subscriptions table
ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
  ADD COLUMN IF NOT EXISTS stripe_customer_id text;

-- Add Stripe columns to payment_history table
ALTER TABLE payment_history
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text;

-- Create indexes for Stripe fields
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id
  ON subscriptions(stripe_subscription_id);

CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer_id
  ON subscriptions(stripe_customer_id);

CREATE INDEX IF NOT EXISTS idx_payment_history_stripe_payment_intent_id
  ON payment_history(stripe_payment_intent_id);

-- Add comments for documentation
COMMENT ON COLUMN subscriptions.stripe_subscription_id IS 'Stripe subscription ID for recurring payments';
COMMENT ON COLUMN subscriptions.stripe_customer_id IS 'Stripe customer ID for the user';
COMMENT ON COLUMN payment_history.stripe_payment_intent_id IS 'Stripe PaymentIntent ID for one-time payments';
