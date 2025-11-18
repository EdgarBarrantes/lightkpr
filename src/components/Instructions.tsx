import React from 'react';
import { SEO } from './common/SEO';
import { keywordCategories } from '../config/seo';

export function Instructions() {
  return (
    <>
      <SEO
        title="How It Works - Secure Secret Sharing Guide"
        description="Learn how to use Lightkpr's secure secret sharing system. Step-by-step guide to creating, distributing, and recovering your encrypted information using our advanced security features."
        keywords={[
          ...keywordCategories.security,
          ...keywordCategories.features,
          'how to use',
          'user guide',
          'tutorial',
          'secret sharing guide',
          'beacon creation',
          'share distribution',
          'secure recovery',
          'step by step guide'
        ]}
        type="article"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'article:section', content: 'Guide' },
          { name: 'article:tag', content: 'Tutorial' }
        ]}
      />
      <div className="max-w-4xl mx-auto p-4 space-y-12">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            How LightKPR Works
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            LightKPR helps you securely store and share sensitive information
            using advanced cryptography and secret sharing techniques.
          </p>
        </div>

        {/* Creating a Secret */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Lighting a Beacon
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 space-y-4">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-100 dark:bg-navy-900 rounded-full flex items-center justify-center">
                <span className="text-navy-600 dark:text-navy-400 font-medium">1</span>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Fill your Beacon's Light
                </h3>
                <p className="mt-1 text-gray-600 dark:text-gray-300">
                  Type in the sensitive information you want to protect. This
                  could be passwords, recovery phrases,messages, private keys, or
                  any other confidential data.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-100 dark:bg-navy-900 rounded-full flex items-center justify-center">
                <span className="text-navy-600 dark:text-navy-400 font-medium">2</span>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Configure Sharing
                </h3>
                <p className="mt-1 text-gray-600 dark:text-gray-300">
                  Choose how many total shares to create and how many are needed
                  to restore your beacon. For example, you might create 5 shares
                  and require any 3 of them to restore the beacons.
                </p>
                <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Example Scenarios:
                  </h4>
                  <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                    <li>
                      • 3 shares, 2 required: Good for personal backup with a
                      trusted friend
                    </li>
                    <li>
                      • 5 shares, 3 required: Suitable for small teams or family
                      backup
                    </li>
                    <li>
                      • 7 shares, 4 required: Ideal for business critical
                      information
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-100 dark:bg-navy-900 rounded-full flex items-center justify-center">
                <span className="text-navy-600 dark:text-navy-400 font-medium">3</span>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Attach Files (Optional)
                </h3>
                <p className="mt-1 text-gray-600 dark:text-gray-300">
                  You can also attach files to your secret. Choose from multiple
                  storage options:
                </p>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                      Self Storage
                    </h4>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      Use your own storage solution with custom URLs
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white">Arweave</h4>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      Permanent decentralized storage
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                      Enterprise Cloud
                    </h4>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      Secure enterprise-grade storage
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-100 dark:bg-navy-900 rounded-full flex items-center justify-center">
                <span className="text-navy-600 dark:text-navy-400 font-medium">4</span>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Choose Check-in Frequency (Optional)
                </h3>
                <p className="mt-1 text-gray-600 dark:text-gray-300">
                  Decide how many days should pass between each check-in. This
                  helps in maintaining regular updates and tracking progress.
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-100 dark:bg-navy-900 rounded-full flex items-center justify-center">
                <span className="text-navy-600 dark:text-navy-400 font-medium">4</span>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Choose your designated contacts (Optional)
                </h3>
                <p className="mt-1 text-gray-600 dark:text-gray-300">
                  Choose the contacts you want to notify when the beacon is ready to be shared.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Distributing Shares */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Distributing Shares
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 space-y-6">
            <p className="text-gray-600 dark:text-gray-300">
              After creating your secret, you'll receive multiple shares that you
              can distribute to trusted parties. Each share can be accessed in
              three ways:
            </p>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="w-12 h-12 bg-navy-100 dark:bg-navy-900 rounded-lg flex items-center justify-center mb-4">
                  <svg
                    className="w-6 h-6 text-navy-600 dark:text-navy-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  QR Code
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Share the QR codes for ease of use and to instantly add the
                  share when scanned.
                </p>
              </div>

              <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="w-12 h-12 bg-navy-100 dark:bg-navy-900 rounded-lg flex items-center justify-center mb-4">
                  <svg
                    className="w-6 h-6 text-navy-600 dark:text-navy-400"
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
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  PDF Document
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Download a PDF containing both the QR code and text version of
                  the share. Perfect for secure physical delivery or digital transmission.
                </p>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Download shares separately or as a single document for printing and secure distribution.
                </p>
              </div>

              <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="w-12 h-12 bg-navy-100 dark:bg-navy-900 rounded-lg flex items-center justify-center mb-4">
                  <svg
                    className="w-6 h-6 text-navy-600 dark:text-navy-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Copy Text
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Copy the share text directly to send via secure messaging or
                  store safely.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Recovering a Secret */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Restoring a Beacon
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 space-y-4">
            <p className="text-gray-600 dark:text-gray-300">
              To restore a Beacon, you'll need to gather the minimum required
              number of shares. You can add shares in two ways:
            </p>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Scan QR Codes
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Use your device's camera to scan the QR codes from the PDF
                  documents or directly from other devices.
                </p>
              </div>

              <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Paste Share Text
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  If you have the share text, simply paste it into the recovery
                  form.
                </p>
              </div>
            </div>

            <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                Important Security Notes:
              </h4>
              <ul className="space-y-2 text-sm text-yellow-700 dark:text-yellow-300">
                <li>• Never store all shares in the same location</li>
                <li>• Distribute shares to trusted parties only</li>
                <li>• Keep track of who has which share</li>
                <li>• Consider using the check-in feature for added security</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </>
  );
} 