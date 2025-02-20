import React from 'react';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';

export function RefundPolicy() {
  return (
    <>
      <SEO
        title="Refund Policy - Lightkpr"
        description="Understand Lightkpr's refund policy for our secure secret sharing service. Learn about our refund terms, eligibility criteria, and how to request a refund."
        keywords={[
          ...keywordCategories.security,
          'refund policy',
          'money back',
          'refund terms',
          'cancellation policy',
          'billing policy',
          'payment terms',
          'subscription refunds',
          'service cancellation',
          'billing support'
        ]}
        type="article"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'article:section', content: 'Legal' },
          { name: 'article:tag', content: 'Billing' }
        ]}
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        <div className="border-b border-gray-200 pb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Refund Policy</h1>
          <p className="text-sm text-gray-600">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <section className="space-y-8 text-sm leading-6 text-gray-700">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">1. No-Refund Policy</h2>
            <p>
              Due to the nature of LightKPR's services, we maintain a strict no-refund policy. This policy is in place because:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Our service provides immediate access to secret sharing and storage capabilities</li>
              <li>The service involves permanent storage of encrypted data on decentralized networks</li>
              <li>Resources are allocated and consumed upon beacon creation</li>
              <li>The service is provided on an "as-is" basis</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">2. Service Delivery</h2>
            <p>
              When you purchase a subscription or one-time service from LightKPR:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Access is granted immediately upon successful payment</li>
              <li>Storage resources are allocated instantly</li>
              <li>Encryption and secret sharing services are available immediately</li>
              <li>Permanent storage commitments are made on your behalf</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">3. Exceptions</h2>
            <p>
              While we maintain a no-refund policy, we may consider exceptions in the following rare circumstances:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Technical issues preventing service delivery within the first 24 hours of purchase</li>
              <li>Unauthorized charges (subject to verification)</li>
              <li>Legal requirements in your jurisdiction</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">4. Service Cancellation</h2>
            <p>
              You may cancel your subscription at any time:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Cancellation will stop future billing cycles</li>
              <li>You will retain access until the end of your current billing period</li>
              <li>Previously stored secrets and files will remain accessible according to your plan's terms</li>
              <li>No partial refunds will be issued for unused time</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">5. Billing Disputes</h2>
            <p>
              If you believe you have been incorrectly charged:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Contact our support team immediately</li>
              <li>Provide relevant transaction details</li>
              <li>We will investigate and resolve legitimate billing errors</li>
              <li>Unauthorized charges should be reported to your payment provider</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">6. Free Trial</h2>
            <p>
              We encourage users to:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Try our free tier before purchasing a paid plan</li>
              <li>Review our documentation thoroughly</li>
              <li>Contact support with any questions before upgrading</li>
              <li>Understand the service capabilities and limitations</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">7. Contact Information</h2>
            <p>
              For questions about our refund policy or to report billing issues:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Email: <span className="text-gray-800">billing@lightkpr.com</span></li>
              <li>Support ticket: Through your account dashboard</li>
              <li>Response time: Within 1 business day</li>
            </ul>
          </div>

          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mt-8">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-yellow-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Important Notice
                </h3>
                <p className="mt-2 text-sm text-yellow-700">
                  By purchasing our service, you acknowledge and agree to our no-refund policy. Please ensure you understand our service offerings and limitations before making a purchase.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
} 