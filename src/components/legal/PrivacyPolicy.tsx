import React from 'react';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';

export function PrivacyPolicy() {
  return (
    <>
      <SEO
        title="Privacy Policy - Lightkpr"
        description="Learn how Lightkpr protects your privacy and handles your data. Our comprehensive privacy policy details our commitment to data security and user privacy."
        keywords={[
          ...keywordCategories.security,
          'privacy policy',
          'data protection',
          'user privacy',
          'data handling',
          'privacy practices',
          'data security',
          'user rights',
          'data collection',
          'GDPR compliance'
        ]}
        type="article"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'article:section', content: 'Legal' },
          { name: 'article:tag', content: 'Privacy' }
        ]}
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        <div className="border-b border-gray-200 pb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Privacy Policy</h1>
          <p className="text-sm text-gray-600">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <section className="space-y-8 text-sm leading-6 text-gray-700">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">1. Introduction</h2>
            <p>
              At LightKPR, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our secret sharing service.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">2. Information We Collect</h2>
            <p>We collect the following types of information:</p>
            <div className="ml-4 space-y-4">
              <div>
                <h3 className="text-base font-medium text-gray-800">2.1 Account Information</h3>
                <ul className="mt-2 list-disc list-inside space-y-1">
                  <li>Email address</li>
                  <li>Username</li>
                  <li>Password (encrypted)</li>
                  <li>Billing information (if applicable)</li>
                </ul>
              </div>

              <div>
                <h3 className="text-base font-medium text-gray-800">2.2 Service Usage Information</h3>
                <ul className="mt-2 list-disc list-inside space-y-1">
                  <li>Metadata about secrets (creation time, expiration, number of shares)</li>
                  <li>IP addresses</li>
                  <li>Browser type and version</li>
                  <li>Device information</li>
                  <li>Usage patterns and preferences</li>
                </ul>
              </div>

              <div>
                <h3 className="text-base font-medium text-gray-800">2.3 Secret-Related Information</h3>
                <p className="mt-2 font-medium">
                  Important: We do not have access to your unencrypted secrets. We only store:
                </p>
                <ul className="mt-2 list-disc list-inside space-y-1">
                  <li>Encrypted secret data</li>
                  <li>Share distribution metadata</li>
                  <li>File storage locations (if applicable)</li>
                  <li>Check-in schedules and status</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">3. How We Use Your Information</h2>
            <p>We use the collected information for:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Providing and maintaining the Service</li>
              <li>Processing your transactions</li>
              <li>Sending service notifications</li>
              <li>Improving our services</li>
              <li>Detecting and preventing fraud</li>
              <li>Complying with legal obligations</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">4. Data Security</h2>
            <p>We implement robust security measures including:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>End-to-end encryption for secret data</li>
              <li>Secure secret sharing algorithms</li>
              <li>Regular security audits</li>
              <li>Secure data transmission using TLS</li>
              <li>Access controls and authentication</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">5. Data Retention</h2>
            <p>
              We retain your information only for as long as necessary to provide the Service and fulfill the purposes outlined in this Privacy Policy. When we no longer need to use your information, we will securely delete it.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">6. Information Sharing</h2>
            <p>We do not sell your personal information. We may share your information with:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Service providers (e.g., hosting, payment processing)</li>
              <li>Law enforcement (when legally required)</li>
              <li>Third-party storage providers (for file storage, if selected)</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">7. Your Rights</h2>
            <p>You have the right to:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Access your personal information</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Object to data processing</li>
              <li>Export your data</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">8. Cookies and Tracking</h2>
            <p>
              We use essential cookies for authentication and security. We do not use tracking cookies or third-party analytics tools.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">9. Children's Privacy</h2>
            <p>
              Our Service is not intended for children under 13. We do not knowingly collect information from children under 13.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">10. International Data Transfers</h2>
            <p>
              Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place for such transfers.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">11. Changes to Privacy Policy</h2>
            <p>
              We may update this Privacy Policy periodically. We will notify you of any material changes via email or through the Service.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">12. Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy, please contact us at:
              <br />
              <span className="text-gray-800">Email: privacy@lightkpr.com</span>
            </p>
          </div>
        </section>
      </div>
    </>
  );
} 