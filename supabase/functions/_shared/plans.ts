// Server-side plan catalogue for the Stripe edge functions.
// Prices come from here (and from Stripe price ids in secrets), never from the request.

export type PlanType = 'lite' | 'unlimited';

export interface ServerPlan {
  /** Amount in the smallest currency unit (cents). */
  amount: number;
  currency: 'usd';
  isSubscription: boolean;
  /** Name of the secret holding the Stripe price id for subscriptions. */
  priceIdEnv?: string;
}

export const SERVER_PLANS: Record<PlanType, ServerPlan> = {
  lite: { amount: 2900, currency: 'usd', isSubscription: false },
  unlimited: { amount: 9900, currency: 'usd', isSubscription: true, priceIdEnv: 'STRIPE_UNLIMITED_PRICE_ID' },
};

export function parsePlanType(value: unknown): PlanType | null {
  return value === 'lite' || value === 'unlimited' ? value : null;
}

/** Minimum amount that must have been paid for a plan, in cents. */
export function minimumAmountFor(plan: PlanType): number {
  return SERVER_PLANS[plan].amount;
}
