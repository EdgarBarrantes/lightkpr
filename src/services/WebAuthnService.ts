/**
 * WebAuthn Service for Hardware Key Authentication
 * Implements FIDO2/WebAuthn for security keys like YubiKey
 */

export interface WebAuthnCredential {
  id: string;
  credentialId: string;
  publicKey: string;
  counter: number;
  name?: string;
}

export interface RegistrationOptions {
  challenge: string;
  rp: {
    name: string;
    id: string;
  };
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  pubKeyCredParams: Array<{
    type: 'public-key';
    alg: number;
  }>;
  timeout?: number;
  attestation?: AttestationConveyancePreference;
  authenticatorSelection?: AuthenticatorSelectionCriteria;
}

export interface AuthenticationOptions {
  challenge: string;
  rpId: string;
  allowCredentials: Array<{
    type: 'public-key';
    id: BufferSource;
  }>;
  timeout?: number;
  userVerification?: UserVerificationRequirement;
}

export class WebAuthnService {
  private static readonly RP_NAME = 'LightKPR';
  private static readonly TIMEOUT = 60000; // 60 seconds

  /**
   * Check if WebAuthn is supported in the current browser
   */
  static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      window.PublicKeyCredential !== undefined &&
      typeof window.PublicKeyCredential === 'function'
    );
  }

  /**
   * Get the Relying Party ID (domain without port)
   */
  private static getRPId(): string {
    if (typeof window === 'undefined') return 'localhost';
    return window.location.hostname;
  }

  /**
   * Generate a random challenge for WebAuthn operations
   */
  static generateChallenge(): Uint8Array {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    return challenge;
  }

  /**
   * Create registration options for a new security key
   */
  static createRegistrationOptions(
    userId: string,
    userName: string,
    userDisplayName: string,
    _existingCredentials: string[] = []
  ): RegistrationOptions {
    const challenge = this.bufferToBase64(this.generateChallenge());

    return {
      challenge,
      rp: {
        name: this.RP_NAME,
        id: this.getRPId(),
      },
      user: {
        id: userId,
        name: userName,
        displayName: userDisplayName,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },  // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      timeout: this.TIMEOUT,
      attestation: 'none',
      authenticatorSelection: {
        authenticatorAttachment: 'cross-platform', // Prefer security keys
        requireResidentKey: false,
        userVerification: 'preferred',
      },
    };
  }

  /**
   * Register a new security key
   */
  static async registerCredential(
    options: RegistrationOptions
  ): Promise<{
    credentialId: string;
    publicKey: string;
    counter: number;
  }> {
    if (!this.isSupported()) {
      throw new Error('WebAuthn is not supported in this browser');
    }

    const publicKeyOptions: PublicKeyCredentialCreationOptions = {
      challenge: this.base64ToBuffer(options.challenge),
      rp: options.rp,
      user: {
        id: this.stringToBuffer(options.user.id),
        name: options.user.name,
        displayName: options.user.displayName,
      },
      pubKeyCredParams: options.pubKeyCredParams,
      timeout: options.timeout,
      attestation: options.attestation,
      authenticatorSelection: options.authenticatorSelection,
    };

    const credential = await navigator.credentials.create({
      publicKey: publicKeyOptions,
    }) as PublicKeyCredential;

    if (!credential) {
      throw new Error('Failed to create credential');
    }

    const response = credential.response as AuthenticatorAttestationResponse;
    const publicKey = this.bufferToBase64(new Uint8Array(response.getPublicKey()!));
    const credentialId = this.bufferToBase64(new Uint8Array(credential.rawId));

    // Extract counter from authenticator data
    const authData = new Uint8Array(response.getAuthenticatorData());
    const counter = this.readCounter(authData);

    return {
      credentialId,
      publicKey,
      counter,
    };
  }

  /**
   * Create authentication options for existing security keys
   */
  static createAuthenticationOptions(
    credentials: WebAuthnCredential[]
  ): AuthenticationOptions {
    const challenge = this.bufferToBase64(this.generateChallenge());

    return {
      challenge,
      rpId: this.getRPId(),
      allowCredentials: credentials.map(cred => ({
        type: 'public-key' as const,
        id: this.base64ToBuffer(cred.credentialId),
      })),
      timeout: this.TIMEOUT,
      userVerification: 'preferred',
    };
  }

  /**
   * Authenticate with an existing security key
   */
  static async authenticate(
    options: AuthenticationOptions
  ): Promise<{
    credentialId: string;
    signature: string;
    authenticatorData: string;
    clientDataJSON: string;
    counter: number;
  }> {
    if (!this.isSupported()) {
      throw new Error('WebAuthn is not supported in this browser');
    }

    const publicKeyOptions: PublicKeyCredentialRequestOptions = {
      challenge: this.base64ToBuffer(options.challenge),
      rpId: options.rpId,
      allowCredentials: options.allowCredentials,
      timeout: options.timeout,
      userVerification: options.userVerification,
    };

    const assertion = await navigator.credentials.get({
      publicKey: publicKeyOptions,
    }) as PublicKeyCredential;

    if (!assertion) {
      throw new Error('Failed to get assertion');
    }

    const response = assertion.response as AuthenticatorAssertionResponse;
    const credentialId = this.bufferToBase64(new Uint8Array(assertion.rawId));
    const signature = this.bufferToBase64(new Uint8Array(response.signature));
    const authenticatorData = this.bufferToBase64(new Uint8Array(response.authenticatorData));
    const clientDataJSON = this.bufferToBase64(new Uint8Array(response.clientDataJSON));

    // Extract counter
    const authData = new Uint8Array(response.authenticatorData);
    const counter = this.readCounter(authData);

    return {
      credentialId,
      signature,
      authenticatorData,
      clientDataJSON,
      counter,
    };
  }

  /**
   * Read counter from authenticator data
   */
  private static readCounter(authData: Uint8Array): number {
    // Counter is at bytes 33-36 (big-endian uint32)
    const view = new DataView(authData.buffer, authData.byteOffset);
    return view.getUint32(33, false);
  }

  /**
   * Convert ArrayBuffer to Base64
   */
  private static bufferToBase64(buffer: Uint8Array | ArrayBuffer): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Convert Base64 to ArrayBuffer
   */
  private static base64ToBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  /**
   * Convert string to ArrayBuffer
   */
  private static stringToBuffer(str: string): ArrayBuffer {
    const encoder = new TextEncoder();
    return encoder.encode(str).buffer;
  }
}
