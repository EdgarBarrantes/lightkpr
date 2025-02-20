import React from 'react';
import { SEO } from '../common/SEO';
import { keywordCategories } from '../../config/seo';

export function TermsOfService() {
  return (
    <>
      <SEO
        title="Terms of Service - Lightkpr"
        description="Read Lightkpr's Terms of Service to understand your rights and responsibilities when using our secure secret sharing service. Learn about our service terms, limitations, and user obligations."
        keywords={[
          ...keywordCategories.security,
          'terms of service',
          'user agreement',
          'service terms',
          'legal terms',
          'user obligations',
          'service limitations',
          'usage terms',
          'legal agreement',
          'service rules'
        ]}
        type="article"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'article:section', content: 'Legal' },
          { name: 'article:tag', content: 'Terms' }
        ]}
      />
      <div className="max-w-4xl mx-auto p-4 space-y-8">
        <div className="border-b border-gray-200 pb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Terms of Service</h1>
          <p className="text-sm text-gray-600">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <section className="space-y-8 text-sm leading-6 text-gray-700">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">1. Acceptance of Terms</h2>
            <p>
              By accessing and using LightKPR ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">2. Description of Service</h2>
            <p>
              LightKPR is a secure secret sharing service that implements Shamir's Secret Sharing scheme to split sensitive information into multiple shares. The Service allows users to:
            </p>
            <ul>
              <li>Create and split secrets into multiple shares</li>
              <li>Distribute shares to trusted parties</li>
              <li>Recover secrets using a threshold number of shares</li>
              <li>Store associated files using various storage options</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">3. Security and Data Protection</h2>
            <p>
              While we implement industry-standard security measures, including encryption and secure secret sharing algorithms, you acknowledge that:
            </p>
            <ul>
              <li>No method of electronic storage or transmission is 100% secure</li>
              <li>You are responsible for maintaining the security of your shares</li>
              <li>We cannot restore your secret if you lose the required number of shares</li>
              <li>We do not store or have access to your unencrypted secrets</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">4. User Responsibilities</h2>
            <p>You agree to:</p>
            <ul>
              <li>Provide accurate information when using the Service</li>
              <li>Maintain the security of your account credentials</li>
              <li>Not use the Service for any illegal purposes</li>
              <li>Not attempt to bypass or compromise the Service's security measures</li>
              <li>Properly distribute and track your secret shares</li>
              <li>Maintain your check-in schedule if enabled</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">5. Service Limitations</h2>
            <p>You acknowledge that:</p>
            <ul>
              <li>The Service cannot restore secrets without the required number of shares</li>
              <li>Lost or corrupted shares cannot be regenerated</li>
              <li>The Service may have scheduled maintenance or unexpected downtime</li>
              <li>Storage options may have limitations based on your subscription plan</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">6. Intellectual Property</h2>
            <p>
              All content, features, and functionality of the Service are owned by LightKPR and are protected by international copyright, trademark, and other intellectual property laws.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">7. Termination</h2>
            <p>
              We reserve the right to terminate or suspend your account and access to the Service for violations of these terms or for any other reason at our sole discretion.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">8. Disclaimer of Warranties</h2>
            <p>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT ANY WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. WE DO NOT GUARANTEE THAT THE SERVICE WILL BE UNINTERRUPTED, SECURE, OR ERROR-FREE.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">9. Limitation of Liability</h2>
            <p>
              IN NO EVENT SHALL LIGHTKPR BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, DATA, OR OTHER INTANGIBLE LOSSES.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">10. Changes to Terms</h2>
            <p>
              We reserve the right to modify these terms at any time. We will notify users of any material changes via email or through the Service.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">11. Governing Law</h2>
            <p>
              These terms shall be governed by and construed in accordance with the laws of [Your Jurisdiction], without regard to its conflict of law provisions.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">12. Contact Information</h2>
            <p>
              For any questions about these Terms of Service, please contact us at:
              <br />
              <span className="text-gray-800">Email: support@lightkpr.com</span>
            </p>
          </div>
        </section>
      </div>
    </>
  );
} 