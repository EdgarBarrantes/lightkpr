import { S3Client } from '@aws-sdk/client-s3';
import { HttpError } from './http';

let client: S3Client | null = null;

export function getR2Client(): S3Client {
  if (client) return client;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new HttpError(503, 'R2 storage is not configured');
  }
  client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  return client;
}

export function getR2Bucket(): string {
  return process.env.R2_BUCKET_NAME || 'lightkpr-files';
}

/**
 * Object keys are `<userId>/<random uuid>/<file name>`. The random segment makes the key
 * unguessable, which is what lets beneficiaries download an (encrypted) file with nothing
 * but the reference stored inside the beacon.
 */
const KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9._-]{1,150}$/;

export function isValidObjectKey(key: unknown): key is string {
  return typeof key === 'string' && KEY_PATTERN.test(key);
}

export function keyBelongsTo(key: string, userId: string): boolean {
  return key.startsWith(`${userId}/`);
}
