import React from 'react';
import { Link } from 'react-router-dom';
import { SEO } from './common/SEO';
import { useAuth } from '../hooks/useAuth';
import { keywordCategories } from '../config/seo';

export function Welcome() {
  const { user } = useAuth();

  return (
    <>
      <SEO
        title="Lightkpr - Protect Your Legacy & Secure Your Family's Future"
        description="Safeguard your wealth, digital assets, and critical information for your loved ones. Bank-grade security with multi-generational legacy protection. Peace of mind for life's unexpected moments."
        keywords={[
          ...keywordCategories.security,
          ...keywordCategories.sharing,
          ...keywordCategories.storage,
          'estate planning',
          'digital legacy protection',
          'wealth protection',
          'family security',
          'inheritance planning',
          'asset protection',
          'legacy vault',
          'executor access',
          'digital estate planning',
          'family trust',
          'wealth management',
          'secure inheritance'
        ]}
        type="website"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'author', content: 'Lightkpr' }
        ]}
      />
      <div className="space-y-16 py-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative z-10 pb-8 sm:pb-16 md:pb-20 lg:pb-28 xl:pb-32">
              <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 xl:mt-28">
                <div className="text-center">
                  <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
                    <span className="block">Protect Your Legacy.</span>
                    <span className="block text-navy-700">
                      Secure Your Family's Future.
                    </span>
                  </h1>
                  <p className="mt-3 max-w-md mx-auto text-base text-gray-600 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
                    Safeguard your wealth, digital assets, and critical documents with bank-grade security.
                    Ensure your loved ones can access what matters most when they need it most.
                  </p>

                  {/* Trust badges */}
                  <div className="mt-6 flex items-center justify-center gap-8 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <svg className="h-5 w-5 text-trust-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span className="font-medium">Bank-Grade Encryption</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="h-5 w-5 text-trust-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                      </svg>
                      <span className="font-medium">Independently Audited</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="h-5 w-5 text-trust-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span className="font-medium">Zero-Knowledge Security</span>
                    </div>
                  </div>

                  <div className="mt-8 max-w-md mx-auto sm:flex sm:justify-center md:mt-10">
                    <div className="rounded-md shadow">
                      <Link
                        to="/signup"
                        className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-navy-700 hover:bg-navy-800 md:py-4 md:text-lg md:px-10"
                      >
                        Protect Your Legacy
                      </Link>
                    </div>
                    <div className="mt-3 rounded-md shadow sm:mt-0 sm:ml-3">
                      <Link
                        to="/how-it-works"
                        className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-navy-700 bg-white hover:bg-gray-50 md:py-4 md:text-lg md:px-10"
                      >
                        Learn More
                      </Link>
                    </div>
                  </div>
                </div>
              </main>
            </div>
          </div>
        </div>

        {/* Feature Section */}
        <div className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:text-center">
              <h2 className="text-base text-navy-600 font-semibold tracking-wide uppercase">
                Legacy Protection
              </h2>
              <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                Everything Your Family Needs, Protected for Generations
              </p>
              <p className="mt-4 max-w-2xl text-xl text-gray-600 lg:mx-auto">
                Ensure your loved ones have access to critical information when life's unexpected moments arrive
              </p>
            </div>

            <div className="mt-16">
              <div className="space-y-10 md:space-y-0 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-12">
                <div className="relative">
                  <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-navy-700 text-white">
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                  </div>
                  <div className="ml-16">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Wealth & Asset Protection
                    </h3>
                    <p className="mt-2 text-base text-gray-600">
                      Securely store cryptocurrency keys, investment account credentials,
                      and financial documents. Ensure your family can access and manage
                      your wealth when they need to.
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-navy-700 text-white">
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                      />
                    </svg>
                  </div>
                  <div className="ml-16">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Trusted Family Access
                    </h3>
                    <p className="mt-2 text-base text-gray-600">
                      Distribute secure shares to family members, attorneys, and executors.
                      Your information remains protected until your trusted parties combine
                      their shares to access it.
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-navy-700 text-white">
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div className="ml-16">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Estate Planning Documents
                    </h3>
                    <p className="mt-2 text-base text-gray-600">
                      Store wills, trusts, power of attorney, and other critical legal documents.
                      Ensure executors and beneficiaries can access your final wishes exactly
                      when needed.
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-navy-700 text-white">
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div className="ml-16">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Peace of Mind Check-Ins
                    </h3>
                    <p className="mt-2 text-base text-gray-600">
                      Set up optional wellness check-ins. If you miss scheduled check-ins,
                      your designated contacts are automatically notified, ensuring your
                      family is prepared when it matters most.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Why Families Trust Us Section */}
        <div className="bg-navy-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:text-center mb-12">
              <h2 className="text-base text-navy-600 font-semibold tracking-wide uppercase">
                Trusted by Families Worldwide
              </h2>
              <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                Built for the People Who Matter Most
              </p>
              <p className="mt-4 max-w-2xl text-xl text-gray-600 lg:mx-auto">
                Your family's financial security deserves the same level of protection as major financial institutions
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-8 md:p-12">
              <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
                <div className="border-b md:border-b-0 md:border-r border-gray-200 pb-8 md:pb-0 md:pr-8">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">
                    Independently Verified Security
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Don't just take our word for it. Our platform is built on cryptographic
                    foundations that have been rigorously audited by the world's leading
                    security firms—the same experts trusted by Fortune 500 companies.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 mr-3 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <div>
                        <a
                          href="https://cure53.de/audit-report_privy-sss-library.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-navy-700 hover:text-navy-900 underline"
                        >
                          Cure53 Security Audit
                        </a>
                        <p className="text-sm text-gray-600 mt-1">
                          Leading penetration testing and security audit firm trusted by Mozilla, Google, and Amazon
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 mr-3 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <div>
                        <a
                          href="https://github.com/Zellic/publications/blob/master/Privy_Shamir_Secret_Sharing_-_Zellic_Audit_Report.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-navy-700 hover:text-navy-900 underline"
                        >
                          Zellic Security Assessment
                        </a>
                        <p className="text-sm text-gray-600 mt-1">
                          Elite blockchain and cryptography security specialists
                        </p>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="md:pl-8">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">
                    Bank-Level Protection Standards
                  </h3>
                  <p className="text-gray-600 mb-6">
                    We employ the same security measures used by major banks and
                    financial institutions to protect your family's most sensitive information.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 mr-3 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                      <div>
                        <p className="font-semibold text-gray-900">256-bit AES Encryption</p>
                        <p className="text-sm text-gray-600 mt-1">
                          The same encryption standard trusted by banks worldwide to protect financial transactions
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 mr-3 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                      <div>
                        <p className="font-semibold text-gray-900">Zero-Knowledge Architecture</p>
                        <p className="text-sm text-gray-600 mt-1">
                          We can never access your unencrypted data—only you and your designated family members can
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 mr-3 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                        />
                      </svg>
                      <div>
                        <p className="font-semibold text-gray-900">Multi-Party Protection</p>
                        <p className="text-sm text-gray-600 mt-1">
                          Your information is mathematically split into shares—no single person can access it alone
                        </p>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-navy-700 to-navy-900">
          <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8 lg:flex lg:items-center lg:justify-between">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              <span className="block">Ready to Secure Your Family's Future?</span>
              <span className="block text-legacy-200 mt-2">
                {user
                  ? "Protect another critical asset today."
                  : "Join families who have found peace of mind."}
              </span>
            </h2>
            <div className="mt-8 flex lg:mt-0 lg:flex-shrink-0">
              <div className="inline-flex rounded-md shadow">
                <Link
                  to={user ? "/beacons/new" : "/signup"}
                  className="inline-flex items-center justify-center px-5 py-3 border border-transparent text-base font-medium rounded-md text-navy-900 bg-legacy-200 hover:bg-legacy-300"
                >
                  {user ? "Protect Another Asset" : "Start Protecting Your Legacy"}
                </Link>
              </div>
              <div className="ml-3 inline-flex rounded-md shadow">
                <Link
                  to="/restore"
                  className="inline-flex items-center justify-center px-5 py-3 border-2 border-white text-base font-medium rounded-md text-white bg-transparent hover:bg-navy-800"
                >
                  Access Your Legacy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
} 