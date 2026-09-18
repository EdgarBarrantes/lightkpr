import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { applyCors, HttpError, readJsonBody, requireString, sanitizeFileName, sendError } from '../server/lib/http';
import { authenticateRequest, getPlanForUser, PLAN_LIMITS, SERVERLESS_BODY_LIMIT_BYTES } from '../server/lib/auth';
import { getR2Bucket, getR2Client } from '../server/lib/r2';

interface UploadBody extends Record<string, unknown> {
  fileData: string;
  fileName: string;
  fileType?: string;
}

/**
 * Server-side R2 upload (base64 body). Limited by the serverless body size; larger
 * files should use presigned uploads.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const user = await authenticateRequest(req);
    const body = readJsonBody<UploadBody>(req);
    const fileName = sanitizeFileName(requireString(body.fileName, 'fileName', 255));
    const fileType = typeof body.fileType === 'string' && body.fileType.length < 128 ? body.fileType : 'application/octet-stream';
    const data = Buffer.from(requireString(body.fileData, 'fileData', SERVERLESS_BODY_LIMIT_BYTES * 2), 'base64');
    if (data.length === 0) throw new HttpError(400, 'Empty file');
    if (data.length > SERVERLESS_BODY_LIMIT_BYTES) throw new HttpError(413, 'File too large (max 3 MB through this endpoint)');

    const plan = await getPlanForUser(user.id);
    if (data.length > PLAN_LIMITS[plan].maxFileBytes) throw new HttpError(413, `File exceeds the ${plan} plan limit`);

    const key = `${user.id}/${randomUUID()}/${fileName}`;
    await getR2Client().send(new PutObjectCommand({
      Bucket: getR2Bucket(),
      Key: key,
      Body: data,
      ContentType: fileType,
      Metadata: { 'uploaded-by': user.id, encrypted: 'true' },
    }));
    return res.status(200).json({ success: true, key, size: data.length });
  } catch (error) {
    sendError(res, error, 'Upload failed');
  }
}
