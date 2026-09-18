import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.5.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';
import { minimumAmountFor, parsePlanType, SERVER_PLANS } from '../_shared/plans.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

function planFromMetadata(metadata: Stripe.Metadata | null | undefined) {
  return parsePlanType(metadata?.planType);
}

/**
 * Stripe is the only party that can activate a paid plan: entitlements are written here
 * (service role) after the signed webhook confirms the payment. The browser never writes
 * subscriptions or payment history.
 */
serve(async (req) => {
  const signature = req.headers.get('stripe-signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

  if (!signature || !webhookSecret) {
    return new Response('Missing signature or webhook secret', { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const body = await req.text();
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    return new Response(JSON.stringify({ error: 'Invalid signature' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    console.log('Webhook event type:', event.type);

    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdate(event.data.object as Stripe.Subscription);
        break;
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return new Response(JSON.stringify({ error: 'Webhook processing failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

/** One-time purchases (Lite). Subscription invoices are handled through subscription events. */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const userId = paymentIntent.metadata.supabase_user_id || paymentIntent.metadata.userId;
  const planType = planFromMetadata(paymentIntent.metadata);
  if (!userId || !planType) {
    console.log('Payment intent without plan metadata, ignoring');
    return;
  }
  if (paymentIntent.currency.toLowerCase() !== SERVER_PLANS[planType].currency || paymentIntent.amount_received < minimumAmountFor(planType)) {
    console.error(`Payment ${paymentIntent.id} does not cover plan ${planType}; not activating`);
    return;
  }

  const { data: subscription, error: subError } = await supabaseAdmin
    .from('subscriptions')
    .upsert(
      {
        user_id: userId,
        plan_type: planType,
        status: 'active',
        stripe_customer_id: typeof paymentIntent.customer === 'string' ? paymentIntent.customer : null,
        amount_paid: paymentIntent.amount_received / 100,
        currency: paymentIntent.currency.toUpperCase(),
        expires_at: planType === 'unlimited' ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,plan_type,status' }
    )
    .select('id')
    .single();
  if (subError) {
    throw subError;
  }

  const { error: historyError } = await supabaseAdmin.from('payment_history').upsert(
    {
      user_id: userId,
      subscription_id: subscription.id,
      transaction_id: paymentIntent.id,
      stripe_payment_intent_id: paymentIntent.id,
      amount: paymentIntent.amount_received / 100,
      currency: paymentIntent.currency.toUpperCase(),
      status: 'completed',
      plan_type: planType,
      payment_method: 'stripe',
    },
    { onConflict: 'transaction_id' }
  );
  if (historyError) {
    throw historyError;
  }
  console.log(`Activated ${planType} for user ${userId}`);
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  console.error(`Payment failed for intent ${paymentIntent.id}`);
  await supabaseAdmin
    .from('payment_history')
    .update({ status: 'failed' })
    .eq('stripe_payment_intent_id', paymentIntent.id);
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const userId = subscription.metadata.supabase_user_id || subscription.metadata.userId;
  const planType = planFromMetadata(subscription.metadata) ?? 'unlimited';
  if (!userId) {
    console.error('Missing userId in subscription metadata');
    return;
  }

  const status =
    subscription.status === 'active' || subscription.status === 'trialing'
      ? 'active'
      : subscription.status === 'canceled'
        ? 'cancelled'
        : 'pending';

  const { error } = await supabaseAdmin.from('subscriptions').upsert(
    {
      user_id: userId,
      plan_type: planType,
      status,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer as string,
      expires_at: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,plan_type,status' }
  );
  if (error) {
    throw error;
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const { error } = await supabaseAdmin
    .from('subscriptions')
    .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
    .eq('stripe_subscription_id', subscription.id);
  if (error) {
    throw error;
  }
}
