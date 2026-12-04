import { Link } from 'react-router-dom';
import { SEO } from './common/SEO';

type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
type Status = 'Fixed' | 'Mitigated' | 'Open';

interface Finding {
  id: string;
  severity: Severity;
  title: string;
  status: Status;
}

export const AUDIT_DATE = '18 September 2026';
export const AUDIT_PDF = '/security-audit-2026-09.pdf';

const findings: Finding[] = [
  { id: 'C-1', severity: 'Critical', title: 'Users could grant themselves paid plans from the browser', status: 'Fixed' },
  { id: 'C-2', severity: 'Critical', title: 'Admin and back-office database functions were callable by anyone, including anonymous visitors', status: 'Fixed' },
  { id: 'C-3', severity: 'Critical', title: 'Any user could queue email to arbitrary addresses and rewrite every pending notification', status: 'Fixed' },
  { id: 'C-4', severity: 'Critical', title: 'Check-in intervals were stored in seconds instead of days, releasing beacons almost immediately', status: 'Fixed' },
  { id: 'C-5', severity: 'Critical', title: 'Stripe checkout trusted a client-supplied amount and price id', status: 'Fixed' },
  { id: 'H-1', severity: 'High', title: 'The beacon encryption key was stored in plaintext on the server', status: 'Fixed' },
  { id: 'H-2', severity: 'High', title: 'Two-factor authentication was enforced only in the browser and could be bypassed', status: 'Fixed' },
  { id: 'H-3', severity: 'High', title: 'The server could silently hold enough shares to reconstruct a beacon', status: 'Mitigated' },
  { id: 'H-4', severity: 'High', title: 'Emergency release and grace-period logic crashed at runtime (schema mismatch)', status: 'Fixed' },
  { id: 'H-5', severity: 'High', title: 'Attached files were uploaded unencrypted despite documentation claims', status: 'Fixed' },
  { id: 'M-1', severity: 'Medium', title: 'Post-quantum (ML-KEM) beacons could not be restored from printed shares', status: 'Fixed' },
  { id: 'M-2', severity: 'Medium', title: 'Recursive row-level-security policies broke the admin panel', status: 'Fixed' },
  { id: 'M-3', severity: 'Medium', title: 'API routes allowed any origin with credentials', status: 'Fixed' },
  { id: 'M-4', severity: 'Medium', title: 'No HTTP security headers (HSTS, frame, content-type, CSP)', status: 'Mitigated' },
  { id: 'M-5', severity: 'Medium', title: 'Plan limits and file-size limits were enforced only client-side', status: 'Fixed' },
  { id: 'M-6', severity: 'Medium', title: 'Storage bucket had no object policies and was created from the browser', status: 'Fixed' },
  { id: 'M-7', severity: 'Medium', title: 'Sessions were dropped on token refresh; build, lint and R2 endpoints were broken', status: 'Fixed' },
  { id: 'M-8', severity: 'Medium', title: 'Plan lookup answered for any user id', status: 'Fixed' },
  { id: 'M-9', severity: 'Medium', title: 'Presigned upload size was not enforced server-side', status: 'Fixed' },
  { id: 'L-1', severity: 'Low', title: 'Content-Security-Policy runs in report-only mode until checkout flows are verified', status: 'Open' },
  { id: 'L-2', severity: 'Low', title: 'No request rate limiting on API and auth endpoints', status: 'Open' },
  { id: 'L-3', severity: 'Low', title: 'Shares are delivered inside email bodies', status: 'Open' },
  { id: 'L-4', severity: 'Low', title: 'No cap on share delivery mail to user-supplied addresses', status: 'Fixed' },
];

const severityStyles: Record<Severity, string> = {
  Critical: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  High: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
  Medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
  Low: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
};

const statusStyles: Record<Status, string> = {
  Fixed: 'text-green-700 dark:text-green-300',
  Mitigated: 'text-blue-700 dark:text-blue-300',
  Open: 'text-gray-600 dark:text-gray-300',
};

