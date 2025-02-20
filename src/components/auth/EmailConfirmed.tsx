import React from 'react';
import { Link } from 'react-router-dom';

export function EmailConfirmed() {
  return (
    <div className="min-h-[calc(100vh-144px)] flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Email confirmed!</h2>
          <p className="mt-4 text-base text-gray-600">
            You can now sign in to your account and start using Lightkpr
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              to="/signin"
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Sign in to your account
            </Link>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            Need help? {' '}
            <a
              href="mailto:support@lightkpr.com"
              className="font-medium text-indigo-600 hover:text-indigo-500"
            >
              Contact support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
} 