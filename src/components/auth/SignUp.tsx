import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { SEO } from '../common/SEO';
import { SocialLogin } from './SocialLogin';

interface SignUpState {
  email: string;
  password: string;
  confirmPassword: string;
  validationError: string | null;
  isEmailSent: boolean;
}

export function SignUp() {
  const { signUp, error, loading } = useAuth();
  const [formState, setFormState] = useState<SignUpState>({
    email: '',
    password: '',
    confirmPassword: '',
    validationError: null,
    isEmailSent: false
  });

  // Handle Enter key in password field
  const handleKeyDown = (e: React.KeyboardEvent, field: 'email' | 'password' | 'confirmPassword') => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (field === 'email') {
        document.getElementById('password')?.focus();
      } else if (field === 'password') {
        document.getElementById('confirm-password')?.focus();
      } else if (field === 'confirmPassword') {
        handleSubmit(e as any);
      }
    }
  };

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (!/[A-Z]/.test(password)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(password)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/[0-9]/.test(password)) {
      return 'Password must contain at least one number';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { email, password, confirmPassword } = formState;

    // Reset validation errors
    setFormState(prev => ({ ...prev, validationError: null }));

    // Validate password match
    if (password !== confirmPassword) {
      setFormState(prev => ({ ...prev, validationError: 'Passwords do not match' }));
      return;
    }

    // Validate password strength
    const passwordError = validatePassword(password);
    if (passwordError) {
      setFormState(prev => ({ ...prev, validationError: passwordError }));
      return;
    }

    try {
      await signUp(email, password);
      setFormState(prev => ({ ...prev, isEmailSent: true }));
    } catch (err) {
      // Error is handled by useAuth hook
    }
  };

  if (formState.isEmailSent) {
    return (
      <>
        <SEO
          title="Email Confirmation - Lightkpr"
          description="Please check your email to confirm your Lightkpr account. Once confirmed, you can start securing your digital legacy."
          type="website"
          noindex={true}
          additionalMetaTags={[
            { name: 'robots', content: 'noindex, nofollow' },
            { name: 'googlebot', content: 'noindex, nofollow' }
          ]}
        />
        <div className="min-h-[calc(100vh-144px)] flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8 bg-white dark:bg-gray-800 p-8 rounded-lg shadow">
            <div className="text-center">
              <svg
                className="mx-auto h-12 w-12 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">Check your email</h2>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                We've sent a confirmation link to <strong>{formState.email}</strong>
              </p>
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                Click the link in the email to activate your account. If you don't see the email, check your spam folder.
              </p>
              <div className="mt-6">
                <Link
                  to="/signin"
                  className="text-navy-600 dark:text-navy-400 hover:text-navy-500 dark:hover:text-navy-300 font-medium"
                >
                  Return to sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO
        title="Create Account - Lightkpr"
        description="Sign up for Lightkpr to start protecting your sensitive information with our secure secret sharing service. Create your first beacon today."
        type="website"
        noindex={true}
        additionalMetaTags={[
          { name: 'robots', content: 'noindex, nofollow' },
          { name: 'googlebot', content: 'noindex, nofollow' }
        ]}
      />
      <div className="min-h-[calc(100vh-144px)] flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
              Create your account
            </h2>
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
              Or{' '}
              <Link to="/signin" className="font-medium text-navy-600 dark:text-navy-400 hover:text-navy-500 dark:hover:text-navy-300">
                sign in to your account
              </Link>
            </p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="rounded-md shadow-sm -space-y-px">
              <div>
                <label htmlFor="email-address" className="sr-only">
                  Email address
                </label>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-800 rounded-t-md focus:outline-none focus:ring-navy-500 focus:border-navy-500 focus:z-10 sm:text-xl"
                  placeholder="Email address"
                  value={formState.email}
                  onChange={(e) => setFormState(prev => ({ ...prev, email: e.target.value }))}
                  onKeyDown={(e) => handleKeyDown(e, 'email')}
                />
              </div>
              <div>
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-navy-500 focus:border-navy-500 focus:z-10 sm:text-xl"
                  placeholder="Password"
                  value={formState.password}
                  onChange={(e) => setFormState(prev => ({ ...prev, password: e.target.value }))}
                  onKeyDown={(e) => handleKeyDown(e, 'password')}
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="sr-only">
                  Confirm Password
                </label>
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-800 rounded-b-md focus:outline-none focus:ring-navy-500 focus:border-navy-500 focus:z-10 sm:text-xl"
                  placeholder="Confirm Password"
                  value={formState.confirmPassword}
                  onChange={(e) => setFormState(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  onKeyDown={(e) => handleKeyDown(e, 'confirmPassword')}
                />
              </div>
            </div>

            {/* Password requirements */}
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p className="font-medium mb-1">Password requirements:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-500 dark:text-gray-400">
                <li>At least 8 characters long</li>
                <li>Contains at least one uppercase letter</li>
                <li>Contains at least one lowercase letter</li>
                <li>Contains at least one number</li>
              </ul>
            </div>

            {(error || formState.validationError) && (
              <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400 dark:text-red-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-700 dark:text-red-400">
                      {formState.validationError || error?.message}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className={`group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 ${
                  loading ? 'opacity-75 cursor-not-allowed' : ''
                }`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating account...
                  </>
                ) : (
                  'Create account'
                )}
              </button>
            </div>
          </form>

          <SocialLogin mode="signup" />
        </div>
      </div>
    </>
  );
} 