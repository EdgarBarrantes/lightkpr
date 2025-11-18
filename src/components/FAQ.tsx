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
      question: "How can I trust Lightkpr with my family's most sensitive information?",
      answer: (
        <div>
          Your family's security is our highest priority. We employ the same security standards trusted by major banks and financial institutions:
          <ul className="mt-2 list-disc pl-6 space-y-1">
            <li>256-bit AES encryption—the same standard banks use to protect financial transactions</li>
            <li>
              Independently audited by Cure53 and Zellic, the same security experts trusted by Fortune 500 companies
            </li>
            <li>
              Zero-knowledge architecture means we can never access your unencrypted information—only you and your designated family members can
            </li>
            <li>All encryption happens on your device before anything is transmitted</li>
          </ul>
        </div>
      ),
    },
    {
      question: "How does protecting my information across multiple trusted parties work?",
      answer:
        "We use a proven mathematical approach called Shamir's Secret Sharing that splits your information into multiple secure pieces. For example, you can distribute pieces to 5 trusted family members, attorneys, or executors, but only require any 3 of them to access your information. This ensures your assets remain protected—no single person can access them alone—while providing redundancy in case someone becomes unavailable.",
    },
    {
      question: "What happens if one of my trusted contacts loses their share or becomes unavailable?",
      answer:
        "That's the beauty of our multi-party protection system. As long as your minimum required number of shares can be gathered (which you choose when setting up protection), your family can still access your information. For example, if you distributed to 5 people and required 3 shares minimum, your family can still recover everything even if 2 people are unavailable. This provides both security and peace of mind for unexpected circumstances.",
    },
    {
      question: "How do wellness check-ins protect my family?",
      answer:
        "Our wellness check-in system provides peace of mind for you and your loved ones. You choose how often to check in (weekly, bi-weekly, or monthly), and we'll send you friendly reminders. If you miss a check-in, your designated family members, executors, or trustees are automatically notified that they may need to access your protected information. This ensures your family is prepared when life's unexpected moments arrive.",
    },
    {
      question: "What types of documents and assets can I protect?",
      answer: (
        <div>
          You can protect virtually any digital asset or document your family may need. Storage capacity varies by plan:
          <ul className="mt-2 list-disc pl-6 space-y-1">
            <li>
              <strong>Personal plan:</strong> Cryptocurrency keys, passwords, and small documents using your own storage
            </li>
            <li>
              <strong>Family Legacy plan:</strong> Wills, trusts, deeds, financial accounts, and more—up to 10MB per asset with permanent blockchain storage
            </li>
            <li>
              <strong>Comprehensive Estate plan:</strong> Everything including family messages, business documents, estate plans—up to 5GB total with permanent blockchain storage
            </li>
          </ul>
        </div>
      ),
    },
    {
      question:
        "What's the difference between permanent blockchain storage and traditional storage?",
      answer: (
        <div>
          <p className="mb-2">
            We offer two approaches to ensure your legacy endures:
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>Self-hosted storage:</strong> Maintain complete control by using your own storage solution—ideal for those who prefer total independence.
            </li>
            <li>
              <strong>Permanent blockchain storage (Arweave):</strong> Your encrypted information is stored permanently on a decentralized blockchain, ensuring it remains accessible for generations—even centuries from now. Perfect for multi-generational wealth transfer.
            </li>
          </ul>
          <p className="mt-2">
            Our Comprehensive Estate plan also includes enterprise-grade cloud backup for maximum redundancy and peace of mind.
          </p>
        </div>
      ),
    },
    {
      question: "How many family members and trusted advisors can I designate?",
      answer: (
        <div>
          <p className="mb-2">You can designate trusted contacts based on your plan:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>Personal plan:</strong> Up to 10 family members or trusted advisors
            </li>
            <li>
              <strong>Family Legacy plan:</strong> Up to 20 contacts including family, executors, and attorneys
            </li>
            <li>
              <strong>Comprehensive Estate plan:</strong> Up to 200 beneficiaries, trustees, and advisors
            </li>
          </ul>
          <p className="mt-2">
            Designated contacts receive notifications but can only access your protected information if you've distributed a share to them—you maintain complete control.
          </p>
        </div>
      ),
    },
    {
      question: "What if Lightkpr goes out of business? Will my family still be able to access our protected assets?",
      answer: (
        <div>
          Your family's access to your legacy is guaranteed, regardless of what happens to Lightkpr. Here's why:
          <ol className="mt-2 list-decimal pl-6 space-y-1">
            <li>All encryption happens on your device—we never hold the keys</li>
            <li>Shares can be distributed and stored completely independently of our platform</li>
            <li>
              The mathematical recovery process is publicly documented and can be implemented by any developer
            </li>
            <li>
              Permanent blockchain storage (Arweave) ensures your encrypted information remains accessible forever, completely independent of our company
            </li>
          </ol>
          <p className="mt-2">
            Your family's inheritance is protected by mathematics and decentralization, not by any single company.
          </p>
        </div>
      ),
    },
    {
      question: "Can I safely protect my cryptocurrency and digital asset holdings for my heirs?",
      answer: (
        <div>
          Absolutely. Cryptocurrency inheritance is one of our most important use cases. We provide:
          <ul className="mt-2 list-disc pl-6 space-y-1">
            <li>Military-grade splitting of private keys—no single person can access them</li>
            <li>Complete privacy through zero-knowledge encryption</li>
            <li>Permanent blockchain storage ensures your keys survive for generations</li>
            <li>Wellness check-ins automatically alert your beneficiaries when it's time to access</li>
          </ul>
          <p className="mt-2">
            Thousands of Bitcoin and Ethereum are lost forever each year because families don't have access to private keys. Don't let your digital wealth disappear.
          </p>
        </div>
      ),
    },
    {
      question:
        "Can I update who has access or change the number of shares required?",
      answer:
        "For security reasons, the distribution structure (number of shares and minimum required) cannot be changed after creation—this is a fundamental security feature that prevents unauthorized modification. However, you can easily create a new protected asset with different settings and distribute new shares to your updated list of trusted parties. We recommend reviewing your estate plan annually and updating as your family situation evolves.",
    },
  ];

  return (
    <>
      <SEO
        title="Estate Planning & Legacy Protection FAQ - Lightkpr"
        description="Common questions about protecting your wealth and securing your family's future. Learn how to safely transfer cryptocurrency, wills, and assets to your heirs with bank-grade security."
        keywords={[
          ...keywordCategories.security,
          ...keywordCategories.features,
          'estate planning FAQ',
          'digital inheritance questions',
          'cryptocurrency inheritance',
          'legacy protection help',
          'wealth transfer guide',
          'family asset protection',
          'estate security questions',
          'digital legacy planning',
          'heir access planning'
        ]}
        type="article"
        additionalMetaTags={[
          { name: 'og:locale', content: 'en_US' },
          { name: 'article:section', content: 'Estate Planning' },
          { name: 'article:tag', content: 'Family Security' }
        ]}
      />
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
            Your Questions About Protecting Your Family's Future
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
            Common questions about estate planning, legacy protection, and securing your wealth for the next generation
          </p>
        </div>

        <div className="mt-12">
          <dl className="space-y-6">
            {faqs.map((faq, index) => (
              <div key={index} className="border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                <dt className="text-lg">
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="flex justify-between w-full px-4 py-5 text-left text-gray-900 dark:text-white focus:outline-none"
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
                  <div className="text-base text-gray-600 dark:text-gray-300">
                    {faq.answer}
                  </div>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Still have questions?</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Technical Documentation</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Find detailed technical information about how LightKPR works.
              </p>
              <a
                href="https://github.com/edgarbarrantes/lightkpr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-navy-600 dark:text-navy-400 hover:text-navy-800 dark:hover:text-navy-300 font-medium"
              >
                View Documentation →
              </a>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Community Support</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Get help from the community or report issues.
              </p>
              <a
                href="https://github.com/edgarbarrantes/lightkpr/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-navy-600 dark:text-navy-400 hover:text-navy-800 dark:hover:text-navy-300 font-medium"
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