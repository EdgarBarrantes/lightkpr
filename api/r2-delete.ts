import type { VercelRequest, VercelResponse } from '@vercel/node';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { applyCors, HttpError, readJsonBody, sendError } from '../server/lib/http';
import { authenticateRequest } from '../server/lib/auth';
import { getR2Bucket, getR2Client, isValidObjectKey, keyBelongsTo } from '../server/lib/r2';

interface Body extends Record<string, unknown> {
  fileKey: string;
}

/** Owner-only deletion of an uploaded file. */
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
    await getR2Client().send(new DeleteObjectCommand({ Bucket: getR2Bucket(), Key: body.fileKey }));
    return res.status(200).json({ success: true });
  } catch (error) {
    sendError(res, error, 'Failed to delete file');
  }
}
