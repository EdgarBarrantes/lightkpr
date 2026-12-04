import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Footer } from './Footer';
import { ThemeToggle } from '../common/ThemeToggle';
import { accountsOpen } from '../../config/supabase';

interface LayoutProps {
  children: React.ReactNode;
}

interface AccountPreviewProps {
  onClose: () => void;
}

function AccountPreview({ onClose }: AccountPreviewProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/signin');
  };

  return (
    <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 dark:ring-gray-700 z-50">
      <div className="px-4 py-3 border-b dark:border-gray-700">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Account</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{user?.email || user?.user_metadata?.username}</p>
      </div>

      <div className="py-2">
        <Link
          to="/account"
          onClick={onClose}
          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Settings
        </Link>
        <Link
          to="/account/security"
          onClick={onClose}
          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Security
        </Link>
        <Link
          to="/account/storage"
          onClick={onClose}
          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Storage Options
        </Link>
        <Link
          to="/account/billing"
          onClick={onClose}
          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Billing
        </Link>
        <Link
          to="/notifications"
          onClick={onClose}
          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Notifications
        </Link>
      </div>

      <div className="border-t dark:border-gray-700 py-2">
        <button
          onClick={handleSignOut}
          className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function Layout({ children }: LayoutProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountPreviewOpen, setIsAccountPreviewOpen] = useState(false);
  const location = useLocation();
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);

  // Close menus on location change
  useEffect(() => {
    setIsAccountPreviewOpen(false);
    setIsMobileMenuOpen(false);
  }, [location]);

  // Handle click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        accountDropdownRef.current &&
        accountButtonRef.current &&
        !accountDropdownRef.current.contains(event.target as Node) &&
        !accountButtonRef.current.contains(event.target as Node)
      ) {
        setIsAccountPreviewOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/signin');
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col">
      <nav className="bg-white dark:bg-gray-800 shadow-sm relative z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Link
                  to="/welcome"
                  className="flex items-center text-xl font-bold text-navy-700 dark:text-navy-400"
                >
                  <img
                    src="/favicon.ico"
                    alt="Lightkpr - Legacy Protection"
                    className="h-8 w-8 mr-2"
                  />
                  Lightkpr
                </Link>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                {user ? (
                  <>
                    <Link
                      to="/beacons"
                      className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      My Beacons
                    </Link>
                    <Link
                      to="/beacons/new"
                      className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      Light a Beacon
                    </Link>
                    <Link
                      to="/contacts"
                      className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      Contacts
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/light"
                      className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      Light a Beacon
                    </Link>
                  </>
                )}
                <Link
                  to="/restore"
                  className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  Restore Beacon
                </Link>
                <Link
                  to="/how-it-works"
                  className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  How it works
                </Link>
                {!user && (
                  <Link
                    to="/pricing"
                    className="border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Pricing
                  </Link>
                )}
              </div>
            </div>
            <div className="flex items-center">
              {user ? (
                <>
                  <div className="hidden sm:flex sm:items-center sm:ml-6 sm:space-x-4">
                    <ThemeToggle />
                    <div className="relative">
                      <button
                        ref={accountButtonRef}
                        onClick={() =>
                          setIsAccountPreviewOpen(!isAccountPreviewOpen)
                        }
                        className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
                      >
                        <span>
                          {user.email || user.user_metadata?.username}
                        </span>
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                      <div ref={accountDropdownRef}>
                        {isAccountPreviewOpen && (
                          <AccountPreview
                            onClose={() => setIsAccountPreviewOpen(false)}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="hidden sm:flex items-center space-x-4">
                  <ThemeToggle />
                  <Link
                    to="/signin"
                    className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    className="bg-navy-700 dark:bg-navy-600 text-white hover:bg-navy-800 dark:hover:bg-navy-700 px-4 py-2 rounded-md text-sm font-medium"
                  >
                    Protect Your Legacy
                  </Link>
                </div>
              )}
              <div className="sm:hidden">
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="inline-flex items-center justify-center p-2 rounded-lg text-navy-600 dark:text-navy-400 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 transition-colors duration-200"
                  aria-expanded={isMobileMenuOpen}
                  aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                >
                  {!isMobileMenuOpen ? (
                    <svg
                      className="block h-7 w-7"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="block h-7 w-7"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          className={`sm:hidden overflow-hidden transition-all duration-300 ease-in-out ${
            isMobileMenuOpen ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="px-4 pt-2 pb-6 space-y-2 bg-gradient-to-b from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 border-t border-gray-100 dark:border-gray-700">
            {/* Main Navigation */}
            <div className="space-y-1">
              <Link
                to="/how-it-works"
                className="flex items-center px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="h-5 w-5 mr-3 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                How it works
              </Link>

              {user ? (
                <>
                  <Link
                    to="/beacons"
                    className="flex items-center px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg className="h-5 w-5 mr-3 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    My Beacons
                  </Link>
                  <Link
                    to="/beacons/new"
                    className="flex items-center px-4 py-3 text-base font-semibold text-white bg-gradient-to-r from-navy-700 to-navy-900 dark:from-navy-600 dark:to-navy-800 hover:from-navy-800 hover:to-navy-950 dark:hover:from-navy-700 dark:hover:to-navy-900 rounded-lg shadow-md transition-all duration-200 active:scale-95"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Protect Another Asset
                  </Link>
                  <Link
                    to="/contacts"
                    className="flex items-center px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg className="h-5 w-5 mr-3 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    Contacts
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/pricing"
                    className="flex items-center px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg className="h-5 w-5 mr-3 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Pricing
                  </Link>
                  <Link
                    to="/light"
                    className="flex items-center px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <svg className="h-5 w-5 mr-3 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    Protect Your Legacy
                  </Link>
                </>
              )}

              <Link
                to="/restore"
                className="flex items-center px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="h-5 w-5 mr-3 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Access Your Legacy
              </Link>
            </div>

            {/* Theme Toggle */}
            <div className="pt-4 border-t-2 border-gray-200 dark:border-gray-700">
              <div className="px-4 py-3">
                <ThemeToggle />
              </div>
            </div>

            {/* Account Section */}
            {user ? (
              <div className="pt-4 border-t-2 border-gray-200 dark:border-gray-700 space-y-1">
                <div className="px-4 py-2">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Account</p>
                </div>
                <Link
                  to="/account"
                  className="flex items-center px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <svg className="h-5 w-5 mr-3 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Settings
                </Link>
                <Link
                  to="/account/billing"
                  className="flex items-center px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-navy-900 dark:hover:text-navy-200 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <svg className="h-5 w-5 mr-3 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  Billing
                </Link>
                <button
                  onClick={() => {
                    handleSignOut();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center w-full px-4 py-3 text-sm font-medium text-red-700 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all duration-200"
                >
                  <svg className="h-5 w-5 mr-3 text-red-600 dark:text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="pt-4 border-t-2 border-gray-200 dark:border-gray-700 space-y-2">
                <Link
                  to="/signin"
                  className="flex items-center justify-center px-4 py-3 text-base font-medium text-navy-700 dark:text-navy-400 bg-white dark:bg-gray-800 border-2 border-navy-700 dark:border-navy-500 hover:bg-navy-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200 active:scale-95"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="flex items-center justify-center px-4 py-3 text-base font-semibold text-white bg-gradient-to-r from-navy-700 to-navy-900 dark:from-navy-600 dark:to-navy-800 hover:from-navy-800 hover:to-navy-950 dark:hover:from-navy-700 dark:hover:to-navy-900 rounded-lg shadow-md transition-all duration-200 active:scale-95"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Start Protecting Your Legacy
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      {!accountsOpen && (
        <div className="bg-amber-50 dark:bg-amber-900/30 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 text-sm text-center px-4 py-2">
          The LightKPR service is not up yet: accounts, check-ins and automatic release are coming soon.
          The free version works now:{' '}
          <Link to="/light" className="font-medium underline">light a beacon</Link> and{' '}
          <Link to="/restore" className="font-medium underline">restore it</Link>, all in your browser.
        </div>
      )}

      <main className="py-10 flex-grow">
        <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">{children}</div>
      </main>

      <Footer />
    </div>
  );
}