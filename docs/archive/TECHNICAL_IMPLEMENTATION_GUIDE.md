# Technical Implementation Guide - Missing Features

This document provides detailed implementation instructions for incomplete features identified in the codebase.

---

## 🚨 CRITICAL: Emergency Release Function

### Problem
The `trigger_emergency_release()` database function is referenced but never defined.

**Referenced in**:
- `/src/components/secret/EmergencyReleaseModal.tsx:27-28`
- `/supabase/migrations/008_add_grace_period.sql:170`

**Error if called**: `function trigger_emergency_release(uuid) does not exist`

### Solution: Create Migration

**File**: `/supabase/migrations/012_create_emergency_release_function.sql`

```sql
-- Emergency Release Function
-- Immediately releases all shares to assigned contacts via email

CREATE OR REPLACE FUNCTION trigger_emergency_release(p_secret_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_secret RECORD;
  v_contact RECORD;
  v_share RECORD;
  v_notification_id UUID;
  v_contacts_notified INT := 0;
BEGIN
  -- Get the secret and verify ownership
  SELECT s.*, u.id as user_id
  INTO v_secret
  FROM secrets s
  JOIN auth.users u ON u.id = s.user_id
  WHERE s.id = p_secret_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Secret not found';
  END IF;

  -- Verify the caller owns this secret
  IF v_secret.user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: You do not own this secret';
  END IF;

  -- Check if already released
  IF v_secret.is_revealed = TRUE THEN
    RAISE EXCEPTION 'Secret has already been released';
  END IF;

  -- Mark secret as revealed
  UPDATE secrets
  SET
    is_revealed = TRUE,
    revealed_at = NOW()
  WHERE id = p_secret_id;

  -- Log the emergency release
  INSERT INTO audit_logs (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    v_secret.user_id,
    'emergency_release',
    'secret',
    p_secret_id,
    jsonb_build_object(
      'secret_id', p_secret_id,
      'description', v_secret.description,
      'timestamp', NOW()
    )
  );

  -- Queue notifications for all contacts with assigned shares
  FOR v_contact IN
    SELECT DISTINCT c.*
    FROM contacts c
    JOIN secret_shares ss ON ss.contact_id = c.id
    WHERE ss.secret_id = p_secret_id
      AND ss.share_data IS NOT NULL
  LOOP
    -- Get the share data for this contact
    SELECT share_data, share_index
    INTO v_share
    FROM secret_shares
    WHERE secret_id = p_secret_id
      AND contact_id = v_contact.id
    LIMIT 1;

    -- Create notification for emergency share delivery
    INSERT INTO notifications (
      user_id,
      type,
      priority,
      subject,
      message,
      recipient_email,
      metadata,
      scheduled_for
    )
    VALUES (
      v_secret.user_id,
      'emergency_share_release',
      'high',
      'URGENT: Emergency Beacon Release',
      format(
        'This is an emergency release of a beacon share. ' ||
        'The owner has triggered an immediate release. ' ||
        'Your share is: %s',
        v_share.share_data
      ),
      v_contact.email,
      jsonb_build_object(
        'secret_id', p_secret_id,
        'contact_id', v_contact.id,
        'share_index', v_share.share_index,
        'share_data', v_share.share_data,
        'contact_name', v_contact.name,
        'emergency_release', true
      ),
      NOW() -- Send immediately
    )
    RETURNING id INTO v_notification_id;

    v_contacts_notified := v_contacts_notified + 1;
  END LOOP;

  -- Return success response
  RETURN jsonb_build_object(
    'success', TRUE,
    'secret_id', p_secret_id,
    'contacts_notified', v_contacts_notified,
    'released_at', NOW(),
    'message', format('Emergency release triggered. Shares sent to %s contacts.', v_contacts_notified)
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Log the error
    INSERT INTO audit_logs (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      auth.uid(),
      'emergency_release_failed',
      'secret',
      p_secret_id,
      jsonb_build_object(
        'error', SQLERRM,
        'timestamp', NOW()
      )
    );

    RAISE;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION trigger_emergency_release(UUID) TO authenticated;

-- Add comment
COMMENT ON FUNCTION trigger_emergency_release(UUID) IS
'Immediately releases all shares to assigned contacts via email in case of emergency. Marks secret as revealed.';
```

### Testing

```sql
-- Test the function
SELECT trigger_emergency_release('your-secret-id-here');

-- Expected result:
{
  "success": true,
  "secret_id": "uuid",
  "contacts_notified": 3,
  "released_at": "2025-11-18T...",
  "message": "Emergency release triggered. Shares sent to 3 contacts."
}

-- Verify notifications were created
SELECT * FROM notifications
WHERE type = 'emergency_share_release'
ORDER BY created_at DESC
LIMIT 5;
```

---

## 🔒 Contact Email Verification

