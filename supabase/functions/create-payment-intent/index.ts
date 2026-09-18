import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.5.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';
import { SERVER_PLANS, parsePlanType } from '../_shared/plans.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_URL') || '',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  Vary: 'Origin',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

/**
 * Creates a PaymentIntent for a one-time plan purchase. The amount is taken from the
 * server-side plan catalogue; the request only names the plan.
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      return json({ error: 'User not authenticated' }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const planType = parsePlanType(body.planType);
    if (!planType) {
      return json({ error: 'Unknown plan' }, 400);
    }
    const plan = SERVER_PLANS[planType];
    if (plan.isSubscription) {
      return json({ error: 'This plan is a subscription; use create-subscription' }, 400);
    }

    let customerId: string;
    const { data: subscription } = await supabaseClient
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .not('stripe_customer_id', 'is', null)
      .limit(1)
      .maybeSingle();

    if (subscription?.stripe_customer_id) {
      customerId = subscription.stripe_customer_id;
    } else {
      const customer = await stripe.customers.create({ email: user.email, metadata: { supabase_user_id: user.id } });
      customerId = customer.id;
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: plan.amount,
      currency: plan.currency,
      customer: customerId,
      metadata: { supabase_user_id: user.id, planType },
      automatic_payment_methods: { enabled: true },
    });

    return json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id, customerId });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    return json({ error: 'Could not create payment' }, 400);
  }
});
