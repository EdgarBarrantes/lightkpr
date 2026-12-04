import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Layout } from './components/layout/Layout';
import { SignIn } from './components/auth/SignIn';
import { SignUp } from './components/auth/SignUp';
import { EmailConfirmed } from './components/auth/EmailConfirmed';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { SecretList } from './components/secret/SecretList';
import { CreateSecret } from './components/secret/CreateSecret';
import { PublicCreateSecret } from './components/secret/PublicCreateSecret';
import { RecoverSecret } from './components/secret/RecoverSecret';
import { useAuth } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { Instructions } from './components/Instructions';
import { Welcome } from './components/Welcome';
import { Pricing } from './components/Pricing';
import { PrivacyPolicy } from './components/legal/PrivacyPolicy';
import { TermsOfService } from './components/legal/TermsOfService';
import { RefundPolicy } from './components/legal/RefundPolicy';
import { FAQ } from './components/FAQ';
import { Checkout } from './components/payment/Checkout';
import { Billing } from './components/billing/Billing';
import { StorageOptions } from './components/storage/StorageOptions';
import { AccountSettings } from './components/account/AccountSettings';
import { SecuritySettings } from './components/account/SecuritySettings';
import { ContactManagement } from './components/contacts/ContactManagement';
import { NotificationHistory } from './components/notifications/NotificationHistory';
import { NotificationSettings } from './components/notifications/NotificationSettings';
import { AdminRoute } from './components/admin/AdminRoute';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { UserManagement } from './components/admin/UserManagement';
import { AdminUserManagement } from './components/admin/AdminUserManagement';
import { AuditLogs } from './components/admin/AuditLogs';
import { NotFound } from './components/NotFound';
import { SecurityAudit } from './components/SecurityAudit';
import { ScrollToTop } from './components/common/ScrollToTop';
import { AccountsNotOpen } from './components/auth/AccountsNotOpen';
import { accountsOpen } from './config/supabase';

function App() {
  const { user } = useAuth();

  return (
    <HelmetProvider>
      <ThemeProvider>
        <Router>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route
              path="/"
              element={
                user ? (
                  <Navigate to="/beacons" replace />
                ) : (
                  <Navigate to="/welcome" replace />
                )
              }
            />
            <Route
              path="/signin"
              element={!accountsOpen ? <AccountsNotOpen /> : user ? <Navigate to="/beacons" replace /> : <SignIn />}
            />
            <Route
              path="/signup"
              element={!accountsOpen ? <AccountsNotOpen /> : user ? <Navigate to="/beacons" replace /> : <SignUp />}
            />
            <Route
              path="/auth/confirm"
              element={<EmailConfirmed />}
            />
            <Route
              path="/beacons"
              element={
                <ProtectedRoute>
                  <SecretList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/beacons/new"
              element={
                <ProtectedRoute>
                  <CreateSecret />
                </ProtectedRoute>
              }
            />
            <Route
              path="/light"
              element={user ? <Navigate to="/beacons/new" replace /> : <PublicCreateSecret />}
            />
            <Route
              path="/restore"
              element={<RecoverSecret />}
            />
            <Route
              path="/how-it-works"
              element={<Instructions />}
            />
            <Route
              path="/welcome"
              element={<Welcome />}
            />
            <Route
              path="/pricing"
              element={<Pricing />}
            />
            <Route
              path="/faq"
              element={<FAQ />}
            />
            <Route
              path="/privacy"
              element={<PrivacyPolicy />}
            />
            <Route
              path="/terms"
              element={<TermsOfService />}
            />
            <Route
              path="/refund-policy"
              element={<RefundPolicy />}
            />
            <Route
              path="/security"
              element={<SecurityAudit />}
            />
            <Route
              path="/checkout/:planId"
              element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <AccountSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account/security"
              element={
                <ProtectedRoute>
                  <SecuritySettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account/billing"
              element={
                <ProtectedRoute>
                  <Billing />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account/storage"
              element={
                <ProtectedRoute>
                  <StorageOptions />
                </ProtectedRoute>
              }
            />
            <Route
              path="/contacts"
              element={
                <ProtectedRoute>
                  <ContactManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications/settings"
              element={
                <ProtectedRoute>
                  <NotificationSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <UserManagement />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/admins"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminUserManagement />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AuditLogs />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            {/* 404 route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
        </Router>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
