import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Tippy from '@tippyjs/react';
import 'tippy.js/dist/tippy.css';
import { SEO } from './common/SEO';
import { keywordCategories } from '../config/seo';

interface PricingTier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  buttonText: string;
  buttonLink: string;
  isPopular?: boolean;
}

export function Pricing() {
  const { user } = useAuth();

  const tiers: PricingTier[] = [
    {
      name: 'Personal',
      price: '$0',
      period: 'forever',
      description: 'Protect your essential information and give your family basic access.',
      features: [
        'Up to 5 protected assets',
        'Use your own storage solution',
        'Email notifications for wellness check-ins',
        'Up to 10 trusted family members or advisors',
        'Standard check-in intervals (7 or 30 days)',
        'QR code generation for easy recovery',
        'Community support'
      ],
      buttonText: 'Start Protecting',
      buttonLink: '/signup'
    },
    {
      name: 'Family Legacy',
      price: '$29',
      period: 'one-time',
      description: 'Secure your wealth and estate with permanent, multi-generational storage.',
      features: [
        'Everything in Personal, plus:',
        'Up to 10 protected assets (10MB each)',
        'Permanent blockchain storage (lasts forever)',
        'Self-hosted storage option',
        'Flexible check-in schedules (7, 15 or 30 days)',
        'Up to 20 trusted contacts (executors, family, advisors)',
        'Email support for estate planning questions'
      ],
      buttonText: user ? 'Secure Your Legacy' : 'Sign up',
      buttonLink: user ? '/checkout/lite' : '/signup',
      isPopular: true
    },
    {
      name: 'Comprehensive Estate',
      price: '$99',
      period: 'per year',
      description: 'Complete wealth protection for families and businesses with complex estates.',
      features: [
        'Everything in Family Legacy, plus:',
        'Unlimited protected assets',
        'Up to 5GB total storage',
        'Support for encrypted video wills and messages',
        'Custom check-in schedules tailored to your needs',
        'Up to 200 beneficiaries and trusted contacts',
        'Enterprise-grade cloud backup',
        'Priority support with estate planning guidance',
        'Detailed audit logs for compliance'
      ],
      buttonText: user ? 'Protect Your Estate' : 'Sign up',
      buttonLink: user ? '/checkout/unlimited' : '/signup'
    }
  ];

  interface ComparisonFeature {
    category: string;
    features: {
      name: string;
      free: boolean | string;
      lite: boolean | string;
      premium: boolean | string;
      tooltip: string;
    }[];
  }

  const comparisonFeatures: ComparisonFeature[] = [
    {
      category: "Beacon Management",
      features: [
        {
          name: "Number of Beacons",
          free: "5",
          lite: "10",
          premium: "Unlimited",
          tooltip: "The maximum number of different beacons you can store and manage in your account. Each beacon can have multiple shares and recipients."
        },
        {
          name: "Storage capacity",
          free: "Self-hosted",
          lite: "10MB per beacon",
          premium: "5GB total",
          tooltip: "Maximum storage space allocated for each secret. Self-hosted means you manage storage, while paid plans include secure cloud storage."
        }
        // {
        //   name: "Encrypted Video Support",
        //   free: false,
        //   lite: false,
        //   premium: true,
        //   tooltip: "Ability to securely store and manage encrypted video files, perfect for video wills or important recorded messages."
        // },
      ],
    },
    {
      category: "Storage & Backup",
      features: [
        {
          name: "Self-hosted Storage",
          free: true,
          lite: true,
          premium: true,
          tooltip: "Store secrets on your own infrastructure or preferred storage solution. You maintain full control over where your data is stored."
        },
        {
          name: "Permanent Arweave Storage",
          free: false,
          lite: true,
          premium: true,
          tooltip: "Store secrets permanently on the Arweave blockchain. Once stored, your data cannot be deleted or modified, ensuring long-term preservation."
        },
        {
          name: "Enterprise Cloud Storage",
          free: false,
          lite: false,
          premium: true,
          tooltip: "AWS-powered enterprise-grade storage with automatic backups, high availability, and enhanced security measures."
        },
      ],
    },
    {
      category: "Notifications & Check-ins",
      features: [
        {
          name: "Check-in Intervals",
          free: "7 or 30 days",
          lite: "7, 15 or 30 days",
          premium: "Custom intervals & times",
          tooltip: "How often you need to check in to confirm you're still managing your secrets. Premium allows for fully customizable intervals and specific check-in times."
        },	
        {
          name: "Instant contact notification available (1 day cooldown)",
          free: false,
          lite: true,
          premium: true,
          tooltip: "Ability to instantly notify contacts in case of emergency, with a 24-hour cooldown period to prevent accidental triggers."
        },
        {
          name: "Notification Contacts",
          free: "10",
          lite: "20",
          premium: "200",
          tooltip: "Maximum number of different contacts that can be notified when check-ins are missed or when secrets are ready to be shared."
        },
        {
          name: "Email Notifications",
          free: true,
          lite: true,
          premium: true,
          tooltip: "Automated email notifications for missed check-ins, successful check-ins, and when secrets are ready to be shared."
        },
        {
          name: "Custom Check-in Times",
          free: false,
          lite: false,
          premium: true,
          tooltip: "Set specific times of day for check-ins, allowing you to align them with your daily routine or business hours."
        },
      ],
    },
    {
      category: "Support & Security",
      features: [
        {
          name: "Enterprise level encryption",
          free: true,
          lite: true,
          premium: true,
          tooltip: "AES-256 encryption with secure key management. All secrets are encrypted before being stored, ensuring maximum security across all plans."
        },
        {
          name: "Audited cryptographic implementation",
          free: true,
          lite: true,
          premium: true,
          tooltip: "Our Shamir's Secret Sharing implementation has been independently audited for security, ensuring reliable and secure beacon management."
        },
        {
          name: "QR Code Generation and Scanning",
          free: true,
          lite: true,
          premium: true,
          tooltip: "Generate and scan QR codes for easy beacon sharing and verification. Available across all plans for convenient beacon management."
        },
        {
          name: "Beacon Encryption Key Storage",
          free: false,
          lite: false,
          premium: "Coming soon",
          tooltip: "Secure storage of encryption keys separate from the secrets themselves, allowing for secure key management without compromising beacon content. Ideal when you want to make sure the people you leave your beacon can only restore it if Lightkpr sends them the key or they get it from you."
        },
        {
          name: "Support Level",
          free: "Community",
          lite: "Email",
          premium: "Priority email",
          tooltip: "Different levels of support access. Community support through forums, basic email support, or priority email support with guaranteed response times."
        },
      ],
    },
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-900">
      <SEO
        title="Legacy Protection Plans - Secure Your Family's Future"
        description="Protect your wealth and estate for your family. Choose from Personal, Family Legacy, or Comprehensive Estate plans with permanent storage and bank-grade security."
        keywords={[
          ...keywordCategories.storage,
          'estate planning pricing',
          'legacy protection plans',
          'wealth protection cost',
          'family legacy plan',
          'digital estate planning',
          'inheritance planning',
          'asset protection pricing',
          'permanent storage',
          'secure estate backup',
          'family trust pricing'
        ]}
        type="product"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'product:price:currency', content: 'USD' },
          { name: 'product:availability', content: 'in stock' }
        ]}
      />
      <div className="max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl lg:text-5xl">
            Protect Your Legacy at Any Budget
          </h2>
          <p className="mt-6 max-w-3xl mx-auto text-xl text-gray-600 dark:text-gray-300 leading-relaxed">
            Transparent pricing for peace of mind—choose the plan that protects your family's future
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`relative rounded-2xl shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl ${
                tier.isPopular
                  ? 'border-2 border-legacy-500 dark:border-legacy-400 transform scale-105'
                  : 'border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
              }`}
            >
              {tier.isPopular && (
                <div className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-legacy-500 to-legacy-600"></div>
              )}
              <div className={`p-8 ${tier.isPopular ? 'bg-gradient-to-br from-legacy-50 to-white dark:from-gray-800 dark:to-gray-900' : ''}`}>
                {tier.isPopular && (
                  <span className="inline-flex px-4 py-1 rounded-full text-sm font-bold tracking-wide uppercase bg-legacy-500 text-white mb-4 shadow-sm">
                    ⭐ Most Popular for Families
                  </span>
                )}
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{tier.name}</h3>
                <div className="mt-6">
                  <span className="text-5xl font-extrabold text-navy-900 dark:text-navy-300">{tier.price}</span>
                  <span className="text-lg font-medium text-gray-600 dark:text-gray-400">/{tier.period}</span>
                </div>
                <p className="mt-4 text-base text-gray-600 dark:text-gray-300 leading-relaxed">{tier.description}</p>
                <Link
                  to={tier.buttonLink}
                  className={`mt-8 block w-full py-4 px-6 rounded-lg text-center font-semibold transition-all duration-200 ${
                    tier.isPopular
                      ? 'bg-gradient-to-r from-navy-700 to-navy-900 text-white hover:from-navy-800 hover:to-navy-950 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5'
                      : 'bg-navy-700 text-white hover:bg-navy-800 shadow-md hover:shadow-lg'
                  }`}
                >
                  {tier.buttonText}
                </Link>
              </div>
              <div className="px-6 pt-6 pb-8 bg-white dark:bg-gray-800">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white tracking-wide">Features</h4>
                <ul className="mt-4 space-y-4">
                  {tier.features.map((feature, index) => (
                    <li key={index} className="flex items-start">
                      <svg
                        className="flex-shrink-0 h-5 w-5 text-green-500 dark:text-green-400"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="ml-3 text-sm text-gray-500 dark:text-gray-400">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="mt-16">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-8">
            Compare Plans in Detail
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  <th className="py-3 px-6 text-left text-sm font-semibold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800">
                    Features
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800">
                    Personal
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800">
                    <span className="text-legacy-600 dark:text-legacy-400">★</span> Family Legacy
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800">
                    Comprehensive Estate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900">
                {comparisonFeatures.map((section) => (
                  <React.Fragment key={section.category}>
                    <tr className="bg-gray-50 dark:bg-gray-800">
                      <td
                        colSpan={4}
                        className="py-3 px-6 text-sm font-semibold text-gray-900 dark:text-white"
                      >
                        {section.category}
                      </td>
                    </tr>
                    {section.features.map((feature) => (
                      <tr key={feature.name}>
                        <td className="py-3 px-6 text-sm text-gray-900 dark:text-white">
                          <Tippy content={feature.tooltip} placement="right" >
                            <div className="cursor-help flex items-center">
                              {feature.name}
                              <svg
                                className="ml-1 h-4 w-4 text-gray-400 dark:text-gray-500"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                              </svg>
                            </div>
                          </Tippy>
                        </td>
                        <td className="py-3 px-6 text-center text-sm text-gray-500 dark:text-gray-400">
                          {typeof feature.free === 'boolean' ? (
                            feature.free ? (
                              <span className="text-green-500">✓</span>
                            ) : (
                              <span className="text-red-500">✕</span>
                            )
                          ) : (
                            feature.free
                          )}
                        </td>
                        <td className="py-3 px-6 text-center text-sm text-gray-500 dark:text-gray-400">
                          {typeof feature.lite === 'boolean' ? (
                            feature.lite ? (
                              <span className="text-green-500">✓</span>
                            ) : (
                              <span className="text-red-500">✕</span>
                            )
                          ) : (
                            feature.lite
                          )}
                        </td>
                        <td className="py-3 px-6 text-center text-sm text-gray-500 dark:text-gray-400">
                          {typeof feature.premium === 'boolean' ? (
                            feature.premium ? (
                              <span className="text-green-500">✓</span>
                            ) : (
                              <span className="text-red-500">✕</span>
                            )
                          ) : (
                            feature.premium
                          )}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Perfect For Section */}
        <div className="mt-16 bg-white dark:bg-gray-800 rounded-lg shadow-sm p-8">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">Who Trusts Lightkpr to Protect Their Legacy?</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-navy-600 dark:text-navy-400 mt-1"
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
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white">Cryptocurrency Investors</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Ensure your family can access your Bitcoin, Ethereum, and digital assets if something happens to you
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-navy-600 dark:text-navy-400 mt-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
              </svg>
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white">Estate Planning Families</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Securely store wills, trusts, and legal documents for executors and beneficiaries to access when needed
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-navy-600 dark:text-navy-400 mt-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white">Business Owners</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Protect business continuity plans, ownership documents, and critical credentials for succession planning
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-navy-600 dark:text-navy-400 mt-1"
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
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white">Multi-Generational Wealth Families</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Ensure wealth and values pass seamlessly to children, grandchildren, and future generations
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-navy-600 dark:text-navy-400 mt-1"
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
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white">Estate Attorneys & Financial Advisors</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Recommend a secure solution to clients for storing sensitive estate planning documents and credentials
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-navy-600 dark:text-navy-400 mt-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white">Parents & Guardians</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Protect your children's future by securely storing guardianship documents, insurance policies, and financial information
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 