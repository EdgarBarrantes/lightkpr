import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSubscription } from '../../hooks/useSubscription';
import { PLANS, type PlanId } from '../../config/plans';

interface StorageOption {
  id: string;
  name: string;
  description: string;
  features: string[];
  requiredPlan: PlanId;
  icon: React.ReactNode;
}

const iconClass = 'h-6 w-6 text-gray-600 dark:text-gray-300';

const storageOptions: StorageOption[] = [
  {
    id: 'self',
    name: 'Self Storage',
    description: 'Link to files you host yourself',
    features: ['Use your own cloud or drive', 'Links stay inside the encrypted beacon', 'Full control over data', 'No storage limits'],
    requiredPlan: 'free',
    icon: (
      <svg data-testid="storage-option-icon" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2" />
      </svg>
    ),
  },
  {
    id: 'supabase',
    name: 'LightKPR Cloud',
    description: 'Encrypted in your browser, stored in our cloud',
    features: ['Files encrypted before upload', 'Beneficiaries download without an account', 'Per-file limit set by your plan'],
    requiredPlan: 'free',
    icon: (
      <svg data-testid="storage-option-icon" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
      </svg>
    ),
  },
  {
    id: 'r2',
    name: 'Cloudflare R2',
    description: 'Encrypted in your browser, stored on Cloudflare',
    features: ['Files encrypted before upload', 'Direct upload, no size bottleneck', 'Per-file limit set by your plan'],
    requiredPlan: 'free',
    icon: (
      <svg data-testid="storage-option-icon" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
  },
  {
    id: 'arweave',
    name: 'Arweave Storage',
    description: 'Permanent decentralized storage',
    features: ['Permanent, immutable storage', 'Paid for by LightKPR', 'Up to 3 MB per file'],
    requiredPlan: 'lite',
    icon: (
      <svg data-testid="storage-option-icon" className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
];

const planRank: Record<PlanId, number> = { free: 0, lite: 1, unlimited: 2 };

export function StorageOptions() {
  const { user } = useAuth();
  const { plan } = useSubscription();

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0 text-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Sign in to access storage options</h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Please{' '}
            <Link to="/signin" className="text-navy-600 dark:text-navy-400 hover:text-navy-500">
              sign in
            </Link>{' '}
            to view and manage your storage options.
          </p>
        </div>
      </div>
    );
  }

  const isOptionAvailable = (requiredPlan: PlanId) => planRank[plan] >= planRank[requiredPlan];

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="border-b border-gray-200 dark:border-gray-700 pb-5">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Storage Options</h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Choose where to store your secrets based on your needs. You are on the {PLANS[plan].name} plan.
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {storageOptions.map((option) => {
            const available = isOptionAvailable(option.requiredPlan);
            return (
              <div
                key={option.id}
                className={`relative rounded-lg border ${available ? 'border-gray-300 dark:border-gray-600' : 'border-gray-200 dark:border-gray-700 opacity-75'} bg-white dark:bg-gray-800 px-6 py-5 shadow-sm space-y-4`}
              >
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">{option.icon}</div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">{option.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{option.description}</p>
                  </div>
                </div>

                <ul className="space-y-2">
                  {option.features.map((feature) => (
                    <li key={feature} className="flex items-start">
                      <svg className="h-5 w-5 text-green-500 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                    </li>
                  ))}
                </ul>

                {!available && (
                  <Link to="/pricing" className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
                    Upgrade to {PLANS[option.requiredPlan].name} plan
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
