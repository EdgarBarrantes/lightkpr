import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface StorageOption {
  id: string;
  name: string;
  description: string;
  features: string[];
  requiredPlan: 'free' | 'basic' | 'lite' | 'premium';
  icon: React.ReactNode;
}

const storageOptions: StorageOption[] = [
  {
    id: 'self',
    name: 'Self Storage',
    description: 'Use your own storage solution',
    features: [
      'Store secrets locally',
      'Use your own cloud storage',
      'Full control over data',
      'No storage limits'
    ],
    requiredPlan: 'free',
    icon: (
      <svg data-testid="storage-option-icon" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2" />
      </svg>
    )
  },
  {
    id: 'arweave',
    name: 'Arweave Storage',
    description: 'Permanent decentralized storage',
    features: [
      'Permanent storage',
      'Decentralized architecture',
      'Up to 100MB per secret',
      'Immutable records'
    ],
    requiredPlan: 'basic',
    icon: (
      <svg data-testid="storage-option-icon" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    )
  },
  {
    id: 'enterprise',
    name: 'Enterprise Cloud',
    description: 'Enterprise-grade secure cloud storage',
    features: [
      'AWS-powered storage',
      'Enterprise-grade security',
      'Automatic backups',
      'Up to 5GB total storage'
    ],
    requiredPlan: 'premium',
    icon: (
      <svg data-testid="storage-option-icon" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    )
  }
];

export function StorageOptions() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="text-center">
            <h2 className="text-lg font-medium text-gray-900">Sign in to access storage options</h2>
            <p className="mt-2 text-sm text-gray-500">
              Please <Link to="/signin" className="text-indigo-600 hover:text-indigo-500">sign in</Link> to view and manage your storage options.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const planRank = {
    'free': 0,
    'basic': 1,
    'lite': 2,
    'premium': 3
  };

  const currentPlan = user.user_metadata?.plan || 'free';
  const isOptionAvailable = (requiredPlan: string) => {
    return planRank[currentPlan as keyof typeof planRank] >= planRank[requiredPlan as keyof typeof planRank];
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="border-b border-gray-200 pb-5">
          <h2 className="text-lg font-medium text-gray-900">Storage Options</h2>
          <p className="mt-2 text-sm text-gray-500">
            Choose where to store your secrets based on your needs
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {storageOptions.map((option) => (
            <div
              key={option.id}
              className={`relative rounded-lg border ${
                isOptionAvailable(option.requiredPlan)
                  ? 'border-gray-300'
                  : 'border-gray-200 opacity-75'
              } bg-white px-6 py-5 shadow-sm space-y-4`}
            >
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">{option.icon}</div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {option.name}
                  </h3>
                  <p className="text-sm text-gray-500">{option.description}</p>
                </div>
              </div>

              <ul className="space-y-2">
                {option.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <svg
                      className="h-5 w-5 text-green-500 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="ml-2 text-sm text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>

              {!isOptionAvailable(option.requiredPlan) && (
                <div className="mt-4">
                  <Link
                    to="/pricing"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 w-full justify-center"
                  >
                    Upgrade to {option.requiredPlan} Plan
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
} 