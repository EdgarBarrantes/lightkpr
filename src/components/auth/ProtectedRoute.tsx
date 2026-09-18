import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { TwoFactorVerify } from './TwoFactorVerify';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Requires a signed-in user. When the account has a verified MFA factor, the session must
 * also have completed the MFA challenge (AAL2) before any protected page renders.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading, mfaRequired, mfaChecked, refreshMfaStatus, signOut } = useAuth();
  const location = useLocation();

  if (loading || (user && !mfaChecked)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  if (mfaRequired) {
    return <TwoFactorVerify onSuccess={refreshMfaStatus} onCancel={signOut} />;
  }

  return <>{children}</>;
}