### Current State
Contacts can be added with any email address - no verification.

### Security Risk
- Shares could be sent to typo'd email addresses
- Malicious users could add others' emails
- No confirmation that email is valid/accessible

### Implementation

#### Step 1: Database Migration

**File**: `/supabase/migrations/013_add_contact_verification.sql`

```sql
-- Add verification columns to contacts table
ALTER TABLE contacts
ADD COLUMN is_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN verification_token TEXT,
ADD COLUMN verification_sent_at TIMESTAMPTZ,
ADD COLUMN verified_at TIMESTAMPTZ;

-- Create index for token lookups
CREATE INDEX idx_contacts_verification_token
ON contacts(verification_token)
WHERE verification_token IS NOT NULL;

-- Function to generate verification token
CREATE OR REPLACE FUNCTION generate_contact_verification_token()
RETURNS TRIGGER AS $$
BEGIN
  -- Generate random token on contact creation
  NEW.verification_token := encode(gen_random_bytes(32), 'hex');
  NEW.verification_sent_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate tokens for new contacts
CREATE TRIGGER trigger_generate_verification_token
BEFORE INSERT ON contacts
FOR EACH ROW
EXECUTE FUNCTION generate_contact_verification_token();

-- Function to verify contact email
CREATE OR REPLACE FUNCTION verify_contact_email(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_contact RECORD;
BEGIN
  -- Find contact with this token
  SELECT * INTO v_contact
  FROM contacts
  WHERE verification_token = p_token
    AND is_verified = FALSE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Invalid or expired verification token'
    );
  END IF;

  -- Check if token is expired (24 hours)
  IF v_contact.verification_sent_at < NOW() - INTERVAL '24 hours' THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Verification token has expired'
    );
  END IF;

  -- Mark as verified
  UPDATE contacts
  SET
    is_verified = TRUE,
    verified_at = NOW(),
    verification_token = NULL
  WHERE id = v_contact.id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'contact_id', v_contact.id,
    'email', v_contact.email,
    'verified_at', NOW()
  );
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION verify_contact_email(TEXT) TO anon, authenticated;

-- Prevent share assignment to unverified contacts
CREATE OR REPLACE FUNCTION check_contact_verified()
RETURNS TRIGGER AS $$
DECLARE
  v_is_verified BOOLEAN;
BEGIN
  -- Get verification status
  SELECT is_verified INTO v_is_verified
  FROM contacts
  WHERE id = NEW.contact_id;

  -- Block if not verified
  IF v_is_verified = FALSE THEN
    RAISE EXCEPTION 'Cannot assign share to unverified contact. Contact must verify their email first.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to secret_shares
CREATE TRIGGER check_contact_verified_before_assign
BEFORE INSERT OR UPDATE ON secret_shares
FOR EACH ROW
WHEN (NEW.share_data IS NOT NULL)
EXECUTE FUNCTION check_contact_verified();

COMMENT ON FUNCTION verify_contact_email(TEXT) IS
'Verifies a contact email address using the verification token sent via email';
```

#### Step 2: Edge Function for Sending Verification Emails

**File**: `/supabase/functions/send-verification-email/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const FRONTEND_URL = Deno.env.get('FRONTEND_URL') || 'https://lightkpr.com';

serve(async (req) => {
  try {
    const { contactId } = await req.json();

    if (!contactId) {
      return new Response(
        JSON.stringify({ error: 'Contact ID is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Get contact details
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const { data: contact, error: contactError } = await supabase
      .from('contacts')
      .select('*')
      .eq('id', contactId)
      .single();

    if (contactError || !contact) {
      return new Response(
        JSON.stringify({ error: 'Contact not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Send verification email via Resend
    const verificationUrl = `${FRONTEND_URL}/verify-contact?token=${contact.verification_token}`;

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'LightKPR <noreply@lightkpr.com>',
        to: contact.email,
        subject: 'Verify your email for LightKPR',
        html: `
          <h2>Verify Your Email</h2>
          <p>Hi ${contact.name},</p>
          <p>You've been added as a trusted contact on LightKPR. Please verify your email address to receive beacon shares.</p>
          <p><a href="${verificationUrl}" style="background: #1a56db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Verify Email</a></p>
          <p>Or copy this link:</p>
          <p style="color: #666; font-size: 12px;">${verificationUrl}</p>
          <p style="margin-top: 30px; color: #999; font-size: 12px;">This link expires in 24 hours.</p>
        `,
      }),
    });

    if (!emailResponse.ok) {
      throw new Error('Failed to send verification email');
    }

    return new Response(
      JSON.stringify({ success: true, email: contact.email }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
```

#### Step 3: Update Frontend Contact Management

**File**: `/src/components/contacts/ContactManagement.tsx`

Add verification status indicator and resend button:

