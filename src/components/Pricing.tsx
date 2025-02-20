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
      name: 'Free',
      price: '$0',
      period: 'forever',
      description: 'Perfect for personal use with basic check-in requirements.',
      features: [
        'Up to 5 secrets',
        'Use your own storage solution',
        'Email notifications for check-ins',
        'Up to 10 notification contacts',
        'Fixed check-in intervals (7 or 30 days)',
        'QR code generation and scanning',
        'Community support'
      ],
      buttonText: 'Get Started',
      buttonLink: '/signup'
    },
    {
      name: 'Lite',
      price: '$29',
      period: 'one-time',
      description: 'Great for securing critical secrets with permanent storage.',
      features: [
        'Everything in Free, plus:',
        'Up to 10 secrets (10MB each)',
        'Permanent Arweave storage',
        'Self-hosted storage option',
        'More check-in options (7, 15 or 30 days)',
        'Up to 10 notification contacts',
        'Basic email support'
      ],
      buttonText: user ? 'Choose Lite' : 'Sign up',
      buttonLink: user ? '/checkout/lite' : '/signup',
      isPopular: true
    },
    {
      name: 'Unlimited',
      price: '$99',
      period: 'per year',
      description: 'Advanced features for businesses and power users.',
      features: [
        'Everything in Lite, plus:',
        'Unlimited secrets',
        'Up to 5GB total storage',
        'Support for encrypted videos',
        'Custom check-in intervals and times',
        'Up to 100 notification contacts',
        'Enterprise cloud backup',
        'Priority support',
        'Detailed audit logs'
      ],
      buttonText: user ? 'Choose Unlimited' : 'Sign up',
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
    <div className="bg-gray-50">
      <SEO
        title="Pricing Plans - Secure Information Storage"
        description="Choose the perfect plan for your secure information storage needs. From free personal use to enterprise-grade storage with permanent Arweave backup."
        keywords={[
          ...keywordCategories.storage,
          'pricing',
          'subscription plans',
          'free plan',
          'lite plan',
          'unlimited plan',
          'arweave storage',
          'enterprise storage',
          'permanent storage',
          'secure backup',
          'digital legacy pricing'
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
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Simple, Transparent Pricing
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            Choose the perfect plan for your security needs
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`rounded-lg shadow-lg divide-y divide-gray-200 ${
                tier.isPopular ? 'border-2 border-indigo-500' : 'border border-gray-200'
              }`}
            >
              <div className="p-6">
                {tier.isPopular && (
                  <span className="inline-flex px-4 py-1 rounded-full text-sm font-semibold tracking-wide uppercase bg-indigo-100 text-indigo-600 mb-4">
                    Most Popular
                  </span>
                )}
                <h3 className="text-2xl font-semibold text-gray-900">{tier.name}</h3>
                <p className="mt-4">
                  <span className="text-4xl font-extrabold text-gray-900">{tier.price}</span>
                  <span className="text-base font-medium text-gray-500">/{tier.period}</span>
                </p>
                <p className="mt-4 text-sm text-gray-500">{tier.description}</p>
                <Link
                  to={tier.buttonLink}
                  className={`mt-8 block w-full py-3 px-6 rounded-md text-center font-medium ${
                    tier.isPopular
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  {tier.buttonText}
                </Link>
              </div>
              <div className="px-6 pt-6 pb-8">
                <h4 className="text-sm font-medium text-gray-900 tracking-wide">Features</h4>
                <ul className="mt-4 space-y-4">
                  {tier.features.map((feature, index) => (
                    <li key={index} className="flex items-start">
                      <svg
                        className="flex-shrink-0 h-5 w-5 text-green-500"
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
                      <span className="ml-3 text-sm text-gray-500">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="mt-16">
          <h3 className="text-2xl font-bold text-gray-900 text-center mb-8">
            Compare Plans in Detail
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="py-3 px-6 text-left text-sm font-semibold text-gray-900 bg-gray-50">
                    Features
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 bg-gray-50">
                    Free
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 bg-gray-50">
                    <span className="text-indigo-600">★</span> Lite
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 bg-gray-50">
                    Unlimited
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {comparisonFeatures.map((section) => (
                  <React.Fragment key={section.category}>
                    <tr className="bg-gray-50">
                      <td
                        colSpan={4}
                        className="py-3 px-6 text-sm font-semibold text-gray-900"
                      >
                        {section.category}
                      </td>
                    </tr>
                    {section.features.map((feature) => (
                      <tr key={feature.name}>
                        <td className="py-3 px-6 text-sm text-gray-900">
                          <Tippy content={feature.tooltip} placement="right" >
                            <div className="cursor-help flex items-center">
                              {feature.name}
                              <svg
                                className="ml-1 h-4 w-4 text-gray-400"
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
                        <td className="py-3 px-6 text-center text-sm text-gray-500">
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
                        <td className="py-3 px-6 text-center text-sm text-gray-500">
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
                        <td className="py-3 px-6 text-center text-sm text-gray-500">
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
        <div className="mt-16 bg-white rounded-lg shadow-sm p-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Perfect For</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-indigo-500 mt-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900">Digital Assets</h4>
                <p className="mt-2 text-sm text-gray-500">
                  Securely save cryptocurrency keys and digital asset credentials
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-indigo-500 mt-1"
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
              <div className="ml-4">
                <h4 className="text-lg font-medium text-gray-900">Password Management</h4>
                <p className="mt-2 text-sm text-gray-500">
                  Ideal for KeePassXC backups and team password handoffs
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <svg
                className="h-6 w-6 text-indigo-500 mt-1"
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
                <h4 className="text-lg font-medium text-gray-900">Legal Documents</h4>
                <p className="mt-2 text-sm text-gray-500">
                  Secure storage for legal documents and business continuity plans
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 