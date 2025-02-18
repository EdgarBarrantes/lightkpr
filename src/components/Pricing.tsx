import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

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
      description: 'Perfect for trying out Lightkpr or managing personal secrets.',
      features: [
        'Create and split secrets using Shamir\'s Secret Sharing',
        'Use your own storage solution',
        'Basic QR code generation and scanning',
        'Manual check-in only',
        'Community support'
      ],
      buttonText: 'Get Started',
      buttonLink: '/signup'
    },
    {
      name: 'Basic',
      price: '$29',
      period: 'one-time per secret',
      description: 'Great for securing individual critical secrets with permanent storage.',
      features: [
        'Everything in Free, plus:',
        'Permanent Arweave storage for one secret',
        'Up to 100MB storage per secret',
        'Email notifications for proof of life',
        'Basic email support',
        'Basic check-in reminders'
      ],
      buttonText: user ? 'Choose Basic' : 'Sign up',
      buttonLink: user ? '/checkout/basic' : '/signup'
    },
    {
      name: 'Lite',
      price: '$49',
      period: 'per year',
      description: 'Our most popular plan for individuals and small teams.',
      features: [
        'Everything in Basic, plus:',
        'Up to 10 secrets',
        '1GB total storage across all secrets',
        'Email support',
        'Customizable check-in intervals',
        'Automated reminders and notifications'
      ],
      buttonText: user ? 'Choose Lite' : 'Sign up',
      buttonLink: user ? '/checkout/lite' : '/signup',
      isPopular: true
    },
    {
      name: 'Premium',
      price: '$99',
      period: 'per year',
      description: 'Advanced features for businesses and power users.',
      features: [
        'Everything in Lite, plus:',
        'Unlimited secrets',
        '5GB total storage',
        'Enterprise cloud backup',
        'Advanced trigger conditions',
        'Priority support',
        'Detailed audit logs'
      ],
      buttonText: user ? 'Choose Premium' : 'Sign up',
      buttonLink: user ? '/checkout/premium' : '/signup'
    }
  ];

  interface ComparisonFeature {
    category: string;
    features: {
      name: string;
      free: boolean | string;
      basic: boolean | string;
      lite: boolean | string;
      premium: boolean | string;
    }[];
  }

  const comparisonFeatures: ComparisonFeature[] = [
    {
      category: 'Secret Management',
      features: [
        {
          name: 'Number of Secrets',
          free: 'Unlimited',
          basic: '1',
          lite: '10',
          premium: 'Unlimited'
        },
        {
          name: 'Shamir\'s Secret Sharing',
          free: true,
          basic: true,
          lite: true,
          premium: true
        },
        {
          name: 'QR Code Generation',
          free: 'Basic',
          basic: 'Enhanced',
          lite: 'Enhanced',
          premium: 'Advanced'
        }
      ]
    },
    {
      category: 'Storage & Backup',
      features: [
        {
          name: 'Storage Limit',
          free: 'Self-hosted',
          basic: '100MB',
          lite: '1GB',
          premium: '5GB'
        },
        {
          name: 'Arweave Storage',
          free: false,
          basic: true,
          lite: true,
          premium: true
        },
        {
          name: 'Enterprise Cloud Backup',
          free: false,
          basic: false,
          lite: false,
          premium: true
        }
      ]
    },
    {
      category: 'Notifications & Check-ins',
      features: [
        {
          name: 'Check-in System',
          free: 'Manual',
          basic: 'Basic',
          lite: 'Advanced',
          premium: 'Custom'
        },
        {
          name: 'Email Notifications',
          free: false,
          basic: true,
          lite: true,
          premium: true
        },
        {
          name: 'Custom Notification Schedule',
          free: false,
          basic: false,
          lite: true,
          premium: true
        }
      ]
    },
    {
      category: 'Support & Security',
      features: [
        {
          name: 'Support Level',
          free: 'Community',
          basic: 'Email',
          lite: 'Priority Email',
          premium: '24/7 Priority'
        },
        {
          name: 'Audit Logs',
          free: false,
          basic: false,
          lite: 'Basic',
          premium: 'Detailed'
        },
        {
          name: 'Multi-factor Authentication',
          free: false,
          basic: false,
          lite: false,
          premium: true
        }
      ]
    }
  ];

  return (
    <div className="bg-gray-50">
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
        <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                    Basic
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 bg-gray-50">
                    <span className="text-indigo-600">★</span> Lite
                  </th>
                  <th className="py-3 px-6 text-center text-sm font-semibold text-gray-900 bg-gray-50">
                    Premium
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {comparisonFeatures.map((section) => (
                  <React.Fragment key={section.category}>
                    <tr className="bg-gray-50">
                      <td
                        colSpan={5}
                        className="py-3 px-6 text-sm font-semibold text-gray-900"
                      >
                        {section.category}
                      </td>
                    </tr>
                    {section.features.map((feature) => (
                      <tr key={feature.name}>
                        <td className="py-3 px-6 text-sm text-gray-900">
                          {feature.name}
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
                          {typeof feature.basic === 'boolean' ? (
                            feature.basic ? (
                              <span className="text-green-500">✓</span>
                            ) : (
                              <span className="text-red-500">✕</span>
                            )
                          ) : (
                            feature.basic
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
                  Securely store cryptocurrency keys and digital asset credentials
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
                  Ideal for KeePassXC backups and team password management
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