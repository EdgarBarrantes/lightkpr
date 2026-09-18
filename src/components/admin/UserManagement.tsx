import { useEffect, useState } from 'react';
import { searchUsers, getUserDetails } from '../../lib/admin';

interface UserSearchResult {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at?: string;
  is_premium: boolean;
  secret_count: number;
  contact_count: number;
}

interface UserDetail {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at?: string;
  is_premium: boolean;
  plan_type: string;
  subscription_status?: string;
  secret_count: number;
  contact_count: number;
  total_payments: number;
  notification_count: number;
}

export function UserManagement() {
  const [users, setUsers] = useState<UserSearchResult[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    handleSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const results = await searchUsers(searchTerm, 50, 0);
      setUsers(results);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (userId: string) => {
    setDetailsLoading(true);
    try {
      const details = await getUserDetails(userId);
      setSelectedUser(details);
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        {/* Header */}
        <div className="border-b border-gray-200 pb-5 mb-6">
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="mt-2 text-sm text-gray-500">
            Search and manage user accounts
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Search by email or user ID..."
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-navy-500 focus:ring-navy-500 sm:text-sm"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* User List */}
          <div className="lg:col-span-2">
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              {loading ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-12">
                  <svg
                    className="mx-auto h-12 w-12 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Try a different search term
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {users.map((user) => (
                    <li key={user.id}>
                      <button
                        onClick={() => handleViewDetails(user.id)}
                        className="w-full text-left px-4 py-4 sm:px-6 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center">
                              <p className="text-sm font-medium text-navy-600 truncate">
                                {user.email}
                              </p>
                              {user.is_premium && (
                                <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  Premium
                                </span>
                              )}
                            </div>
                            <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                              <span>
                                {user.secret_count} {user.secret_count === 1 ? 'secret' : 'secrets'}
                              </span>
                              <span className="text-gray-400">•</span>
                              <span>
                                {user.contact_count} {user.contact_count === 1 ? 'contact' : 'contacts'}
                              </span>
                              <span className="text-gray-400">•</span>
                              <span>
                                Joined {new Date(user.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* User Details Panel */}
          <div className="lg:col-span-1">
            {detailsLoading ? (
              <div className="bg-white shadow sm:rounded-lg p-6">
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                </div>
              </div>
            ) : selectedUser ? (
              <div className="bg-white shadow sm:rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                    User Details
                  </h3>

                  <dl className="space-y-4">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Email</dt>
                      <dd className="mt-1 text-sm text-gray-900 break-all">{selectedUser.email}</dd>
                    </div>

                    <div>
                      <dt className="text-sm font-medium text-gray-500">User ID</dt>
                      <dd className="mt-1 text-xs text-gray-900 font-mono break-all">{selectedUser.id}</dd>
                    </div>

                    <div>
                      <dt className="text-sm font-medium text-gray-500">Plan</dt>
                      <dd className="mt-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          selectedUser.is_premium ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {selectedUser.plan_type}
                        </span>
                      </dd>
                    </div>

                    {selectedUser.subscription_status && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Subscription Status</dt>
                        <dd className="mt-1">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            selectedUser.subscription_status === 'active' ? 'bg-green-100 text-green-800' :
                            selectedUser.subscription_status === 'cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {selectedUser.subscription_status}
                          </span>
                        </dd>
                      </div>
                    )}

                    <div>
                      <dt className="text-sm font-medium text-gray-500">Created</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {new Date(selectedUser.created_at).toLocaleString()}
                      </dd>
                    </div>

                    {selectedUser.last_sign_in_at && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Last Sign In</dt>
                        <dd className="mt-1 text-sm text-gray-900">
                          {new Date(selectedUser.last_sign_in_at).toLocaleString()}
                        </dd>
                      </div>
                    )}

                    <div className="border-t border-gray-200 pt-4">
                      <dt className="text-sm font-medium text-gray-500 mb-2">Activity</dt>
                      <dd className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Secrets</span>
                          <span className="font-medium text-gray-900">{selectedUser.secret_count}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Contacts</span>
                          <span className="font-medium text-gray-900">{selectedUser.contact_count}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Notifications</span>
                          <span className="font-medium text-gray-900">{selectedUser.notification_count}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Total Payments</span>
                          <span className="font-medium text-green-600">${selectedUser.total_payments.toFixed(2)}</span>
                        </div>
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 shadow sm:rounded-lg p-6">
                <div className="text-center text-gray-500 text-sm">
                  Select a user to view details
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
