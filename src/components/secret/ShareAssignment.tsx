import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getActiveContacts, type Contact } from '../../lib/contacts';
import { supabase } from '../../config/supabase';

interface ShareAssignmentProps {
  secretId: string;
  totalShares: number;
  threshold: number;
  /** Share documents (combinedShare JSON), index 0 = share #1. */
  shares: string[];
  onAssignmentsComplete?: () => void;
}

interface Assignment {
  shareNumber: number;
  contactId: string | null;
  shareData: string;
}

/**
 * Lets the owner hand shares to trusted contacts. Assigned shares are stored by LightKPR
 * (encrypted beacon share + key share) so they can be emailed automatically when a
 * check-in is missed. By default the server refuses to hold a full threshold of shares;
 * the owner must opt in to that explicitly.
 */
export function ShareAssignment({ secretId, totalShares, threshold, shares, onAssignmentsComplete }: ShareAssignmentProps) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [allowCustody, setAllowCustody] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    if (!user) return;
    try {
      setContacts(await getActiveContacts(user.id));
    } catch (err) {
      setError('Failed to load contacts');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    setAssignments(Array.from({ length: totalShares }, (_, i) => ({ shareNumber: i + 1, contactId: null, shareData: shares[i] || '' })));
  }, [totalShares, shares]);

  const assignedCount = assignments.filter((a) => a.contactId).length;
  const maxWithoutCustody = threshold - 1;
  const overCap = !allowCustody && assignedCount > maxWithoutCustody;

  const handleAssignment = (shareNumber: number, contactId: string) => {
    setAssignments((prev) => prev.map((a) => (a.shareNumber === shareNumber ? { ...a, contactId: contactId || null } : a)));
  };

  const handleSendShares = async () => {
    const assigned = assignments.filter((a) => a.contactId && a.shareData);
    if (assigned.length === 0) {
      setError('Assign at least one share to a contact');
      return;
    }
    if (overCap) {
      setError(`Without server custody LightKPR can store at most ${maxWithoutCustody} share(s) of this beacon.`);
      return;
    }
    setSending(true);
    setError(null);
    setSuccess(null);
    try {
      if (allowCustody) {
        const { error: custodyError } = await supabase.from('secrets').update({ allow_server_custody: true }).eq('id', secretId);
        if (custodyError) throw custodyError;
      }
      for (const assignment of assigned) {
        const { error: rpcError } = await supabase.rpc('send_share_to_contact', {
          p_secret_id: secretId,
          p_contact_id: assignment.contactId,
          p_share_number: assignment.shareNumber,
          p_share_data: assignment.shareData,
        });
        if (rpcError) throw rpcError;
      }
      setSuccess(`${assigned.length} share${assigned.length > 1 ? 's' : ''} stored and queued for delivery by email.`);
      onAssignmentsComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send shares');
      console.error('Error sending shares:', err);
    } finally {
      setSending(false);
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
      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Deliver shares to trusted contacts</h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Shares you assign here are stored by LightKPR and emailed to the contact now, and again automatically if you miss a check-in.
          Shares you do not assign exist only in your downloads.
        </p>
        <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          {assignedCount} of {totalShares} shares assigned. {threshold} shares restore the beacon.
        </p>
      </div>

      {contacts.length === 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-md p-4 text-sm text-yellow-800 dark:text-yellow-200">
          You have no active contacts yet.{' '}
          <a href="/contacts" className="font-medium underline">
            Add contacts
          </a>{' '}
          to deliver shares by email. You can also distribute the downloaded PDFs yourself.
        </div>
      )}

      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4 text-sm text-red-700 dark:text-red-300">{error}</div>}
      {success && <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-md p-4 text-sm text-green-700 dark:text-green-300">{success}</div>}

      {contacts.length > 0 && (
        <>
          <div className="space-y-3">
            {assignments.map((assignment) => (
              <div key={assignment.shareNumber} className="flex items-center space-x-4 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="flex items-center justify-center w-9 h-9 bg-navy-100 dark:bg-navy-900 rounded-full text-sm font-medium text-navy-700 dark:text-navy-200">
                  {assignment.shareNumber}
                </div>
                <select
                  value={assignment.contactId || ''}
                  onChange={(e) => handleAssignment(assignment.shareNumber, e.target.value)}
                  className="block w-full pl-3 pr-10 py-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-navy-500 focus:border-navy-500 sm:text-sm rounded-md"
                >
                  <option value="">Keep offline (not stored by LightKPR)</option>
                  {contacts
                    .filter((c) => !assignments.some((a) => a.contactId === c.id && a.shareNumber !== assignment.shareNumber))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name} ({c.email}){c.relationship ? ` - ${c.relationship}` : ''}
                      </option>
                    ))}
                </select>
              </div>
            ))}
          </div>

          <div className={`rounded-md border p-4 text-sm ${overCap ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'}`}>
            <p className="text-gray-800 dark:text-gray-200">
              <strong>Who can read this beacon?</strong> Anyone holding {threshold} shares. By default LightKPR stores at most {maxWithoutCustody} share
              {maxWithoutCustody === 1 ? '' : 's'}, so our servers can never reconstruct it. At least one share must then be kept offline (for example in your will or with your attorney).
            </p>
            <label className="mt-3 flex items-start space-x-2 text-gray-800 dark:text-gray-200">
              <input type="checkbox" checked={allowCustody} onChange={(e) => setAllowCustody(e.target.checked)} className="mt-0.5 h-4 w-4 text-navy-600 border-gray-300 rounded" />
              <span>
                Allow LightKPR to store enough shares to release this beacon fully automatically. I understand this means LightKPR could technically reconstruct it.
              </span>
            </label>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setAssignments((prev) => prev.map((a) => ({ ...a, contactId: null })))}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleSendShares}
              disabled={assignedCount === 0 || overCap || sending}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? 'Sending...' : `Store and email ${assignedCount} share${assignedCount === 1 ? '' : 's'}`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
