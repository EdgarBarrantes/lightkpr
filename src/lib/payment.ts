import { supabase } from '../config/supabase';

export interface PaymentData {
  orderId: string;
  payerId?: string;
  amount: number;
  planType: 'lite' | 'unlimited';
  isSubscription: boolean;
}

/**
 * Process a payment and activate the user's subscription
 */
export async function processPayment(userId: string, paymentData: PaymentData) {
  try {
    // Calculate expiration date based on plan type
    const expiresAt = paymentData.isSubscription
      ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
      : null; // One-time purchases don't expire

    // 1. Create or update subscription
    const { data: existingSubscription } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', userId)
      .eq('plan_type', paymentData.planType)
      .eq('status', 'active')
      .single();

    let subscriptionId: string;

    if (existingSubscription) {
      // Update existing subscription
      const { data: updatedSubscription, error: updateError } = await supabase
        .from('subscriptions')
        .update({
          status: 'active',
          expires_at: expiresAt,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingSubscription.id)
        .select('id')
        .single();

      if (updateError) throw updateError;
      subscriptionId = updatedSubscription.id;
    } else {
      // Create new subscription
      const { data: newSubscription, error: insertError } = await supabase
        .from('subscriptions')
        .insert({
          user_id: userId,
          plan_type: paymentData.planType,
          status: 'active',
          paypal_subscription_id: paymentData.orderId,
          paypal_payer_id: paymentData.payerId,
          amount_paid: paymentData.amount,
          currency: 'USD',
          expires_at: expiresAt
        })
        .select('id')
        .single();

      if (insertError) throw insertError;
      subscriptionId = newSubscription.id;
    }

    // 2. Record payment in payment history
    const { error: paymentError } = await supabase
      .from('payment_history')
      .insert({
        user_id: userId,
        subscription_id: subscriptionId,
        transaction_id: paymentData.orderId,
        paypal_order_id: paymentData.orderId,
        amount: paymentData.amount,
        currency: 'USD',
        status: 'completed',
        plan_type: paymentData.planType,
        payment_method: 'paypal'
      });

    if (paymentError) throw paymentError;

    // 3. Update user metadata to reflect premium status
    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        isPremium: true,
        plan: paymentData.planType,
        nextBillingDate: expiresAt?.toISOString()
      }
    });

    if (metadataError) throw metadataError;

    return {
      success: true,
      subscriptionId,
      expiresAt
    };
  } catch (error) {
    console.error('Payment processing error:', error);
    throw error;
  }
}

/**
 * Check if a user has an active premium subscription
 */
export async function checkPremiumStatus(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('plan_type, status, expires_at')
      .eq('user_id', userId)
      .eq('status', 'active')
      .in('plan_type', ['lite', 'unlimited'])
      .single();

    if (error) return false;
    if (!data) return false;

    // Check if subscription hasn't expired
    if (data.expires_at) {
      const expiresAt = new Date(data.expires_at);
      if (expiresAt < new Date()) {
        // Subscription has expired, update status
        await supabase
          .from('subscriptions')
          .update({ status: 'expired' })
          .eq('user_id', userId)
          .eq('status', 'active');
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error checking premium status:', error);
    return false;
  }
}

/**
 * Get user's active subscription details
 */
export async function getActiveSubscription(userId: string) {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching subscription:', error);
    return null;
  }
}

/**
 * Get user's payment history
 */
export async function getPaymentHistory(userId: string) {
  try {
    const { data, error } = await supabase
      .from('payment_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching payment history:', error);
    return [];
  }
}
