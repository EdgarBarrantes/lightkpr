import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SEO } from './common/SEO';
import { keywordCategories } from '../config/seo';

interface FAQItem {
  question: string;
  answer: string | React.ReactNode;
}

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqs: FAQItem[] = [
    {
      question: "How secure is LightKPR?",
      answer: (
        <div>
          LightKPR uses enterprise-grade security measures including:
          <ul className="mt-2 list-disc pl-6 space-y-1">
            <li>Military-grade encryption for all beacons</li>
            <li>
              An independently audited implementation of Shamir's Secret Sharing
              (audited by Cure53 and Zellic)
            </li>
            <li>
              Zero-knowledge architecture where we never see your unencrypted
              data
            </li>
            <li>Client-side encryption using industry-standard AES-GCM</li>
          </ul>
        </div>
      ),
    },
    {
      question: "What is Shamir's Secret Sharing and how does it work?",
      answer:
        "Shamir's Secret Sharing is a cryptographic algorithm that splits information into multiple parts (shares), requiring a minimum number of shares to reconstruct it. For example, you can split a beacon into 5 shares and require any 3 of them to restore the original secret. This provides both security and redundancy - even if some shares are lost, you can still restore your beacon as long as you have the minimum required number.",
    },
    {
      question: "What happens if I lose some of my shares?",
      answer:
        "As long as you have the minimum required number of shares (which you specify when creating the beacon), you can still restore your beacon. For example, if you created 5 shares with a minimum of 3 required, losing 2 shares won't prevent you fromrestoring your beacon. However, if you lose more than the allowed number of shares, the beacon cannot be restored  - this is a security feature of the mathematical algorithm.",
    },
    {
      question: "How does the check-in system work?",
      answer:
        "The check-in system helps ensure your beacons remain secure and accessible. You set a check-in interval (e.g., 7 or 30 days), and LightKPR will notify you when it's time to check in. If you fail to check in, the system can notify your designated contacts. This is particularly useful for estate planning or business continuity scenarios.",
    },
    {
      question: "Can I store files along with my beacons?",
      answer: (
        <div>
          Yes! Storage options vary by plan:
          <ul className="mt-2 list-disc pl-6 space-y-1">
            <li>
              <strong>Free plan:</strong> Self-hosted storage only
            </li>
            <li>
              <strong>Fixed plan:</strong> 10MB per beacon with Arweave storage
            </li>
            <li>
              <strong>Unlimited plan:</strong> 5GB total storage with support
              for encrypted videos
            </li>
          </ul>
        </div>
      ),
    },
    {
      question:
        "What's the difference between self-hosted and Arweave storage?",
      answer: (
        <div>
          <p className="mb-2">
            The two storage options offer different benefits:
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>Self-hosted storage:</strong> Use your own storage
              solution with custom URLs, giving you complete control over your
              data.
            </li>
            <li>
              <strong>Arweave storage:</strong> Permanent, decentralized storage
              on the Arweave blockchain, ensuring your encrypted data remains
              accessible indefinitely.
            </li>
          </ul>
          <p className="mt-2">
            Premium plans also include enterprise cloud backup for additional
            redundancy.
          </p>
        </div>
      ),
    },
    {
      question: "How do notification contacts work?",
      answer: (
        <div>
          <p className="mb-2">Contact limits per plan:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>Free & Fixed plans:</strong> Up to 10 contacts
            </li>
            <li>
              <strong>Unlimited plan:</strong> Up to 100 contacts
            </li>
          </ul>
          <p className="mt-2">
            Contacts can receive email notifications but never have access to
            your beacons unless you explicitly share a beacon part with them.
          </p>
        </div>
      ),
    },
    {
      question: "What happens if LightKPR becomes unavailable?",
      answer: (
        <div>
          Your beacons are always safe and recoverable even if LightKPR becomes
          unavailable. This is because:
          <ol className="mt-2 list-decimal pl-6 space-y-1">
            <li>All encryption happens on your device</li>
            <li>Shares can be stored independently of LightKPR</li>
            <li>
              The recovery process is mathematically defined and can be
              implemented independently
            </li>
            <li>
              If you use Arweave storage, your encrypted data remains
              permanently accessible on the blockchain
            </li>
          </ol>
        </div>
      ),
    },
    {
      question: "Is it safe to store cryptocurrency keys?",
      answer: (
        <div>
          Yes, LightKPR is designed with cryptocurrency security in mind. We
          provide:
          <ul className="mt-2 list-disc pl-6 space-y-1">
            <li>Shamir's Secret Sharing for secure key splitting</li>
            <li>Client-side encryption for complete privacy</li>
            <li>Zero-knowledge architecture</li>
            <li>
              Permanent storage through Arweave (recommended for critical
              assets)
            </li>
          </ul>
        </div>
      ),
    },
    {
      question:
        "Can I change the number of shares or threshold after creation?",
      answer:
        "No, the number of shares and threshold are set when you first create the beacon and cannot be changed afterward. This is a security feature of Shamir's Secret Sharing. If you need different share settings, you'll need to create a new beacon and distribute new shares to your trusted parties.",
    },
  ];

  return (
    <>
      <SEO
        title="Frequently Asked Questions - Lightkpr"
        description="Get answers to common questions about Lightkpr's secure secret sharing service. Learn about our security measures, encryption standards, and how to protect your digital legacy."
        keywords={[
          ...keywordCategories.security,
          ...keywordCategories.features,
          'FAQ',
          'help',
          'support',
          'questions',
          'how it works',
          'secure sharing guide',
          'digital legacy planning',
          'secret recovery'
        ]}
        type="article"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'article:section', content: 'Help' },
          { name: 'article:tag', content: 'Security' }
        ]}
      />
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 text-lg text-gray-600">
            Common questions about LightKPR's secure secret sharing service
          </p>
        </div>

        <div className="mt-12">
          <dl className="space-y-6">
            {faqs.map((faq, index) => (
              <div key={index} className="border border-gray-200 rounded-lg">
                <dt className="text-lg">
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="flex justify-between w-full px-4 py-5 text-left text-gray-900 focus:outline-none"
                  >
                    <span className="font-medium">{faq.question}</span>
                    <span className="ml-6 flex-shrink-0">
                      <svg
                        className={`w-6 h-6 transform ${openIndex === index ? 'rotate-180' : ''} transition-transform duration-200`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </span>
                  </button>
                </dt>
                <dd 
                  className={`${
                    openIndex === index ? 'block' : 'hidden'
                  } px-4 pb-5`}
                >
                  <div className="text-base text-gray-600">
                    {faq.answer}
                  </div>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Still have questions?</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Technical Documentation</h3>
              <p className="text-gray-600 mb-4">
                Find detailed technical information about how LightKPR works.
              </p>
              <a
                href="https://github.com/edgarbarrantes/lightkpr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-800 font-medium"
              >
                View Documentation →
              </a>
            </div>
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Community Support</h3>
              <p className="text-gray-600 mb-4">
                Get help from the community or report issues.
              </p>
              <a
                href="https://github.com/edgarbarrantes/lightkpr/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-800 font-medium"
              >
                Visit Support →
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
} 