import type { VercelRequest, VercelResponse } from '@vercel/node';
import Arweave from 'arweave';
import type { JWKInterface } from 'arweave/node/lib/wallet';
import { applyCors, HttpError, readJsonBody, requireString, sanitizeFileName, sendError } from '../server/lib/http';
import { authenticateRequest, getPlanForUser, PLAN_LIMITS, SERVERLESS_BODY_LIMIT_BYTES } from '../server/lib/auth';

const arweave = Arweave.init({ host: 'arweave.net', port: 443, protocol: 'https' });

interface UploadBody extends Record<string, unknown> {
  fileData: string;
  fileName: string;
  fileType?: string;
  metadata?: Record<string, unknown>;
}

type Wallet = JWKInterface;

/**
 * Returns the wallet to sign with, or null when running in mock mode (no wallet
 * configured outside production).
 */
function getWallet(): Wallet | null {
  const isTestMode = process.env.ARWEAVE_ENVIRONMENT === 'testing';
  const raw = isTestMode ? process.env.ARWEAVE_WALLET_KEY_TESTING : process.env.ARWEAVE_WALLET_KEY;
  if (!raw) {
    if (process.env.VERCEL_ENV === 'production' && !isTestMode) {
      throw new HttpError(503, 'Arweave uploads are not configured');
    }
    return null;
  }
  try {
    return JSON.parse(raw) as Wallet;
  } catch {
    throw new HttpError(503, 'Invalid Arweave wallet configuration');
  }
}

/** Only a small, fixed set of tags may be supplied by the client. */
const ALLOWED_TAGS = new Set(['Beacon-Id', 'Encrypted', 'Upload-Date']);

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
    const fileData = requireString(body.fileData, 'fileData', SERVERLESS_BODY_LIMIT_BYTES * 2);
    const data = Buffer.from(fileData, 'base64');
    if (data.length === 0) {
      throw new HttpError(400, 'Empty file');
    }
    if (data.length > SERVERLESS_BODY_LIMIT_BYTES) {
      throw new HttpError(413, 'File too large for Arweave upload (max 3 MB)');
    }

    const plan = await getPlanForUser(user.id);
    const limits = PLAN_LIMITS[plan];
    if (!limits.arweave) {
      throw new HttpError(403, 'Arweave storage requires a paid plan (Lite or Unlimited)');
    }
    if (data.length > limits.maxFileBytes) {
      throw new HttpError(413, `File exceeds the ${plan} plan limit`);
    }

    const wallet = getWallet();
    if (!wallet) {
      const mockId = 'TEST_' + Buffer.from(`${fileName}${Date.now()}`).toString('base64url').slice(0, 38).padEnd(38, '_');
      console.warn(`[MOCK MODE] Simulating Arweave upload for ${fileName} (${data.length} bytes)`);
      return res.status(200).json({
        success: true,
        transactionId: mockId,
        url: `https://arweave.net/${mockId}`,
        mock: true,
        message: 'Mock upload - file not actually uploaded to Arweave',
      });
    }

    const transaction = await arweave.createTransaction({ data }, wallet);
    transaction.addTag('Content-Type', fileType);
    transaction.addTag('App-Name', 'LightKPR');
    transaction.addTag('App-Version', '2.0');
    transaction.addTag('Encrypted', 'true');
    if (body.metadata && typeof body.metadata === 'object') {
      for (const [key, value] of Object.entries(body.metadata)) {
        if (ALLOWED_TAGS.has(key) && typeof value === 'string' && value.length <= 128) {
          transaction.addTag(key, value);
        }
      }
    }

    await arweave.transactions.sign(transaction, wallet);
    const response = await arweave.transactions.post(transaction);
    if (response.status !== 200 && response.status !== 202) {
      console.error('Arweave upload failed:', response.status, response.statusText);
      throw new HttpError(502, `Arweave upload failed with status ${response.status}`);
    }

    return res.status(200).json({
      success: true,
      transactionId: transaction.id,
      url: `https://arweave.net/${transaction.id}`,
      mock: false,
    });
  } catch (error) {
    sendError(res, error, 'Arweave upload failed');
  }
}
