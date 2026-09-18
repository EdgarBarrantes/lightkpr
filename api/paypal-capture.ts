import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, HttpError, readJsonBody, requireString, sendError } from '../server/lib/http';
import { authenticateRequest, getAdminClient } from '../server/lib/auth';

/** Server-side source of truth for what each plan costs. Must match src/config/plans.ts. */
const PLANS: Record<string, { amount: string; currency: string; isSubscription: boolean }> = {
  lite: { amount: '29.00', currency: 'USD', isSubscription: false },
  unlimited: { amount: '99.00', currency: 'USD', isSubscription: true },
};

interface Body extends Record<string, unknown> {
  orderId: string;
  planId: string;
}

function paypalBaseUrl(): string {
  return process.env.PAYPAL_ENVIRONMENT === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
}

async function paypalAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID || process.env.VITE_PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !secret) {
    throw new HttpError(503, 'PayPal is not configured on the server');
  }
  const response = await fetch(`${paypalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!response.ok) {
    throw new HttpError(502, 'Could not authenticate with PayPal');
  }
  const data = (await response.json()) as { access_token: string };
  return data.access_token;
}

interface PayPalOrder {
  id: string;
  status: string;
  payer?: { payer_id?: string; email_address?: string };
  purchase_units?: Array<{
    amount?: { value?: string; currency_code?: string };
    custom_id?: string;
    payments?: { captures?: Array<{ id: string; status: string; amount?: { value?: string; currency_code?: string } }> };
  }>;
}

/**
 * Verifies a PayPal order with PayPal's API before granting a plan. The browser is never
 * trusted with entitlement decisions: it only tells us which order id to look at.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateRequest(req);
    const body = readJsonBody<Body>(req);
    const orderId = requireString(body.orderId, 'orderId', 64);
    const planId = requireString(body.planId, 'planId', 32);
    const plan = PLANS[planId];
    if (!plan) {
      throw new HttpError(400, 'Unknown plan');
    }
    if (!/^[A-Z0-9-]+$/i.test(orderId)) {
      throw new HttpError(400, 'Invalid order id');
    }

    const token = await paypalAccessToken();
    const orderResponse = await fetch(`${paypalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (orderResponse.status === 404) {
      throw new HttpError(404, 'Order not found');
    }
    if (!orderResponse.ok) {
      throw new HttpError(502, 'Could not verify order with PayPal');
    }
    const order = (await orderResponse.json()) as PayPalOrder;

    const capture = order.purchase_units?.[0]?.payments?.captures?.find((c) => c.status === 'COMPLETED');
    if (order.status !== 'COMPLETED' || !capture) {
      throw new HttpError(402, 'Payment has not been completed');
    }
    const amount = capture.amount ?? order.purchase_units?.[0]?.amount;
    if (amount?.currency_code !== plan.currency || Number(amount?.value) < Number(plan.amount)) {
      throw new HttpError(402, 'Payment amount does not match the selected plan');
    }
    if (order.purchase_units?.[0]?.custom_id && order.purchase_units[0].custom_id !== user.id) {
      throw new HttpError(403, 'This order belongs to a different account');
    }

    const admin = getAdminClient();

    // Idempotency: an order can only ever be redeemed once.
    const { data: existing } = await admin
      .from('payment_history')
      .select('id, user_id')
      .eq('transaction_id', capture.id)
      .maybeSingle();
    if (existing && existing.user_id !== user.id) {
      throw new HttpError(409, 'This payment has already been used by another account');
    }

    const expiresAt = plan.isSubscription ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() : null;

    const { data: subscription, error: subError } = await admin
      .from('subscriptions')
      .upsert(
        {
          user_id: user.id,
          plan_type: planId,
          status: 'active',
          paypal_subscription_id: order.id,
          paypal_payer_id: order.payer?.payer_id ?? null,
          amount_paid: Number(amount?.value),
          currency: plan.currency,
          expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,plan_type,status' }
      )
      .select('id')
      .single();
    if (subError) {
      throw subError;
    }

    if (!existing) {
      const { error: historyError } = await admin.from('payment_history').insert({
        user_id: user.id,
        subscription_id: subscription.id,
        transaction_id: capture.id,
        paypal_order_id: order.id,
        amount: Number(amount?.value),
        currency: plan.currency,
        status: 'completed',
        plan_type: planId,
        payment_method: 'paypal',
      });
      if (historyError) {
        throw historyError;
      }
    }

    return res.status(200).json({ success: true, plan: planId, expiresAt });
  } catch (error) {
    sendError(res, error, 'Payment verification failed');
  }
}
