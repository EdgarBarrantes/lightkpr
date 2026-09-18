import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { applyCors, HttpError, readJsonBody, sendError } from '../server/lib/http';
import { authenticateRequest } from '../server/lib/auth';
import { getR2Bucket, getR2Client, isValidObjectKey, keyBelongsTo } from '../server/lib/r2';

interface Body extends Record<string, unknown> {
  fileKey: string;
  expiresIn?: number;
}

const MAX_EXPIRY_SECONDS = 24 * 60 * 60;

/** Owner-only signed download URL for a file the caller uploaded. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateRequest(req);
    const body = readJsonBody<Body>(req);
    if (!isValidObjectKey(body.fileKey)) {
      throw new HttpError(400, 'Invalid file reference');
    }
    if (!keyBelongsTo(body.fileKey, user.id)) {
      throw new HttpError(403, 'Access denied to this file');
    }
    const requested = Number(body.expiresIn);
    const expiresIn = Number.isFinite(requested) && requested > 0 ? Math.min(Math.floor(requested), MAX_EXPIRY_SECONDS) : 3600;

    const command = new GetObjectCommand({ Bucket: getR2Bucket(), Key: body.fileKey });
    const signedUrl = await getSignedUrl(getR2Client(), command, { expiresIn });
    return res.status(200).json({ success: true, signedUrl, expiresIn });
  } catch (error) {
    sendError(res, error, 'Failed to generate signed URL');
  }
}
