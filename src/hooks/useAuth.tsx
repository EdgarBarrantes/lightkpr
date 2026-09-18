import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: AuthError | null;
  /** True when the account has a verified MFA factor but this session is still at AAL1. */
  mfaRequired: boolean;
  /** True once the assurance level for the current session has been determined. */
  mfaChecked: boolean;
}

export interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  /** Re-evaluates the MFA assurance level (call after a successful MFA verification). */
  refreshMfaStatus: () => Promise<void>;
}

const initialState: AuthState = {
  user: null,
  session: null,
  loading: true,
  error: null,
  mfaRequired: false,
  mfaChecked: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function evaluateMfa(): Promise<boolean> {
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data) return false;
    return data.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState);

  const applySession = useCallback(async (session: Session | null) => {
    if (!session) {
      setState((prev) => ({ ...prev, user: null, session: null, loading: false, mfaRequired: false, mfaChecked: true }));
      return;
    }
    const mfaRequired = await evaluateMfa();
    setState((prev) => ({ ...prev, user: session.user, session, loading: false, mfaRequired, mfaChecked: true }));
  }, []);

  useEffect(() => {
    let cancelled = false;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) throw error;
        return applySession(data.session);
      })
      .catch((error) => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, user: null, session: null, loading: false, error: error as AuthError, mfaChecked: true }));
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      switch (event) {
        case 'SIGNED_OUT':
          void applySession(null);
          break;
        case 'SIGNED_IN':
        case 'TOKEN_REFRESHED':
        case 'USER_UPDATED':
        case 'MFA_CHALLENGE_VERIFIED':
          void applySession(session);
          break;
        default:
          break;
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [applySession]);

  const run = useCallback(async (fn: () => Promise<{ error: AuthError | null }>) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const { error } = await fn();
      if (error) throw error;
    } catch (error) {
      setState((prev) => ({ ...prev, error: error as AuthError }));
    } finally {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  const signIn = useCallback(
    (email: string, password: string) => run(() => supabase.auth.signInWithPassword({ email, password })),
    [run]
  );

  const signUp = useCallback(
    (email: string, password: string) =>
      run(() =>
        supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
        })
      ),
    [run]
  );

  const signOut = useCallback(() => run(() => supabase.auth.signOut()), [run]);

  const resetPassword = useCallback(
    (email: string) =>
      run(() => supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/account/security` })),
    [run]
  );

  const refreshMfaStatus = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await applySession(data.session);
  }, [applySession]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signUp, signOut, resetPassword, refreshMfaStatus }),
    [state, signIn, signUp, signOut, resetPassword, refreshMfaStatus]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const noop = async () => {};

/**
 * Access the authenticated user and auth actions. Must be used inside <AuthProvider>.
 * Outside a provider (e.g. isolated component tests) it returns a signed-out state.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx) return ctx;
  return {
    ...initialState,
    loading: false,
    mfaChecked: true,
    signIn: noop,
    signUp: noop,
    signOut: noop,
    resetPassword: noop,
    refreshMfaStatus: noop,
  };
}
