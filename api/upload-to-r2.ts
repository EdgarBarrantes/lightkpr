import type { VercelRequest, VercelResponse } from '@vercel/node';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role key for server-side operations
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
);

/**
 * Initialize R2 client
 * Cloudflare R2 is S3-compatible, so we use the AWS SDK
 */
function getR2Client(): S3Client | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    console.warn('R2 credentials not configured');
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
 * Validate user's subscription plan and file size
 */
async function validateUser(authToken: string, fileSize: number): Promise<{
  isValid: boolean;
  error?: string;
  user?: any;
}> {
  try {
    // Verify JWT token and get user
    const { data: { user }, error: authError } = await supabase.auth.getUser(authToken);

    if (authError || !user) {
      return { isValid: false, error: 'Invalid authentication token' };
    }

    // R2 is available to all users (free tier included)
    // But enforce file size limits based on plan
    const plan = user.user_metadata?.plan || 'free';

    // File size limits
    let maxSize: number;
    switch (plan) {
      case 'lite':
        maxSize = 100 * 1024 * 1024; // 100MB for Lite
        break;
      case 'unlimited':
        maxSize = 5 * 1024 * 1024 * 1024; // 5GB for Unlimited
        break;
      default: // free
        maxSize = 25 * 1024 * 1024; // 25MB for Free
        break;
    }

    if (fileSize > maxSize) {
      const maxSizeMB = maxSize / (1024 * 1024);
      return {
        isValid: false,
        error: `File size exceeds ${maxSizeMB}MB limit for ${plan} plan`
      };
    }

    return { isValid: true, user };
  } catch (error) {
    console.error('User validation error:', error);
    return { isValid: false, error: 'Validation failed' };
  }
}

/**
 * Main handler for R2 file uploads
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Enable CORS for the frontend
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get auth token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const token = authHeader.replace('Bearer ', '');

    // Get request body
    const { fileData, fileName, fileType, metadata } = req.body;

    if (!fileData || !fileName) {
      return res.status(400).json({ error: 'Missing required fields: fileData, fileName' });
    }

    // Convert base64 to buffer
    const data = Buffer.from(fileData, 'base64');

    // Validate user and check permissions
    const validation = await validateUser(token, data.length);
    if (!validation.isValid) {
      return res.status(403).json({ error: validation.error });
    }

    // Get R2 client
    const r2Client = getR2Client();

    if (!r2Client) {
      return res.status(503).json({
        error: 'R2 storage not configured',
        message: 'Cloudflare R2 credentials are missing. Please contact support.'
      });
    }

    const bucketName = process.env.R2_BUCKET_NAME || 'lightkpr-files';

    // Generate unique file key: userId/timestamp-filename
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileKey = `${validation.user.id}/${timestamp}-${sanitizedFileName}`;

    console.log(`Uploading file to R2: ${fileKey} (${data.length} bytes)`);

    // Prepare metadata
    const r2Metadata: Record<string, string> = {
      'original-filename': fileName,
      'uploaded-by': validation.user.id,
      'upload-date': new Date().toISOString(),
      'app-name': 'LightKPR',
      'encrypted': 'true',
    };

    // Add custom metadata
    if (metadata && typeof metadata === 'object') {
      Object.entries(metadata).forEach(([key, value]) => {
        r2Metadata[key] = String(value);
      });
    }

    // Upload to R2
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      Body: data,
      ContentType: fileType || 'application/octet-stream',
      Metadata: r2Metadata,
    });

    await r2Client.send(command);

    console.log(`Successfully uploaded to R2: ${fileKey}`);

    // Generate URL (note: this is for reference, actual downloads should use signed URLs)
    const accountId = process.env.R2_ACCOUNT_ID;
    const publicUrl = `https://${bucketName}.${accountId}.r2.cloudflarestorage.com/${fileKey}`;

    // Return success response
    return res.status(200).json({
      success: true,
      key: fileKey,
      url: publicUrl,
      bucket: bucketName,
      size: data.length,
    });

  } catch (error) {
    console.error('R2 upload error:', error);

    return res.status(500).json({
      error: 'Upload failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
