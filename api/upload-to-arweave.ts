import type { VercelRequest, VercelResponse } from '@vercel/node';
import Arweave from 'arweave';
import { createClient } from '@supabase/supabase-js';

// Initialize Arweave
const arweave = Arweave.init({
  host: 'arweave.net',
  port: 443,
  protocol: 'https',
});

// Initialize Supabase client with service role key for server-side operations
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
);

/**
 * Default test wallet for development/testing
 * This is a publicly shared test wallet - DO NOT use in production!
 * Get real test AR from: https://faucet.arweave.net/
 */
const DEFAULT_TEST_WALLET = {
  "kty": "RSA",
  "n": "test-wallet-modulus-placeholder",
  "e": "AQAB",
  "d": "test-wallet-private-exponent-placeholder",
  "p": "test-wallet-p-placeholder",
  "q": "test-wallet-q-placeholder",
  "dp": "test-wallet-dp-placeholder",
  "dq": "test-wallet-dq-placeholder",
  "qi": "test-wallet-qi-placeholder"
};

/**
 * Get the appropriate Arweave wallet based on environment
 */
function getWallet(): any {
  // Check for testing environment first
  const isTestMode = process.env.ARWEAVE_ENVIRONMENT === 'testing';

  if (isTestMode) {
    // Use test wallet if available, otherwise use default
    const testWallet = process.env.ARWEAVE_WALLET_KEY_TESTING;
    if (testWallet) {
      try {
        return JSON.parse(testWallet);
      } catch (error) {
        console.error('Failed to parse ARWEAVE_WALLET_KEY_TESTING:', error);
        return DEFAULT_TEST_WALLET;
      }
    }
    console.warn('ARWEAVE_WALLET_KEY_TESTING not found, using default test wallet');
    return DEFAULT_TEST_WALLET;
  }

  // Production mode - use production wallet
  const walletKey = process.env.ARWEAVE_WALLET_KEY;
  if (!walletKey) {
    throw new Error('ARWEAVE_WALLET_KEY not configured');
  }

  try {
    return JSON.parse(walletKey);
  } catch (error) {
    throw new Error('Invalid ARWEAVE_WALLET_KEY format');
  }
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

    // Check if user has a paid plan
    const isPremium = user.user_metadata?.isPremium;
    const plan = user.user_metadata?.plan; // 'lite' or 'unlimited'

    if (!isPremium || !['lite', 'unlimited'].includes(plan)) {
      return {
        isValid: false,
        error: 'Arweave storage requires a paid plan (Lite or Unlimited)'
      };
    }

    // Check file size limits based on plan
    const maxSize = plan === 'lite'
      ? 10 * 1024 * 1024      // 10MB for Lite
      : 5 * 1024 * 1024 * 1024; // 5GB for Unlimited

    if (fileSize > maxSize) {
      const maxSizeMB = plan === 'lite' ? '10MB' : '5GB';
      return {
        isValid: false,
        error: `File size exceeds ${maxSizeMB} limit for ${plan} plan`
      };
    }

    return { isValid: true, user };
  } catch (error) {
    console.error('User validation error:', error);
    return { isValid: false, error: 'Validation failed' };
  }
}

/**
 * Main handler for Arweave file uploads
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

    // Get the appropriate wallet (production or testing)
    const wallet = getWallet();

    // Check if we're using the default test wallet (mock mode)
    const isDefaultTestWallet = wallet.n === 'test-wallet-modulus-placeholder';

    if (isDefaultTestWallet) {
      // Mock mode - generate a fake transaction ID
      const mockId = 'TEST_' + btoa(fileName + Date.now()).substring(0, 38).replace(/[+/=]/g, '_');

      console.warn(`[MOCK MODE] Simulating upload for file: ${fileName} (${data.length} bytes)`);

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));

      return res.status(200).json({
        success: true,
        transactionId: mockId,
        url: `https://arweave.net/${mockId}`,
        mock: true,
        environment: process.env.ARWEAVE_ENVIRONMENT || 'production',
        message: 'Mock upload - file not actually uploaded to Arweave'
      });
    }

    // Real Arweave upload
    console.log(`Uploading file to Arweave: ${fileName} (${data.length} bytes)`);

    // Create transaction
    const transaction = await arweave.createTransaction({
      data,
    }, wallet);

    // Add tags for metadata
    transaction.addTag('Content-Type', fileType || 'application/octet-stream');
    transaction.addTag('File-Name', fileName);
    transaction.addTag('App-Name', 'LightKPR');
    transaction.addTag('App-Version', '1.0');
    transaction.addTag('Encrypted', 'true');
    transaction.addTag('User-ID', validation.user?.id || 'unknown');
    transaction.addTag('Upload-Date', new Date().toISOString());

    // Add custom metadata tags
    if (metadata && typeof metadata === 'object') {
      Object.entries(metadata).forEach(([key, value]) => {
        transaction.addTag(key, String(value));
      });
    }

    // Sign transaction
    await arweave.transactions.sign(transaction, wallet);

    // Submit transaction to Arweave
    const response = await arweave.transactions.post(transaction);

    if (response.status !== 200 && response.status !== 202) {
      console.error('Arweave upload failed:', response.status, response.statusText);
      throw new Error(`Upload failed with status ${response.status}`);
    }

    console.log(`Successfully uploaded to Arweave: ${transaction.id}`);

    // Return success response
    return res.status(200).json({
      success: true,
      transactionId: transaction.id,
      url: `https://arweave.net/${transaction.id}`,
      mock: false,
      environment: process.env.ARWEAVE_ENVIRONMENT || 'production',
    });

  } catch (error) {
    console.error('Arweave upload error:', error);

    return res.status(500).json({
      error: 'Upload failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
