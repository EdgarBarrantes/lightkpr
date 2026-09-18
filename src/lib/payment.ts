import { supabase } from '../config/supabase';
import type { PlanId } from '../config/plans';

export interface SubscriptionRecord {
  id: string;
  user_id: string;
  plan_type: PlanId;
  status: 'active' | 'cancelled' | 'expired' | 'pending';
  expires_at: string | null;
  created_at: string;
  stripe_subscription_id?: string | null;
  stripe_customer_id?: string | null;
}

export interface PaymentRecord {
  id: string;
  created_at: string;
  plan_type: string;
  amount: number;
  currency: string;
  status: string;
  payment_method?: string;
}

async function authHeader(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    throw new Error('You must be signed in');
  }
  return { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' };
}

/**
 * Asks the server to verify a captured PayPal order and activate the plan. Entitlements
 * are only ever written server-side after PayPal confirms the payment.
 */
export async function confirmPayPalOrder(orderId: string, planId: PlanId): Promise<{ plan: PlanId; expiresAt: string | null }> {
  const response = await fetch('/api/paypal-capture', {
    method: 'POST',
    headers: await authHeader(),
    body: JSON.stringify({ orderId, planId }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Payment verification failed');
  }
  return { plan: data.plan, expiresAt: data.expiresAt ?? null };
}

/** The plan the database considers active for the user. */
export async function getCurrentPlan(userId: string): Promise<PlanId> {
  const { data, error } = await supabase.rpc('plan_for_user', { p_user_id: userId });
  if (error) {
    console.error('Error resolving plan:', error);
    return 'free';
  }
  return data === 'lite' || data === 'unlimited' ? data : 'free';
}

export async function checkPremiumStatus(userId: string): Promise<boolean> {
  return (await getCurrentPlan(userId)) !== 'free';
}

/** Most recent active subscription row, if any. */
export async function getActiveSubscription(userId: string): Promise<SubscriptionRecord | null> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error('Error fetching subscription:', error);
    return null;
  }
  return data as SubscriptionRecord | null;
}

export async function getPaymentHistory(userId: string): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from('payment_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching payment history:', error);
    return [];
  }
  return (data || []) as PaymentRecord[];
}
