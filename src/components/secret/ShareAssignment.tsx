import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getActiveContacts, type Contact } from '../../lib/contacts';
import { supabase } from '../../config/supabase';

interface ShareAssignmentProps {
  secretId?: string;
  totalShares: number;
  threshold: number;
  shares: string[]; // Array of share data
  onAssignmentsComplete?: () => void;
}

interface ShareAssignment {
  shareNumber: number;
  contactId: string | null;
  contact?: Contact;
  shareData: string;
}

export function ShareAssignment({
  secretId,
  totalShares,
  threshold,
  shares,
  onAssignmentsComplete
}: ShareAssignmentProps) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [assignments, setAssignments] = useState<ShareAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadContacts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loader depends only on `user`
  }, [user]);

  useEffect(() => {
    // Initialize assignments
    const initialAssignments: ShareAssignment[] = [];
    for (let i = 0; i < totalShares; i++) {
      initialAssignments.push({
        shareNumber: i + 1,
        contactId: null,
        shareData: shares[i] || ''
      });
    }
    setAssignments(initialAssignments);
  }, [totalShares, shares]);

  const loadContacts = async () => {
    if (!user) return;

    try {
      const activeContacts = await getActiveContacts(user.id);
      setContacts(activeContacts);
    } catch (err) {
      setError('Failed to load contacts');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignment = (shareNumber: number, contactId: string) => {
    setAssignments(prev =>
      prev.map(assignment =>
        assignment.shareNumber === shareNumber
          ? {
              ...assignment,
              contactId: contactId || null,
              contact: contacts.find(c => c.id === contactId)
            }
          : assignment
      )
    );
  };

  const handleSendShares = async () => {
    if (!secretId) {
      setError('Secret ID is required to send shares');
      return;
    }

    const assignedShares = assignments.filter(a => a.contactId);
    if (assignedShares.length === 0) {
      setError('Please assign at least one share to a contact');
      return;
    }

    if (assignedShares.length < threshold) {
      setError(`You must assign at least ${threshold} shares (threshold requirement)`);
      return;
    }

    setSending(true);
    setError(null);
    setSuccess(null);

    try {
      const results = await Promise.all(
        assignedShares.map(async (assignment) => {
          const { data, error } = await supabase.rpc('send_share_to_contact', {
            p_secret_id: secretId,
            p_contact_id: assignment.contactId,
            p_share_number: assignment.shareNumber,
            p_share_data: assignment.shareData
          });

          if (error) throw error;
          return data;
        })
      );

      setSuccess(`Successfully queued ${results.length} share${results.length > 1 ? 's' : ''} for delivery`);

      if (onAssignmentsComplete) {
        onAssignmentsComplete();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send shares');
      console.error('Error sending shares:', err);
    } finally {
      setSending(false);
    }
  };

  const assignedCount = assignments.filter(a => a.contactId).length;
  const canSend = assignedCount >= threshold;

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
      </div>
    );
  }

  if (contacts.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              No Contacts Available
            </h3>
            <p className="mt-2 text-sm text-yellow-700">
              You need to add trusted contacts before you can assign shares.{' '}
              <a href="/contacts" className="font-medium underline text-yellow-700 hover:text-yellow-600">
                Add contacts now
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4">
        <h3 className="text-lg font-medium text-gray-900">Assign Shares to Contacts</h3>
        <p className="mt-1 text-sm text-gray-500">
          Assign each secret share to a trusted contact. You must assign at least {threshold} shares (threshold).
        </p>
        <div className="mt-2 flex items-center text-sm">
          <span className={`font-medium ${canSend ? 'text-green-600' : 'text-gray-600'}`}>
            {assignedCount} of {totalShares} shares assigned
          </span>
          {canSend && (
            <svg className="ml-2 h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <p className="text-sm text-green-600">{success}</p>
        </div>
      )}

      {/* Assignment List */}
      <div className="space-y-3">
        {assignments.map((assignment) => (
          <div
            key={assignment.shareNumber}
            className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg"
          >
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center w-10 h-10 bg-navy-100 rounded-full">
                  <span className="text-sm font-medium text-navy-600">
                    {assignment.shareNumber}
                  </span>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <select
                  value={assignment.contactId || ''}
                  onChange={(e) => handleAssignment(assignment.shareNumber, e.target.value)}
                  className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-navy-500 focus:border-navy-500 sm:text-sm rounded-md"
                >
                  <option value="">Select a contact...</option>
                  {contacts
                    .filter(
                      (contact) =>
                        !assignments.some(
                          (a) => a.contactId === contact.id && a.shareNumber !== assignment.shareNumber
                        )
                    )
                    .map((contact) => (
                      <option key={contact.id} value={contact.id}>
                        {contact.full_name} ({contact.email})
                        {contact.relationship && ` - ${contact.relationship}`}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            {assignment.contactId && (
              <div className="ml-4 flex-shrink-0">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Assigned
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-medium text-blue-800">How Share Assignment Works</h3>
            <div className="mt-2 text-sm text-blue-700">
              <ul className="list-disc pl-5 space-y-1">
                <li>Each contact receives ONE share via email</li>
                <li>A contact cannot receive multiple shares for the same secret</li>
                <li>You must assign at least {threshold} shares (your threshold setting)</li>
                <li>Shares will be sent immediately after confirmation</li>
                <li>Contacts can use their share to recover the secret if needed</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3">
        <button
          type="button"
          onClick={() => setAssignments(prev => prev.map(a => ({ ...a, contactId: null, contact: undefined })))}
          className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
        >
          Clear All
        </button>
        <button
          type="button"
          onClick={handleSendShares}
          disabled={!canSend || sending}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Sending...
            </>
          ) : (
            `Send ${assignedCount} Share${assignedCount !== 1 ? 's' : ''}`
          )}
        </button>
      </div>
    </div>
  );
}