export function SecurityAudit() {
  const counts = findings.reduce<Record<Severity, number>>(
    (acc, f) => ({ ...acc, [f.severity]: acc[f.severity] + 1 }),
    { Critical: 0, High: 0, Medium: 0, Low: 0 }
  );
  const fixed = findings.filter((f) => f.status !== 'Open').length;

  return (
    <>
      <SEO
        title="Security Review - LightKPR"
        description="Independent-style security review of the LightKPR codebase: findings, severity, and remediation status."
        keywords={['security audit', 'security review', 'penetration test', 'lightkpr security']}
        type="article"
      />
      <div className="max-w-5xl mx-auto px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <div>
          <p className="text-sm font-semibold text-navy-600 dark:text-navy-400 uppercase tracking-wide">Transparency</p>
          <h1 className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">Security review</h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
            Before launch we had the full LightKPR codebase, database schema and deployment configuration reviewed. The reviewer read every
            line, applied the schema to a live PostgreSQL instance and exercised the authorization rules and release logic as a real attacker
            would. This page summarizes the outcome; the full report is available as a PDF.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={AUDIT_PDF}
              className="inline-flex items-center px-5 py-3 border border-transparent text-base font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700"
            >
              Download the report (PDF)
            </a>
            <Link
              to="/how-it-works"
              className="inline-flex items-center px-5 py-3 border border-gray-300 dark:border-gray-600 text-base font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              How LightKPR works
            </Link>
          </div>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Review date: {AUDIT_DATE}. Performed by Claude Fable 5.1 (Anthropic), a large language model acting as an autonomous application-security reviewer, against commit range 1edfa6a..master. The report states its methodology and limits; a machine-readable manifest in the repository lets any future reviewer re-run every check.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {(['Critical', 'High', 'Medium', 'Low'] as Severity[]).map((severity) => (
            <div key={severity} className="rounded-lg bg-white dark:bg-gray-800 shadow p-4 text-center">
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{counts[severity]}</p>
              <p className={`mt-1 inline-block px-2 py-0.5 rounded text-xs font-semibold ${severityStyles[severity]}`}>{severity}</p>
            </div>
          ))}
          <div className="rounded-lg bg-white dark:bg-gray-800 shadow p-4 text-center col-span-2 sm:col-span-1">
            <p className="text-3xl font-bold text-green-700 dark:text-green-300">
              {fixed}/{findings.length}
            </p>
            <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">resolved before launch</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Severity</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Finding</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {findings.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500 dark:text-gray-400">{f.id}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${severityStyles[f.severity]}`}>{f.severity}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">{f.title}</td>
                  <td className={`px-4 py-3 text-sm font-medium ${statusStyles[f.status]}`}>{f.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">What the server can and cannot see</h2>
            <ul className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300 list-disc pl-5">
              <li>Beacon text and attached files are encrypted in your browser with AES-256-GCM before upload.</li>
              <li>The server stores a SHA-256 digest of the beacon key, never the key.</li>
              <li>Shares you assign to contacts are stored so they can be emailed automatically. By default LightKPR refuses to hold enough shares to restore a beacon.</li>
              <li>Descriptions, schedules and contact details are stored unencrypted so that reminders and alerts can be sent.</li>
            </ul>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Report a vulnerability</h2>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              We welcome responsible disclosure. Email <a href="mailto:security@lightkpr.com" className="text-navy-600 dark:text-navy-400 underline">security@lightkpr.com</a> with
              steps to reproduce. We respond within five business days and credit reporters in the report changelog unless they prefer to stay anonymous.
            </p>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              The full source code is public on{' '}
              <a href="https://github.com/EdgarBarrantes/lightkpr" className="text-navy-600 dark:text-navy-400 underline" rel="noreferrer">
                GitHub
              </a>
              , including the database migrations and the automated checks that reproduce each finding.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
