/**
 * TOTP (Time-based One-Time Password) Service
 * Implements RFC 6238 for authenticator app integration
 */

export class TOTPService {
  private static readonly ALGORITHM = 'SHA1';
  private static readonly DIGITS = 6;
  private static readonly PERIOD = 30; // seconds
  private static readonly WINDOW = 1; // Allow 1 period before/after for clock skew

  /**
   * Generate a random base32 secret for TOTP
   */
  static generateSecret(): string {
    const buffer = new Uint8Array(20);
    crypto.getRandomValues(buffer);
    return this.base32Encode(buffer);
  }

  /**
   * Generate a TOTP provisioning URI for QR code
   */
  static generateProvisioningUri(secret: string, accountName: string, issuer: string = 'LightKPR'): string {
    const params = new URLSearchParams({
      secret,
      issuer,
      algorithm: this.ALGORITHM,
      digits: this.DIGITS.toString(),
      period: this.PERIOD.toString(),
    });

    return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}?${params}`;
  }

  /**
   * Verify a TOTP token against a secret
   */
  static async verifyToken(token: string, secret: string): Promise<boolean> {
    const now = Math.floor(Date.now() / 1000);
    const currentCounter = Math.floor(now / this.PERIOD);

    // Check current time and windows before/after for clock skew
    for (let i = -this.WINDOW; i <= this.WINDOW; i++) {
      const counter = currentCounter + i;
      const expectedToken = await this.generateTOTP(secret, counter);

      if (this.constantTimeCompare(token, expectedToken)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Generate TOTP for a specific counter (time step)
   */
  private static async generateTOTP(secret: string, counter: number): Promise<string> {
    const key = this.base32Decode(secret);
    const counterBuffer = new ArrayBuffer(8);
    const counterView = new DataView(counterBuffer);
    counterView.setUint32(4, counter, false); // Big-endian

    const keyBuffer = await crypto.subtle.importKey(
      'raw',
      key,
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    const signature = await crypto.subtle.sign('HMAC', keyBuffer, counterBuffer);
    const signatureArray = new Uint8Array(signature);

    // Dynamic truncation
    const offset = signatureArray[signatureArray.length - 1] & 0x0f;
    const binary =
      ((signatureArray[offset] & 0x7f) << 24) |
      ((signatureArray[offset + 1] & 0xff) << 16) |
      ((signatureArray[offset + 2] & 0xff) << 8) |
      (signatureArray[offset + 3] & 0xff);

    const otp = binary % Math.pow(10, this.DIGITS);
    return otp.toString().padStart(this.DIGITS, '0');
  }

  /**
   * Base32 encoding (RFC 4648)
   */
  private static base32Encode(buffer: Uint8Array): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = 0;
    let value = 0;
    let output = '';

    for (let i = 0; i < buffer.length; i++) {
      value = (value << 8) | buffer[i];
      bits += 8;

      while (bits >= 5) {
        output += alphabet[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }

    if (bits > 0) {
      output += alphabet[(value << (5 - bits)) & 31];
    }

    return output;
  }

  /**
   * Base32 decoding (RFC 4648)
   */
  private static base32Decode(encoded: string): Uint8Array {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    encoded = encoded.toUpperCase().replace(/=+$/, '');

    let bits = 0;
    let value = 0;
    let index = 0;
    const output = new Uint8Array(Math.floor((encoded.length * 5) / 8));

    for (let i = 0; i < encoded.length; i++) {
      const char = encoded[i];
      const charIndex = alphabet.indexOf(char);

      if (charIndex === -1) {
        throw new Error('Invalid base32 character');
      }

      value = (value << 5) | charIndex;
      bits += 5;

      if (bits >= 8) {
        output[index++] = (value >>> (bits - 8)) & 255;
        bits -= 8;
      }
    }

    return output;
  }

  /**
   * Constant-time string comparison to prevent timing attacks
   */
  private static constantTimeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return result === 0;
  }

  /**
   * Generate backup codes for account recovery
   */
  static generateBackupCodes(count: number = 10): string[] {
    const codes: string[] = [];
    const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed ambiguous characters

    for (let i = 0; i < count; i++) {
      let code = '';
      const buffer = new Uint8Array(8);
      crypto.getRandomValues(buffer);

      for (let j = 0; j < 8; j++) {
        code += charset[buffer[j] % charset.length];
      }

      // Format as XXXX-XXXX for readability
      codes.push(`${code.substring(0, 4)}-${code.substring(4, 8)}`);
    }

    return codes;
  }

  /**
   * Hash a backup code for secure storage
   */
  static async hashBackupCode(code: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(code.replace('-', '').toUpperCase());
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
}
