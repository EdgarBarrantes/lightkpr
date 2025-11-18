import { loadStripe, Stripe, StripeElements } from '@stripe/stripe-js';
import { supabase } from '../config/supabase';

export class StripeService {
  private static stripePromise: Promise<Stripe | null> | null = null;

  /**
   * Get or initialize Stripe instance
   */
  static getStripe(): Promise<Stripe | null> {
    if (!this.stripePromise) {
      const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      if (!publishableKey) {
        console.error('Stripe publishable key not found');
        return Promise.resolve(null);
      }
      this.stripePromise = loadStripe(publishableKey);
    }
    return this.stripePromise;
  }

  /**
   * Create a payment intent for one-time payments
   */
  static async createPaymentIntent(
    userId: string,
    amount: number,
    planType: 'lite' | 'unlimited',
    currency: string = 'usd'
  ): Promise<{ clientSecret: string; paymentIntentId: string }> {
    try {
      // Call our backend function to create a payment intent
      const { data, error } = await supabase.functions.invoke('create-payment-intent', {
        body: {
          userId,
          amount: Math.round(amount * 100), // Convert to cents
          currency,
          planType,
        },
      });

      if (error) throw error;

      return {
        clientSecret: data.clientSecret,
        paymentIntentId: data.paymentIntentId,
      };
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error('Failed to create payment intent');
    }
  }

  /**
   * Create a subscription for recurring payments
   */
  static async createSubscription(
    userId: string,
    priceId: string,
    planType: 'lite' | 'unlimited'
  ): Promise<{ clientSecret: string; subscriptionId: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('create-subscription', {
        body: {
          userId,
          priceId,
          planType,
        },
      });

      if (error) throw error;

      return {
        clientSecret: data.clientSecret,
        subscriptionId: data.subscriptionId,
      };
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw new Error('Failed to create subscription');
    }
  }

  /**
   * Confirm a payment with Stripe
   */
  static async confirmPayment(
    clientSecret: string,
    elements: StripeElements,
    returnUrl?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const stripe = await this.getStripe();
      if (!stripe) {
        return { success: false, error: 'Stripe not initialized' };
      }

      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl || `${window.location.origin}/checkout/success`,
        },
        redirect: 'if_required',
      });

      if (result.error) {
        return { success: false, error: result.error.message };
      }

      return { success: true };
    } catch (error) {
      console.error('Error confirming payment:', error);
      return { success: false, error: 'Payment confirmation failed' };
    }
  }

  /**
   * Cancel a Stripe subscription
   */
  static async cancelSubscription(subscriptionId: string): Promise<boolean> {
    try {
      const { error } = await supabase.functions.invoke('cancel-subscription', {
        body: { subscriptionId },
      });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error canceling subscription:', error);
      return false;
    }
  }

  /**
   * Retrieve customer portal session URL
   */
  static async getCustomerPortalUrl(userId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase.functions.invoke('create-portal-session', {
        body: { userId },
      });

      if (error) throw error;
      return data.url;
    } catch (error) {
      console.error('Error creating customer portal session:', error);
      return null;
    }
  }

  /**
   * Get Stripe price IDs for plans
   */
  static getPriceIds(): Record<string, string> {
    return {
      lite: import.meta.env.VITE_STRIPE_LITE_PRICE_ID || '',
      unlimited: import.meta.env.VITE_STRIPE_UNLIMITED_PRICE_ID || '',
    };
  }

  /**
   * Validate Stripe configuration
   */
  static isConfigured(): boolean {
    const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
    return !!publishableKey;
  }
}
