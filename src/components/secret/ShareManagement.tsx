import { useEffect, useState } from 'react';
import { supabase } from '../../config/supabase';
import type { Contact } from '../../lib/contacts';

interface ShareAssignmentRecord {
  id: string;
  secret_id: string;
  contact_id: string;
  share_number: number;
  is_delivered: boolean;
  delivery_method?: string;
  email_sent_at?: string;
  created_at: string;
  contact?: Contact;
}

interface ShareManagementProps {
  secretId: string;
  secretDescription: string;
  totalShares: number;
  threshold: number;
}

export function ShareManagement({
  secretId,
  secretDescription,
  totalShares,
  threshold
}: ShareManagementProps) {
  const [assignments, setAssignments] = useState<ShareAssignmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAssignments();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loader depends only on `secretId`
  }, [secretId]);

  const loadAssignments = async () => {
    try {
      // Get share assignments with contact information
      const { data, error: fetchError } = await supabase
        .from('secret_shares')
        .select(`
          *,
          contact:contacts (
            id,
            full_name,
            email,
            relationship
          )
        `)
        .eq('secret_id', secretId)
        .order('share_number');

      if (fetchError) throw fetchError;

      setAssignments(data || []);
    } catch (err) {
      setError('Failed to load share assignments');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (assignment: ShareAssignmentRecord) => {
    if (assignment.is_delivered) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          Delivered
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          Pending
        </span>
      );
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4">
        <h3 className="text-lg font-medium text-gray-900">Share Distribution</h3>
        <p className="mt-1 text-sm text-gray-500">
          {secretDescription}
        </p>
        <div className="mt-2 flex items-center space-x-4 text-sm">
          <span className="text-gray-600">
            <span className="font-medium">{assignments.length}</span> of {totalShares} shares assigned
          </span>
          <span className="text-gray-400">•</span>
          <span className="text-gray-600">
            Threshold: <span className="font-medium">{threshold}</span> shares needed
          </span>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {assignments.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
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
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No shares assigned yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Shares have not been assigned to contacts for this secret.
          </p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {assignments.map((assignment) => (
              <li key={assignment.id}>
                <div className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="flex items-center justify-center w-10 h-10 bg-navy-100 rounded-full">
                          <span className="text-sm font-medium text-navy-600">
                            #{assignment.share_number}
                          </span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {assignment.contact?.full_name || 'Unknown Contact'}
                        </p>
                        <div className="mt-1 flex items-center space-x-3 text-sm text-gray-500">
                          <span className="flex items-center">
                            <svg className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            {assignment.contact?.email || 'No email'}
                          </span>
                          {assignment.contact?.relationship && (
                            <>
                              <span className="text-gray-400">•</span>
                              <span>{assignment.contact.relationship}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      {getStatusBadge(assignment)}
                      {assignment.email_sent_at && (
                        <div className="text-xs text-gray-500">
                          Sent {new Date(assignment.email_sent_at).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary Card */}
      {assignments.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-blue-800">Share Distribution Status</h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>{assignments.filter(a => a.is_delivered).length}</strong> shares delivered successfully
                  </li>
                  <li>
                    <strong>{assignments.filter(a => !a.is_delivered).length}</strong> shares pending delivery
                  </li>
                  <li>
                    <strong>{totalShares - assignments.length}</strong> shares not yet assigned
                  </li>
                  {assignments.length >= threshold ? (
                    <li className="text-green-700 font-medium">
                      ✓ Minimum threshold met ({threshold} shares required)
                    </li>
                  ) : (
                    <li className="text-yellow-700 font-medium">
                      ⚠ Need {threshold - assignments.length} more share(s) to meet threshold
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
