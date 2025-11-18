import type { VercelRequest, VercelResponse } from '@vercel/node';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
);

/**
 * Initialize R2 client
 */
function getR2Client(): S3Client | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

/**
 * Verify user owns the file
 */
async function verifyFileOwnership(userId: string, fileKey: string): Promise<boolean> {
  // Check if the file key starts with the user's ID
  // Format: userId/timestamp-filename
  return fileKey.startsWith(`${userId}/`);
}

/**
 * Main handler for generating R2 signed URLs
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get auth token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const token = authHeader.replace('Bearer ', '');

    // Verify user
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    // Get request body
    const { fileKey, expiresIn = 3600 } = req.body;

    if (!fileKey) {
      return res.status(400).json({ error: 'Missing required field: fileKey' });
    }

    // Verify file ownership
    const hasAccess = await verifyFileOwnership(user.id, fileKey);

    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied to this file' });
    }

    // Get R2 client
    const r2Client = getR2Client();

    if (!r2Client) {
      return res.status(503).json({ error: 'R2 storage not configured' });
    }

    const bucketName = process.env.R2_BUCKET_NAME || 'lightkpr-files';

    // Create GetObject command
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
    });

    // Generate signed URL
    const signedUrl = await getSignedUrl(r2Client, command, {
      expiresIn: Math.min(expiresIn, 7 * 24 * 60 * 60), // Max 7 days
    });

    console.log(`Generated signed URL for: ${fileKey} (expires in ${expiresIn}s)`);

    return res.status(200).json({
      success: true,
      signedUrl,
      expiresIn,
    });

  } catch (error) {
    console.error('R2 signed URL error:', error);

    return res.status(500).json({
      error: 'Failed to generate signed URL',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
