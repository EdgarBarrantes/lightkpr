import type { VercelRequest, VercelResponse } from '@vercel/node';

/** Origins allowed to call the API from a browser. */
function allowedOrigins(): string[] {
  const origins = new Set<string>();
  const add = (value?: string) => {
    if (!value) return;
    try {
      origins.add(new URL(value.startsWith('http') ? value : `https://${value}`).origin);
    } catch {
      /* ignore malformed values */
    }
  };
  add(process.env.SITE_URL);
  add(process.env.VITE_SITE_URL);
  add(process.env.VERCEL_URL);
  add(process.env.VERCEL_BRANCH_URL);
  add(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (process.env.VERCEL_ENV !== 'production') {
    origins.add('http://localhost:5173');
    origins.add('http://localhost:4173');
  }
  return [...origins];
}

/**
 * Applies CORS headers for allow-listed origins and answers preflight requests.
 * Returns true when the request has been fully handled (OPTIONS) or rejected.
 */
export function applyCors(req: VercelRequest, res: VercelResponse, methods = 'POST, OPTIONS'): boolean {
  const origin = req.headers.origin;
  if (origin) {
    if (!allowedOrigins().includes(origin)) {
      res.status(403).json({ error: 'Origin not allowed' });
      return true;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Returns the parsed JSON body or throws an HttpError. */
export function readJsonBody<T extends Record<string, unknown>>(req: VercelRequest): T {
  const body = req.body;
  if (body === undefined || body === null) {
    throw new HttpError(400, 'Missing JSON body');
  }
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as T;
    } catch {
      throw new HttpError(400, 'Invalid JSON body');
    }
  }
  if (typeof body !== 'object') {
    throw new HttpError(400, 'Invalid JSON body');
  }
  return body as T;
}

export function requireString(value: unknown, name: string, maxLength = 1024): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > maxLength) {
    throw new HttpError(400, `Invalid or missing field: ${name}`);
  }
  return value;
}

export function sendError(res: VercelResponse, error: unknown, fallback = 'Request failed'): void {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  console.error(fallback, error);
  res.status(500).json({ error: fallback });
}

/** Removes anything that is not safe in an object key. */
export function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '').slice(0, 150);
  return cleaned.length > 0 ? cleaned : 'file';
}
