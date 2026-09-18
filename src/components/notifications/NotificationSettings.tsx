import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../config/supabase';

interface NotificationPreferences {
  check_in_reminders_enabled: boolean;
  missed_check_in_alerts_enabled: boolean;
  emergency_release_enabled: boolean;
  reminder_hours_before: number;
}

export function NotificationSettings() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    check_in_reminders_enabled: true,
    missed_check_in_alerts_enabled: true,
    emergency_release_enabled: true,
    reminder_hours_before: 24
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      loadPreferences();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loader depends only on `user`
  }, [user]);

  const loadPreferences = async () => {
    // Load from user metadata or default settings
    if (user?.user_metadata?.notification_preferences) {
      setPreferences(user.user_metadata.notification_preferences);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          notification_preferences: preferences
        }
      });

      if (error) throw error;

      setMessage({
        type: 'success',
        text: 'Notification preferences saved successfully'
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save preferences'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="border-b border-gray-200 pb-5">
          <h2 className="text-lg font-medium text-gray-900">Notification Settings</h2>
          <p className="mt-2 text-sm text-gray-500">
            Manage your email notification preferences
          </p>
        </div>

        {message && (
          <div className={`mt-4 p-4 rounded-md ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            <p className={`text-sm ${message.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
              {message.text}
            </p>
          </div>
        )}

        {/* Email Notifications */}
        <div className="mt-6 bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Email Notifications
            </h3>

            <div className="space-y-4">
              {/* Check-in Reminders */}
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="check_in_reminders"
                    type="checkbox"
                    checked={preferences.check_in_reminders_enabled}
                    onChange={(e) => setPreferences({
                      ...preferences,
                      check_in_reminders_enabled: e.target.checked
                    })}
                    className="focus:ring-navy-500 h-4 w-4 text-navy-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="check_in_reminders" className="font-medium text-gray-700">
                    Check-in Reminders
                  </label>
                  <p className="text-gray-500">
                    Receive email reminders before your check-in deadline
                  </p>
                </div>
              </div>

              {/* Reminder Timing */}
              {preferences.check_in_reminders_enabled && (
                <div className="ml-7 pl-4 border-l-2 border-gray-200">
                  <label htmlFor="reminder_hours" className="block text-sm font-medium text-gray-700">
                    Send reminder
                  </label>
                  <select
                    id="reminder_hours"
                    value={preferences.reminder_hours_before}
                    onChange={(e) => setPreferences({
                      ...preferences,
                      reminder_hours_before: parseInt(e.target.value)
                    })}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-navy-500 focus:border-navy-500 sm:text-sm rounded-md"
                  >
                    <option value={6}>6 hours before deadline</option>
                    <option value={12}>12 hours before deadline</option>
                    <option value={24}>24 hours before deadline</option>
                    <option value={48}>48 hours before deadline</option>
                    <option value={72}>72 hours before deadline</option>
                  </select>
                </div>
              )}

              {/* Missed Check-in Alerts */}
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="missed_check_in_alerts"
                    type="checkbox"
                    checked={preferences.missed_check_in_alerts_enabled}
                    onChange={(e) => setPreferences({
                      ...preferences,
                      missed_check_in_alerts_enabled: e.target.checked
                    })}
                    className="focus:ring-navy-500 h-4 w-4 text-navy-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="missed_check_in_alerts" className="font-medium text-gray-700">
                    Missed Check-in Alerts to Contacts
                  </label>
                  <p className="text-gray-500">
                    Alert your trusted contacts when you miss a check-in deadline
                  </p>
                </div>
              </div>

              {/* Emergency Release */}
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="emergency_release"
                    type="checkbox"
                    checked={preferences.emergency_release_enabled}
                    onChange={(e) => setPreferences({
                      ...preferences,
                      emergency_release_enabled: e.target.checked
                    })}
                    className="focus:ring-navy-500 h-4 w-4 text-navy-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="emergency_release" className="font-medium text-gray-700">
                    Emergency Secret Release
                  </label>
                  <p className="text-gray-500">
                    Automatically release secret shares to contacts after extended missed check-ins
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </div>
        </div>

        {/* Email Address */}
        <div className="mt-6 bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Notification Email
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              All notifications will be sent to your account email address.
            </p>
            <div className="flex items-center">
              <svg className="h-5 w-5 text-gray-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="text-sm text-gray-900 font-medium">{user?.email}</span>
            </div>
            <p className="mt-2 text-sm text-gray-500">
              To change your email address, visit your{' '}
              <a href="/account" className="text-navy-600 hover:text-navy-500">
                account settings
              </a>.
            </p>
          </div>
        </div>

        {/* Important Information */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-blue-800">
                Important Information
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc pl-5 space-y-1">
                  <li>Disabling check-in reminders may result in missed deadlines</li>
                  <li>Disabling missed check-in alerts means your contacts won't be notified if you miss a check-in</li>
                  <li>Emergency release is a critical safety feature - only disable if you're certain</li>
                  <li>All notification emails come from noreply@lightkpr.com</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
