import { Link } from 'react-router-dom';

export function AccountsNotOpen() {
  return (
    <div className="max-w-xl mx-auto bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Accounts are not open yet</h1>
      <p className="mt-4 text-gray-600 dark:text-gray-300">
        Check-ins, contacts and automatic release are coming soon. The free version works today:
        your beacon is encrypted and split in your browser, and nothing is sent to a server.
      </p>
      <div className="mt-6 flex justify-center gap-4">
        <Link to="/light" className="bg-navy-700 text-white hover:bg-navy-800 px-4 py-2 rounded-md text-sm font-medium">
          Light a beacon for free
        </Link>
        <Link to="/restore" className="text-navy-700 dark:text-navy-400 border border-navy-700 dark:border-navy-500 px-4 py-2 rounded-md text-sm font-medium">
          Restore a beacon
        </Link>
      </div>
    </div>
  );
}
