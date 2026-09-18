-- Migration 015: Server-side entitlements
-- Date: 2026-09-18
--
-- Paid plans are activated only by server-side code (PayPal order verification in
-- api/paypal-capture.ts and the Stripe webhook edge function) using the service role.
-- Browser clients lose every write policy on subscriptions and payment_history, so a
-- user can no longer insert an "active unlimited" row for themselves. Plan lookups use
-- plan_for_user() (migration 014) instead of user-editable user_metadata.
-- Idempotent.

-- subscriptions / payment_history: written only by server-side code (service role)
DROP POLICY IF EXISTS "Users can insert their own subscriptions" ON subscriptions;
DROP POLICY IF EXISTS "Users can update their own subscriptions" ON subscriptions;
DROP POLICY IF EXISTS "Users can insert their own payment history" ON payment_history;
ALTER TABLE payment_history ADD COLUMN IF NOT EXISTS paypal_order_id text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_history_paypal_order_id
  ON payment_history(paypal_order_id) WHERE paypal_order_id IS NOT NULL;


