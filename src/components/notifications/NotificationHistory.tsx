import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  getNotificationLogs,
  getNotificationStats,
  type NotificationLog,
  type NotificationType
} from '../../lib/notifications';

const notificationTypeLabels: Record<NotificationType, string> = {
  check_in_reminder: 'Check-in Reminder',
  grace_period_warning: 'Grace Period Warning',
  missed_check_in_alert: 'Missed Check-in Alert',
  emergency_release: 'Emergency Release',
  welcome_email: 'Welcome Email',
  share_delivered: 'Share Delivered',
  contact_added: 'Contact Added'
};

const statusColors = {
  sent: 'bg-green-100 text-green-800',
  delivered: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800',
  bounced: 'bg-red-100 text-red-800'
};

export function NotificationHistory() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<NotificationType | 'all'>('all');

  useEffect(() => {
    if (user) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loader depends only on `user`
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const [logsData, statsData] = await Promise.all([
        getNotificationLogs(user.id, 100),
        getNotificationStats(user.id)
      ]);

      setLogs(logsData);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching notification data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = filter === 'all'
    ? logs
    : logs.filter(log => log.notification_type === filter);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="border-b border-gray-200 pb-5">
          <h2 className="text-lg font-medium text-gray-900">Notification History</h2>
          <p className="mt-2 text-sm text-gray-500">
            View all email notifications sent from your account
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Sent</dt>
                      <dd className="text-lg font-medium text-gray-900">{stats.total}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Successfully Delivered</dt>
                      <dd className="text-lg font-medium text-gray-900">{stats.sent}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Failed</dt>
                      <dd className="text-lg font-medium text-gray-900">{stats.failed}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filter */}
        <div className="mt-6">
          <label htmlFor="filter" className="block text-sm font-medium text-gray-700">
            Filter by Type
          </label>
          <select
            id="filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as NotificationType | 'all')}
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-navy-500 focus:border-navy-500 sm:text-sm rounded-md"
          >
            <option value="all">All Notifications</option>
            <option value="check_in_reminder">Check-in Reminders</option>
            <option value="missed_check_in_alert">Missed Check-in Alerts</option>
            <option value="emergency_release">Emergency Releases</option>
            <option value="welcome_email">Welcome Emails</option>
            <option value="share_delivered">Share Deliveries</option>
            <option value="contact_added">Contact Added</option>
          </select>
        </div>

        {/* Notification List */}
        <div className="mt-6 bg-white shadow overflow-hidden sm:rounded-md">
          {filteredLogs.length === 0 ? (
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
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No notifications</h3>
              <p className="mt-1 text-sm text-gray-500">
                {filter === 'all'
                  ? 'No notifications have been sent yet.'
                  : `No ${notificationTypeLabels[filter as NotificationType].toLowerCase()} notifications found.`}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {filteredLogs.map((log) => (
                <li key={log.id} className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center">
                        <p className="text-sm font-medium text-navy-600 truncate">
                          {notificationTypeLabels[log.notification_type]}
                        </p>
                        <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[log.status]}`}>
                          {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-col sm:flex-row sm:space-x-6">
                        <div className="flex items-center text-sm text-gray-500">
                          <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          {log.recipient_email}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {new Date(log.created_at).toLocaleString()}
                        </div>
                      </div>
                      {log.error_message && (
                        <p className="mt-2 text-sm text-red-600">
                          Error: {log.error_message}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
