import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { sendError, HttpError } from '../server/lib/http';
import { getR2Bucket, getR2Client, isValidObjectKey } from '../server/lib/r2';

/**
 * Capability-URL download for beneficiaries.
 *
 * Files in R2 are encrypted in the browser before upload and their object key contains a
 * random UUID segment, so the key itself acts as an unguessable capability. Knowing the key
 * only yields ciphertext; the file key lives inside the encrypted beacon payload that
 * requires a threshold of shares to open. This endpoint therefore requires no login, which
 * is what allows a beneficiary to retrieve files after a release.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const key = Array.isArray(req.query.key) ? req.query.key[0] : req.query.key;
    if (!isValidObjectKey(key)) {
      throw new HttpError(400, 'Invalid file reference');
    }
    const command = new GetObjectCommand({ Bucket: getR2Bucket(), Key: key });
    const signedUrl = await getSignedUrl(getR2Client(), command, { expiresIn: 10 * 60 });
    res.setHeader('Location', signedUrl);
    return res.status(302).end();
  } catch (error) {
    sendError(res, error, 'Failed to fetch file');
  }
}
