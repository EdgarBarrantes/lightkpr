export type PlanId = 'free' | 'lite' | 'unlimited';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  /** Price in USD. */
  price: number;
  period: 'free' | 'one-time' | 'year';
  isSubscription: boolean;
  maxFileBytes: number;
  maxContacts: number;
  arweave: boolean;
}

/**
 * Plan catalogue shared by the pricing page and checkout. The server keeps its own copy
 * of the prices (api/paypal-capture.ts, Stripe prices) and never trusts these values for
 * entitlement decisions.
 */
export const PLANS: Record<PlanId, PlanDefinition> = {
  free: { id: 'free', name: 'Free', price: 0, period: 'free', isSubscription: false, maxFileBytes: 25 * 1024 * 1024, maxContacts: 10, arweave: false },
  lite: { id: 'lite', name: 'Lite', price: 29, period: 'one-time', isSubscription: false, maxFileBytes: 100 * 1024 * 1024, maxContacts: 20, arweave: true },
  unlimited: { id: 'unlimited', name: 'Unlimited', price: 99, period: 'year', isSubscription: true, maxFileBytes: 1024 * 1024 * 1024, maxContacts: 200, arweave: true },
};

export function isPlanId(value: string | undefined): value is PlanId {
  return value === 'free' || value === 'lite' || value === 'unlimited';
}

/** Files are sent through a serverless function for Arweave, which caps the body size. */
export const ARWEAVE_MAX_FILE_BYTES = 3 * 1024 * 1024;
