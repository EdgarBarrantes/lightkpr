import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';

const ONBOARDING_COMPLETED_KEY = 'lightkpr_onboarding_completed';

export function useOnboarding() {
  const { user } = useAuth();
  const [shouldShowOnboarding, setShouldShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      setShouldShowOnboarding(false);
      return;
    }

    // Check if user has completed onboarding
    const onboardingCompleted = localStorage.getItem(
      `${ONBOARDING_COMPLETED_KEY}_${user.id}`
    );

    // Show onboarding if user hasn't completed it
    setShouldShowOnboarding(!onboardingCompleted);
    setIsLoading(false);
  }, [user]);

  const completeOnboarding = () => {
    if (user) {
      localStorage.setItem(`${ONBOARDING_COMPLETED_KEY}_${user.id}`, 'true');
      setShouldShowOnboarding(false);
    }
  };

  const resetOnboarding = () => {
    if (user) {
      localStorage.removeItem(`${ONBOARDING_COMPLETED_KEY}_${user.id}`);
      setShouldShowOnboarding(true);
    }
  };

  return {
    shouldShowOnboarding,
    isLoading,
    completeOnboarding,
    resetOnboarding,
  };
}
