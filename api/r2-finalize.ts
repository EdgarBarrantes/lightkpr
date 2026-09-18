import type { VercelRequest, VercelResponse } from '@vercel/node';
import { DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { applyCors, HttpError, readJsonBody, sendError } from '../server/lib/http';
import { authenticateRequest, getPlanForUser, PLAN_LIMITS } from '../server/lib/auth';
import { getR2Bucket, getR2Client, isValidObjectKey, keyBelongsTo } from '../server/lib/r2';

interface Body extends Record<string, unknown> {
  key: string;
}

/**
 * Called after a presigned upload. A presigned PUT cannot enforce the object size, so
 * the server inspects the stored object and deletes it if it exceeds the owner's plan
 * limit. The client only records the attachment once this returns success.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const user = await authenticateRequest(req);
    const body = readJsonBody<Body>(req);
    if (!isValidObjectKey(body.key)) {
      throw new HttpError(400, 'Invalid file reference');
    }
    if (!keyBelongsTo(body.key, user.id)) {
      throw new HttpError(403, 'Access denied to this file');
    }

    const client = getR2Client();
    const bucket = getR2Bucket();
    let size = 0;
    try {
      const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: body.key }));
      size = head.ContentLength ?? 0;
    } catch {
      throw new HttpError(404, 'Uploaded file not found');
    }

    const plan = await getPlanForUser(user.id);
    const limit = PLAN_LIMITS[plan].maxFileBytes;
    if (size === 0 || size > limit) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: body.key }));
      throw new HttpError(413, size === 0 ? 'Empty upload was discarded' : `File exceeds the ${Math.round(limit / (1024 * 1024))} MB limit for the ${plan} plan and was discarded`);
    }

    return res.status(200).json({ success: true, key: body.key, size, downloadUrl: `/api/r2-download?key=${encodeURIComponent(body.key)}` });
  } catch (error) {
    sendError(res, error, 'Failed to finalize upload');
  }
}
