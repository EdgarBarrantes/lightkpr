import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../config/supabase';
import { useAuth } from './useAuth';

export type PlanType = 'free' | 'lite' | 'unlimited';

export interface SubscriptionState {
  plan: PlanType;
  isPremium: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
}

/**
 * The user's effective plan, as decided by the server (subscriptions table via the
 * plan_for_user() function). Never derived from user_metadata, which users can edit.
 */
export function useSubscription(): SubscriptionState {
  const { user } = useAuth();
  const [plan, setPlan] = useState<PlanType>('free');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setPlan('free');
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('plan_for_user', { p_user_id: user.id });
      if (error) throw error;
      setPlan(data === 'lite' || data === 'unlimited' ? data : 'free');
    } catch (error) {
      console.error('Failed to load subscription plan:', error);
      setPlan('free');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { plan, isPremium: plan !== 'free', loading, refresh };
}
