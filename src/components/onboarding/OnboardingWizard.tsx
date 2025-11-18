import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface OnboardingWizardProps {
  onComplete: () => void;
  onSkip: () => void;
}

export function OnboardingWizard({ onComplete, onSkip }: OnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  const steps = [
    {
      title: 'Welcome to LightKPR',
      content: (
        <div className="text-center space-y-6">
          <div className="mx-auto w-24 h-24 bg-navy-100 dark:bg-navy-900 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Protect Your Legacy
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              LightKPR is your digital dead man's switch. Store important information securely
              and ensure it reaches the right people when you can't deliver it yourself.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
              <div className="text-navy-600 dark:text-navy-400 mb-3">
                <svg className="w-8 h-8 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Bank-Grade Security</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Client-side encryption with Shamir's Secret Sharing
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
              <div className="text-navy-600 dark:text-navy-400 mb-3">
                <svg className="w-8 h-8 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Automatic Checks</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Regular check-ins ensure your wishes are carried out
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
              <div className="text-navy-600 dark:text-navy-400 mb-3">
                <svg className="w-8 h-8 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Trusted Recipients</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Your secrets are split among people you trust
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'How It Works',
      content: (
        <div className="space-y-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Simple, Secure, Automatic
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              LightKPR uses proven cryptographic techniques to keep your secrets safe
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 bg-navy-600 dark:bg-navy-500 text-white rounded-full flex items-center justify-center font-bold text-lg">
                1
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Create Your Beacon
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Store passwords, recovery keys, important documents, or any sensitive information.
                  Your data is encrypted in your browser before it ever reaches our servers.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 bg-navy-600 dark:bg-navy-500 text-white rounded-full flex items-center justify-center font-bold text-lg">
                2
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Choose Your Recipients
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Select trusted contacts who will receive shares of your secret. Using Shamir's Secret Sharing,
                  no single person can access your information alone—they must collaborate.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 bg-navy-600 dark:bg-navy-500 text-white rounded-full flex items-center justify-center font-bold text-lg">
                3
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Set Check-In Schedule
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Choose how often you want to confirm you're still active (daily, weekly, monthly).
                  Miss the check-in window? Your recipients will be notified after a grace period.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 bg-navy-600 dark:bg-navy-500 text-white rounded-full flex items-center justify-center font-bold text-lg">
                4
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Automatic Release
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  If you miss multiple check-ins, your secret shares are automatically distributed.
                  Recipients must work together to reconstruct and access your information.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-navy-50 dark:bg-navy-900/20 border border-navy-200 dark:border-navy-800 rounded-lg p-6 mt-8">
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <svg className="w-6 h-6 text-navy-600 dark:text-navy-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
                  Why Shamir's Secret Sharing?
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  This cryptographic algorithm splits your secret into multiple shares. You decide how many
                  shares are needed to reconstruct it (threshold). This prevents any single person from
                  accessing your information and protects against loss if some recipients are unavailable.
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Ready to Create Your First Beacon',
      content: (
        <div className="text-center space-y-6">
          <div className="mx-auto w-24 h-24 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              You're All Set!
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-6">
              Let's create your first beacon. We'll guide you through the process step by step.
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 max-w-2xl mx-auto">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">What You'll Need:</h3>
            <ul className="space-y-3 text-left">
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-gray-700 dark:text-gray-300">
                  <strong>A description</strong> - Brief name for your beacon (e.g., "Bitcoin Wallet Recovery")
                </span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-gray-700 dark:text-gray-300">
                  <strong>Your secret</strong> - The sensitive information you want to protect
                </span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-gray-700 dark:text-gray-300">
                  <strong>Trusted contacts</strong> - People who will receive the secret shares
                </span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-gray-700 dark:text-gray-300">
                  <strong>Check-in frequency</strong> - How often you want to confirm you're active
                </span>
              </li>
            </ul>
          </div>

          <div className="pt-6">
            <button
              onClick={() => {
                onComplete();
                navigate('/beacons/new');
              }}
              className="bg-navy-700 dark:bg-navy-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-navy-800 dark:hover:bg-navy-700 transition-colors shadow-lg"
            >
              Create My First Beacon
            </button>
          </div>
        </div>
      ),
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 dark:bg-opacity-90 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-5xl w-full my-8">
        {/* Header */}
        <div className="border-b border-gray-200 dark:border-gray-700 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/favicon.ico" alt="LightKPR" className="h-8 w-8" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {steps[currentStep].title}
              </h1>
            </div>
            <button
              onClick={onSkip}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 text-sm font-medium"
            >
              Skip Tutorial
            </button>
          </div>

          {/* Progress bar */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Step {currentStep + 1} of {steps.length}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-navy-600 dark:bg-navy-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-12">
          {steps[currentStep].content}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 px-8 py-6">
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                currentStep === 0
                  ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              Previous
            </button>

            {currentStep < steps.length - 1 && (
              <button
                onClick={handleNext}
                className="bg-navy-700 dark:bg-navy-600 text-white px-8 py-2 rounded-lg font-medium hover:bg-navy-800 dark:hover:bg-navy-700 transition-colors"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
