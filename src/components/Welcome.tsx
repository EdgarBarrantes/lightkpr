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
      <div className="space-y-0">
        {/* Hero Section */}
        <div className="relative overflow-hidden bg-gradient-to-br from-navy-50 via-white to-legacy-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
          {/* Decorative background pattern */}
          <div className="absolute inset-0 opacity-10 dark:opacity-20">
            <svg className="absolute right-0 top-0 h-96 w-96 transform translate-x-1/2 -translate-y-1/4" fill="currentColor" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="40" className="text-navy-300" />
            </svg>
            <svg className="absolute left-0 bottom-0 h-96 w-96 transform -translate-x-1/2 translate-y-1/4" fill="currentColor" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="40" className="text-legacy-300" />
            </svg>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative z-10 pb-16 pt-16 sm:pb-24 sm:pt-24 md:pb-28 md:pt-28 lg:pb-32 lg:pt-32">
              <main className="mx-auto max-w-7xl">
                <div className="text-center">
                  <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 dark:text-white sm:text-5xl md:text-6xl lg:text-7xl">
                    <span className="block mb-2">Protect Your Legacy.</span>
                    <span className="block bg-gradient-to-r from-navy-700 to-navy-900 dark:from-navy-400 dark:to-navy-600 bg-clip-text text-transparent">
                      Secure Your Family's Future.
                    </span>
                  </h1>
                  <p className="mt-6 max-w-2xl mx-auto text-lg text-gray-600 dark:text-gray-300 sm:text-xl md:text-2xl leading-relaxed">
                    Safeguard your wealth, digital assets, and critical documents with bank-grade security.
                    Ensure your loved ones can access what matters most when they need it most.
                  </p>

                  {/* Trust badges */}
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6 md:gap-8 text-sm">
                    <div className="flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-lg shadow-sm">
                      <svg className="h-5 w-5 text-trust-600 dark:text-trust-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span className="font-semibold text-gray-700 dark:text-gray-200">Bank-Grade Encryption</span>
                    </div>
                    <div className="flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-lg shadow-sm">
                      <svg className="h-5 w-5 text-trust-600 dark:text-trust-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                      </svg>
                      <span className="font-semibold text-gray-700 dark:text-gray-200">Independently Audited</span>
                    </div>
                    <div className="flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-lg shadow-sm">
                      <svg className="h-5 w-5 text-trust-600 dark:text-trust-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span className="font-semibold text-gray-700 dark:text-gray-200">Zero-Knowledge Security</span>
                    </div>
                  </div>

                  <div className="mt-10 max-w-md mx-auto sm:flex sm:justify-center gap-4">
                    <Link
                      to="/signup"
                      className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border border-transparent text-base font-semibold rounded-lg text-white bg-gradient-to-r from-navy-700 to-navy-900 hover:from-navy-800 hover:to-navy-950 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:-translate-y-0.5"
                    >
                      <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      Protect Your Legacy
                    </Link>
                    <Link
                      to="/how-it-works"
                      className="mt-3 sm:mt-0 w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border-2 border-navy-700 text-base font-semibold rounded-lg text-navy-700 bg-white hover:bg-navy-50 transition-all duration-200"
                    >
                      Learn More
                    </Link>
                  </div>

                  {/* Social proof */}
                  <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-gray-500 dark:text-gray-400 uppercase tracking-wide font-semibold mb-4">Trusted for protecting what matters most</p>
                    <div className="flex flex-wrap items-center justify-center gap-8 text-center">
                      <div className="px-4">
                        <div className="text-3xl font-bold text-navy-900 dark:text-navy-300">256-bit</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">AES Encryption</div>
                      </div>
                      <div className="hidden sm:block h-12 w-px bg-gray-300 dark:bg-gray-600"></div>
                      <div className="px-4">
                        <div className="text-3xl font-bold text-navy-900 dark:text-navy-300">2</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Independent Audits</div>
                      </div>
                      <div className="hidden sm:block h-12 w-px bg-gray-300 dark:bg-gray-600"></div>
                      <div className="px-4">
                        <div className="text-3xl font-bold text-navy-900 dark:text-navy-300">Forever</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Blockchain Storage</div>
                      </div>
                      <div className="hidden sm:block h-12 w-px bg-gray-300 dark:bg-gray-600"></div>
                      <div className="px-4">
                        <div className="text-3xl font-bold text-navy-900 dark:text-navy-300">0</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Access to Your Data</div>
                      </div>
                    </div>
                  </div>
                </div>
              </main>
            </div>
          </div>
        </div>

        {/* How It Works - Simple Process */}
        <div className="py-20 bg-white dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-base text-legacy-600 dark:text-legacy-400 font-semibold tracking-wide uppercase">
                Simple & Secure
              </h2>
              <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                Protect Your Legacy in Three Steps
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              {/* Step 1 */}
              <div className="text-center">
                <div className="flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white text-2xl font-bold mx-auto shadow-lg">
                  1
                </div>
                <h3 className="mt-6 text-xl font-bold text-gray-900 dark:text-white">
                  Secure Your Information
                </h3>
                <p className="mt-4 text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  Upload your cryptocurrency keys, wills, financial documents, or any critical information. Everything is encrypted on your device with bank-grade security before it leaves your computer.
                </p>
              </div>

              {/* Step 2 */}
              <div className="text-center">
                <div className="flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white text-2xl font-bold mx-auto shadow-lg">
                  2
                </div>
                <h3 className="mt-6 text-xl font-bold text-gray-900 dark:text-white">
                  Distribute to Trusted Parties
                </h3>
                <p className="mt-4 text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  Your information is mathematically split into shares. Give shares to family members, attorneys, and executors. No single person can access your information alone.
                </p>
              </div>

              {/* Step 3 */}
              <div className="text-center">
                <div className="flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white text-2xl font-bold mx-auto shadow-lg">
                  3
                </div>
                <h3 className="mt-6 text-xl font-bold text-gray-900 dark:text-white">
                  Your Family Recovers When Needed
                </h3>
                <p className="mt-4 text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  When the time comes, your trusted parties combine their shares to access your protected information. Wellness check-ins ensure they're notified exactly when needed.
                </p>
              </div>
            </div>

            <div className="mt-12 text-center">
              <Link
                to="/how-it-works"
                className="inline-flex items-center text-navy-700 dark:text-navy-400 hover:text-navy-900 dark:hover:text-navy-300 font-semibold"
              >
                See detailed walkthrough
                <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </div>
        </div>

        {/* Feature Section */}
        <div className="py-20 bg-gray-50 dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:text-center mb-16">
              <h2 className="text-base text-navy-600 dark:text-navy-400 font-semibold tracking-wide uppercase">
                Legacy Protection
              </h2>
              <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                Everything Your Family Needs, Protected for Generations
              </p>
              <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 lg:mx-auto">
                Ensure your loved ones have access to critical information when life's unexpected moments arrive
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Feature Card 1 */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-8 border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-center h-14 w-14 rounded-lg bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white mb-6">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Wealth & Asset Protection
                </h3>
                <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  Securely store cryptocurrency keys, investment account credentials,
                  and financial documents. Ensure your family can access and manage
                  your wealth when they need to.
                </p>
              </div>

              {/* Feature Card 2 */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-8 border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-center h-14 w-14 rounded-lg bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white mb-6">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Trusted Family Access
                </h3>
                <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  Distribute secure shares to family members, attorneys, and executors.
                  Your information remains protected until your trusted parties combine
                  their shares to access it.
                </p>
              </div>

              {/* Feature Card 3 */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-8 border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-center h-14 w-14 rounded-lg bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white mb-6">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Estate Planning Documents
                </h3>
                <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  Store wills, trusts, power of attorney, and other critical legal documents.
                  Ensure executors and beneficiaries can access your final wishes exactly
                  when needed.
                </p>
              </div>

              {/* Feature Card 4 */}
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 p-8 border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-center h-14 w-14 rounded-lg bg-gradient-to-br from-navy-600 to-navy-800 dark:from-navy-500 dark:to-navy-700 text-white mb-6">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Peace of Mind Check-Ins
                </h3>
                <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                  Set up optional wellness check-ins. If you miss scheduled check-ins,
                  your designated contacts are automatically notified, ensuring your
                  family is prepared when it matters most.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Why Families Trust Us Section */}
        <div className="bg-navy-50 dark:bg-gray-900 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:text-center mb-12">
              <h2 className="text-base text-navy-600 dark:text-navy-400 font-semibold tracking-wide uppercase">
                Trusted by Families Worldwide
              </h2>
              <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                Built for the People Who Matter Most
              </p>
              <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 lg:mx-auto">
                Your family's financial security deserves the same level of protection as major financial institutions
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 md:p-12">
              <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
                <div className="border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-700 pb-8 md:pb-0 md:pr-8">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                    Independently Verified Security
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">
                    Don't just take our word for it. Our platform is built on cryptographic
                    foundations that have been rigorously audited by the world's leading
                    security firms—the same experts trusted by Fortune 500 companies.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 dark:text-trust-400 mr-3 flex-shrink-0"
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
                          className="font-semibold text-navy-700 dark:text-navy-400 hover:text-navy-900 dark:hover:text-navy-300 underline"
                        >
                          Cure53 Security Audit
                        </a>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          Leading penetration testing and security audit firm trusted by Mozilla, Google, and Amazon
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 dark:text-trust-400 mr-3 flex-shrink-0"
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
                          className="font-semibold text-navy-700 dark:text-navy-400 hover:text-navy-900 dark:hover:text-navy-300 underline"
                        >
                          Zellic Security Assessment
                        </a>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          Elite blockchain and cryptography security specialists
                        </p>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="md:pl-8">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                    Bank-Level Protection Standards
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">
                    We employ the same security measures used by major banks and
                    financial institutions to protect your family's most sensitive information.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 dark:text-trust-400 mr-3 flex-shrink-0"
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
                        <p className="font-semibold text-gray-900 dark:text-white">256-bit AES Encryption</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          The same encryption standard trusted by banks worldwide to protect financial transactions
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 dark:text-trust-400 mr-3 flex-shrink-0"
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
                        <p className="font-semibold text-gray-900 dark:text-white">Zero-Knowledge Architecture</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          We can never access your unencrypted data—only you and your designated family members can
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start">
                      <svg
                        className="h-6 w-6 text-trust-600 dark:text-trust-400 mr-3 flex-shrink-0"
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
                        <p className="font-semibold text-gray-900 dark:text-white">Multi-Party Protection</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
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
        <div className="relative bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 overflow-hidden">
          {/* Decorative elements */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-legacy-500 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-navy-600 rounded-full blur-3xl"></div>
          </div>

          <div className="relative max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:py-24 lg:px-8">
            <div className="text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                <span className="block mb-2">Ready to Secure Your Family's Future?</span>
                <span className="block text-legacy-300 text-2xl sm:text-3xl font-semibold">
                  {user
                    ? "Protect another critical asset today."
                    : "Join families who have found peace of mind."}
                </span>
              </h2>
              <p className="mt-6 max-w-2xl mx-auto text-xl text-gray-300">
                Start protecting your legacy in minutes. No credit card required for the Personal plan.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link
                  to={user ? "/beacons/new" : "/signup"}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border border-transparent text-lg font-semibold rounded-lg text-navy-900 bg-white hover:bg-gray-100 shadow-xl hover:shadow-2xl transition-all duration-200 transform hover:-translate-y-1"
                >
                  <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  {user ? "Protect Another Asset" : "Start Protecting Your Legacy"}
                </Link>
                <Link
                  to="/restore"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border-2 border-white text-lg font-semibold rounded-lg text-white bg-transparent hover:bg-white hover:text-navy-900 transition-all duration-200"
                >
                  Access Your Legacy
                  <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
              </div>

              {/* Additional trust signals */}
              <div className="mt-12 flex flex-wrap justify-center items-center gap-8 text-sm text-gray-600 dark:text-gray-300">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-trust-600 dark:text-trust-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-trust-600 dark:text-trust-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Setup in 5 minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-trust-600 dark:text-trust-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Cancel anytime</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
} 