```typescript
// After each contact name, show verification badge
{contact.is_verified ? (
  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
    <CheckCircle className="h-3 w-3 mr-1" />
    Verified
  </span>
) : (
  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200">
    <Clock className="h-3 w-3 mr-1" />
    Pending Verification
  </span>
)}

// Add resend verification button for unverified contacts
{!contact.is_verified && (
  <button
    onClick={() => resendVerification(contact.id)}
    className="text-sm text-navy-600 dark:text-navy-400 hover:underline"
  >
    Resend Verification
  </button>
)}
```

#### Step 4: Create Verification Page

**File**: `/src/pages/VerifyContact.tsx`

```typescript
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../config/supabase';

export function VerifyContact() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Invalid verification link');
      return;
    }

    verifyEmail(token);
  }, [searchParams]);

  async function verifyEmail(token: string) {
    try {
      const { data, error } = await supabase.rpc('verify_contact_email', {
        p_token: token
      });

      if (error) throw error;

      if (data.success) {
        setStatus('success');
        setMessage(`Email ${data.email} verified successfully!`);
      } else {
        setStatus('error');
        setMessage(data.error || 'Verification failed');
      }
    } catch (error) {
      setStatus('error');
      setMessage('An error occurred during verification');
      console.error(error);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 shadow-lg rounded-lg p-8">
        {status === 'verifying' && (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-300">Verifying your email...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 dark:bg-green-900">
              <svg className="h-6 w-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">Email Verified!</h2>
            <p className="mt-2 text-gray-600 dark:text-gray-300">{message}</p>
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              You can now receive beacon shares from your trusted contacts.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900">
              <svg className="h-6 w-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">Verification Failed</h2>
            <p className="mt-2 text-gray-600 dark:text-gray-300">{message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 📊 Audit Log Viewer UI

### Current State
- Database table exists: `audit_logs`
- Logging function exists: `logAdminAction()`
- No UI to view logs

### Implementation

**File**: `/src/components/admin/AuditLogs.tsx`

```typescript
import { useEffect, useState } from 'react';
import { supabase } from '../../config/supabase';
import { format } from 'date-fns';

interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: any;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    action: '',
    resourceType: '',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    fetchLogs();
  }, [filter]);

  async function fetchLogs() {
    setLoading(true);
    try {
      let query = supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (filter.action) {
        query = query.eq('action', filter.action);
      }
      if (filter.resourceType) {
        query = query.eq('resource_type', filter.resourceType);
      }
      if (filter.startDate) {
        query = query.gte('created_at', filter.startDate);
      }
      if (filter.endDate) {
        query = query.lte('created_at', filter.endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  }

  function exportToCSV() {
    const headers = ['Timestamp', 'User ID', 'Action', 'Resource Type', 'Resource ID', 'IP Address'];
    const rows = logs.map(log => [
      format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss'),
      log.user_id,
      log.action,
      log.resource_type,
      log.resource_id || '',
      log.ip_address || '',
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Audit Logs</h2>
        <button
          onClick={exportToCSV}
          className="px-4 py-2 bg-navy-600 text-white rounded-md hover:bg-navy-700"
        >
          Export to CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow grid grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Action</label>
          <select
            value={filter.action}
            onChange={(e) => setFilter({ ...filter, action: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
          >
            <option value="">All Actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="delete">Delete</option>
            <option value="emergency_release">Emergency Release</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Resource Type</label>
          <select
            value={filter.resourceType}
            onChange={(e) => setFilter({ ...filter, resourceType: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
          >
            <option value="">All Types</option>
            <option value="user">User</option>
            <option value="secret">Secret</option>
            <option value="contact">Contact</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</label>
          <input
            type="date"
            value={filter.startDate}
            onChange={(e) => setFilter({ ...filter, startDate: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">End Date</label>
          <input
            type="date"
            value={filter.endDate}
            onChange={(e) => setFilter({ ...filter, endDate: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Timestamp</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">User ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Action</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Resource</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                  {format(new Date(log.created_at), 'MMM d, yyyy HH:mm:ss')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">
                  {log.user_id.substring(0, 8)}...
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-navy-100 dark:bg-navy-900 text-navy-800 dark:text-navy-200">
                    {log.action}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {log.resource_type}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                  {JSON.stringify(log.details)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
          </div>
        )}

        {!loading && logs.length === 0 && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No audit logs found
          </div>
        )}
      </div>
    </div>
  );
}
```

Add route in AdminDashboard.tsx:

```typescript
import { AuditLogs } from './AuditLogs';

// In the admin navigation
<Link to="/admin/audit-logs">Audit Logs</Link>

// In routes
<Route path="/admin/audit-logs" element={<AuditLogs />} />
```

---

## More implementations available in separate documentation files. This covers the most critical missing pieces.
