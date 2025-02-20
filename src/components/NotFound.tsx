import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SEO } from './common/SEO';

export function NotFound() {
  const navigate = useNavigate();

  const handleGoBack = () => {
    if (window.history.length > 2) {
      window.history.back();
    } else {
      navigate('/');
    }
  };

  return (
    <>
      <SEO
        title="Page Not Found - 404 Error"
        description="The page you're looking for doesn't exist or has been moved. Return to Lightkpr's homepage or try our help section."
        noindex={true}
        type="website"
        additionalMetaTags={[
          { name: 'robots', content: 'noindex, nofollow' },
          { name: 'googlebot', content: 'noindex, nofollow' }
        ]}
      />
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-indigo-600">404</h1>
          <h2 className="mt-4 text-3xl font-semibold text-gray-900">Page Not Found</h2>
          <p className="mt-2 text-lg text-gray-600">The page you're looking for doesn't exist or has been moved.</p>
          <div className="mt-6 space-x-4">
            <Link
              to="/"
              className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Go Home
            </Link>
            <button
              onClick={handleGoBack}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    </>
  );
} 