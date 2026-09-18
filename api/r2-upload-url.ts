import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { applyCors, HttpError, readJsonBody, requireString, sanitizeFileName, sendError } from '../server/lib/http';
import { authenticateRequest, getPlanForUser, PLAN_LIMITS } from '../server/lib/auth';
import { getR2Bucket, getR2Client } from '../server/lib/r2';

interface Body extends Record<string, unknown> {
  fileName: string;
  fileType?: string;
  size: number;
}

/**
 * Issues a short-lived presigned PUT URL so the browser uploads the (already encrypted)
 * file straight to R2. This avoids the serverless body limit and keeps R2 credentials on
 * the server. The bucket must allow CORS PUT from the site origin. The declared size is
 * checked against the plan here and the real size again in r2-finalize.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateRequest(req);
    const body = readJsonBody<Body>(req);
    const fileName = sanitizeFileName(requireString(body.fileName, 'fileName', 255));
    const fileType = typeof body.fileType === 'string' && body.fileType.length < 128 ? body.fileType : 'application/octet-stream';
    const size = Number(body.size);
    if (!Number.isFinite(size) || size <= 0) {
      throw new HttpError(400, 'Invalid file size');
    }

    const plan = await getPlanForUser(user.id);
    const limit = PLAN_LIMITS[plan].maxFileBytes;
    if (size > limit) {
      throw new HttpError(413, `File exceeds the ${Math.round(limit / (1024 * 1024))} MB limit for the ${plan} plan`);
    }

    const key = `${user.id}/${randomUUID()}/${fileName}`;
    // Only the key and content type are signed. Extra signed headers (metadata, length)
    // would have to be echoed exactly by the browser; the size is verified by r2-finalize.
    const command = new PutObjectCommand({ Bucket: getR2Bucket(), Key: key, ContentType: fileType });
    const uploadUrl = await getSignedUrl(getR2Client(), command, { expiresIn: 15 * 60 });

    return res.status(200).json({
      success: true,
      key,
      uploadUrl,
      downloadUrl: `/api/r2-download?key=${encodeURIComponent(key)}`,
      expiresIn: 15 * 60,
    });
  } catch (error) {
    sendError(res, error, 'Failed to create upload URL');
  }
}
