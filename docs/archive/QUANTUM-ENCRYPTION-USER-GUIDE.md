# Quantum-Resistant Encryption User Guide

## Table of Contents
1. [What is Quantum-Resistant Encryption?](#what-is-quantum-resistant-encryption)
2. [Why Should I Use It?](#why-should-i-use-it)
3. [How to Enable Quantum-Resistant Encryption](#how-to-enable-quantum-resistant-encryption)
4. [Creating a Quantum-Resistant Secret](#creating-a-quantum-resistant-secret)
5. [Recovering a Quantum-Resistant Secret](#recovering-a-quantum-resistant-secret)
6. [Understanding the Differences](#understanding-the-differences)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)
9. [FAQs](#faqs)

---

## What is Quantum-Resistant Encryption?

Quantum-resistant encryption (also called **post-quantum cryptography**) is designed to protect your secrets against attacks from future quantum computers. LightKPR uses **ML-KEM (Module-Lattice-Based Key Encapsulation Mechanism)**, which is standardized by NIST as **FIPS 203**.

### Traditional vs. Quantum-Resistant Encryption

| Feature | AES-256-GCM (Traditional) | ML-KEM (Quantum-Resistant) |
|---------|---------------------------|----------------------------|
| Security against classical computers | ✅ Excellent | ✅ Excellent |
| Security against quantum computers | ⚠️ Partial | ✅ Full Protection |
| Speed | ⚡ Very Fast | ⚡ Fast (2-3x slower) |
| Share Size | Small (~500 bytes) | Large (~5-10 KB) |
| QR Code Support | ✅ Yes | ❌ No (too large) |
| NIST Standardized | ✅ Yes (FIPS 197) | ✅ Yes (FIPS 203) |

---

## Why Should I Use It?

### Use Quantum-Resistant Encryption If:

- ✅ Your secrets need to remain confidential for **10+ years**
- ✅ You're protecting highly sensitive information (financial, medical, legal)
- ✅ You're concerned about **"harvest now, decrypt later"** attacks
- ✅ You want maximum future-proof security
- ✅ Your organization requires post-quantum cryptography compliance

### Stick with Traditional AES-GCM If:

- ✅ Your secrets are time-sensitive (expire within a few years)
- ✅ You need the smallest possible share sizes
- ✅ You want to use QR codes for share distribution
- ✅ You prioritize maximum speed

**Note**: Even if quantum computers never materialize as a threat, ML-KEM is still secure against classical attacks, so there's no downside to using it except slightly larger share sizes.

---

## How to Enable Quantum-Resistant Encryption

Quantum-resistant encryption is **built into LightKPR** and requires no special installation or configuration. Simply select it when creating a new secret.

### System Requirements

- **Browser**: Any modern browser (Chrome, Firefox, Safari, Edge)
- **JavaScript**: Must be enabled
- **Storage**: Additional ~5-10 KB per share for ML-KEM secrets

No additional plugins, extensions, or software required!

---

## Creating a Quantum-Resistant Secret

### Step-by-Step Guide

#### 1. Navigate to Create Secret Page

Log in to LightKPR and click **"Light a Beacon"** or **"Create Secret"** from the navigation menu.

#### 2. Enter Your Secret

```
┌─────────────────────────────────────────┐
│ Secret                                  │
│ ┌─────────────────────────────────────┐ │
│ │ My bank account password is XYZ123  │ │
│ │                                     │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

Enter the text you want to protect. You can also upload files if needed.

#### 3. Add a Description

```
┌─────────────────────────────────────────┐
│ Description (required)                  │
│ ┌─────────────────────────────────────┐ │
│ │ Bank account emergency access       │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

This helps you identify the secret later.

#### 4. **Select Encryption Algorithm** ⭐

This is the critical step! Choose your encryption type:

```
┌─────────────────────────────────────────────────────┐
│ Encryption Algorithm                                │
│ ┌─────────────────────────────────────────────────┐ │
│ │ [▼] ML-KEM-768 (Quantum-Resistant)              │ │
│ └─────────────────────────────────────────────────┘ │
│                                                     │
│ Post-quantum encryption using ML-KEM-768 (NIST    │
│ FIPS 203). Resistant to quantum computer attacks. │
│ Security level equivalent to AES-192.              │
└─────────────────────────────────────────────────────┘
```

**Options:**

1. **AES-256-GCM (Standard)**
   - ✅ Best for: General use, short-term secrets
   - ⚡ Fastest option
   - 📱 Supports QR codes
   - 🔒 Security: Excellent against classical computers

2. **ML-KEM-768 (Quantum-Resistant)** ⭐ Recommended
   - ✅ Best for: Long-term secrets, sensitive data
   - ⚡ Fast (2-3x slower than AES)
   - 📱 PDF/JSON export only (no QR codes)
   - 🔒 Security: Equivalent to AES-192, quantum-resistant

3. **ML-KEM-1024 (Quantum-Resistant - High Security)** 🛡️
   - ✅ Best for: Maximum security requirements
   - ⚡ Fast (3-5x slower than AES)
   - 📱 PDF/JSON export only (no QR codes)
   - 🔒 Security: Equivalent to AES-256, quantum-resistant

#### 5. Configure Shares

```
┌────────────┬────────────┬───────────────────┐
│ Total      │ Threshold  │ Check-in Interval │
│ Shares     │            │ (days)            │
│ ┌────────┐ │ ┌────────┐ │ ┌───────────────┐ │
│ │   5    │ │ │   3    │ │ │      30       │ │
│ └────────┘ │ └────────┘ │ └───────────────┘ │
└────────────┴────────────┴───────────────────┘
```

- **Total Shares**: How many pieces to split the secret into (2-10)
- **Threshold**: Minimum shares needed to recover (2 to total)
- **Check-in Interval**: How often you need to check in

#### 6. Create the Secret

Click **"Light a Beacon"** to create your quantum-resistant secret.

#### 7. Download Your Shares

After creation, you'll see your shares:

```
┌─────────────────────────────────────────────────┐
│ Share 1 of 5                                    │
│ ┌─────────────────────────────────────────────┐ │
│ │                                             │ │
│ │     🔒 QR Code Too Large                    │ │
│ │                                             │ │
│ │     Quantum-resistant shares are too        │ │
│ │     large for QR codes.                     │ │
│ │     Use PDF or JSON export instead.         │ │
│ │                                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ [Download PDF]                                  │
│                                                 │
│ Share JSON                            [Copy]    │
│ ┌─────────────────────────────────────────────┐ │
│ │ {                                           │ │
│ │   "secretShare": "xK9m...",                 │ │
│ │   "keyShare": "zP4n..."                     │ │
│ │ }                                           │ │
│ └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

**Important for ML-KEM secrets:**
- ❌ QR codes are **NOT available** (shares too large)
- ✅ Download shares as **PDF files**
- ✅ Or copy the **JSON text** manually

### Distribution Recommendations

For quantum-resistant secrets, distribute shares using:

1. **PDF Files** (Recommended)
   - Download each share as a PDF
   - Store in secure locations (safe deposit box, encrypted USB drives, etc.)
   - Give to trusted parties

2. **JSON Export**
   - Copy the JSON text
   - Save in encrypted files
   - Send via secure channels (encrypted email, Signal, etc.)

3. **Do NOT use:**
   - ❌ QR code scanners (not available for ML-KEM)
   - ❌ Unencrypted email
   - ❌ Public cloud storage without encryption

---

## Recovering a Quantum-Resistant Secret

Recovery is **exactly the same** as traditional secrets! The system automatically detects the encryption algorithm.

### Step-by-Step Recovery

#### 1. Navigate to Recover Secret Page

Click **"Recover Secret"** from the navigation menu.

#### 2. Add Shares

You have two options:

**Option A: Upload PDF/Scan QR Code** (for AES-GCM secrets)
```
┌─────────────────────────────────────────┐
│ [Scan QR Code] [Upload PDF]             │
└─────────────────────────────────────────┘
```

**Option B: Paste JSON** (for ML-KEM secrets)
```
┌─────────────────────────────────────────┐
│ Paste share JSON here:                  │
│ ┌─────────────────────────────────────┐ │
│ │ {                                   │ │
│ │   "secretShare": "...",             │ │
│ │   "keyShare": "..."                 │ │
│ │ }                                   │ │
│ └─────────────────────────────────────┘ │
│                           [Add Share]   │
└─────────────────────────────────────────┘
```

#### 3. Add Threshold Number of Shares

```
┌─────────────────────────────────────────┐
│ Shares Added: 3 / 3                     │
│ ✅ Share 1                              │
│ ✅ Share 2                              │
│ ✅ Share 3                              │
└─────────────────────────────────────────┘
```

#### 4. Recover Your Secret

Click **"Recover Secret"** and your original secret will be decrypted and displayed:

```
┌─────────────────────────────────────────┐
│ Recovered Secret                        │
│ ┌─────────────────────────────────────┐ │
│ │ My bank account password is XYZ123  │ │
│ │                                     │ │
│ │ Associated Files:                   │ │
│ │ - https://bank.com/document.pdf     │ │
│ └─────────────────────────────────────┘ │
│                           [Copy]        │
└─────────────────────────────────────────┘
```

**The system automatically:**
- ✅ Detects the encryption algorithm (AES-GCM, ML-KEM-768, or ML-KEM-1024)
- ✅ Combines the shares using Shamir's Secret Sharing
- ✅ Decrypts using the correct quantum-resistant method
- ✅ Displays your original secret

**You don't need to know which algorithm was used!**

---

## Understanding the Differences

### Share Size Comparison

| Algorithm | Encrypted Data | Encryption Key | Total Share Size | QR Code |
|-----------|----------------|----------------|------------------|---------|
| AES-GCM | ~500 bytes | 32 bytes | ~600 bytes | ✅ Yes |
| ML-KEM-768 | ~500 bytes | 2,400 bytes | ~4 KB | ❌ No |
| ML-KEM-1024 | ~500 bytes | 3,168 bytes | ~5 KB | ❌ No |

### Why Are ML-KEM Shares Larger?

ML-KEM uses **lattice-based cryptography**, which requires larger keys than traditional encryption:

- **AES-256**: 32-byte (256-bit) key
- **ML-KEM-768**: 2,400-byte key
- **ML-KEM-1024**: 3,168-byte key

These larger keys provide quantum resistance by making the mathematical problem harder to solve, even with quantum algorithms.

### How ML-KEM Works (Simplified)

```
┌──────────────────────────────────────────────────────┐
│ Your Secret: "My password is 12345"                  │
└─────────────────┬────────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────────────────┐
│ ML-KEM Encryption Process                            │
│                                                      │
│ 1. Generate ML-KEM keypair                          │
│    - Public Key (1,184 bytes for ML-KEM-768)        │
│    - Secret Key (2,400 bytes for ML-KEM-768)        │
│                                                      │
│ 2. Encapsulate                                      │
│    Public Key → Ciphertext + Shared Secret          │
│                                                      │
│ 3. Use Shared Secret as AES Key                     │
│    Shared Secret (32 bytes) → AES-256 Key           │
│                                                      │
│ 4. Encrypt Data with AES                            │
│    "My password is 12345" → Encrypted Data          │
└──────────────────┬───────────────────────────────────┘
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│ Shamir's Secret Sharing Splits:                      │
│ - Encrypted Data → 5 shares                          │
│ - ML-KEM Secret Key → 5 shares                       │
│                                                      │
│ Each share contains:                                 │
│ - Part of encrypted data (~500 bytes)                │
│ - Part of ML-KEM secret key (~2,400 bytes)           │
│ - Algorithm identifier                               │
│ - ML-KEM ciphertext                                  │
│                                                      │
│ Total: ~4-5 KB per share                            │
└──────────────────────────────────────────────────────┘
```

**To Recover:**
```
3+ shares → Combine → ML-KEM Secret Key + Encrypted Data
                 ↓
ML-KEM Secret Key + Ciphertext → Decapsulate → Shared Secret
                 ↓
Shared Secret (AES Key) + Encrypted Data → Decrypt → "My password is 12345"
```

---

## Best Practices

### Choosing the Right Algorithm

```
┌─────────────────────────────────────────────────────┐
│                 Decision Tree                       │
│                                                     │
│ How long must the secret remain secure?             │
│                                                     │
│  ├─ Less than 5 years                              │
│  │  └─► AES-256-GCM (Standard)                     │
│  │                                                  │
│  ├─ 5-15 years                                     │
│  │  └─► ML-KEM-768 (Quantum-Resistant)             │
│  │                                                  │
│  └─ 15+ years or maximum security                  │
│     └─► ML-KEM-1024 (High Security)                │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Share Distribution

**Do:**
- ✅ Store shares in different physical locations
- ✅ Use encrypted storage (password-protected PDFs, encrypted drives)
- ✅ Give shares to different trusted individuals
- ✅ Keep one share for yourself in a secure location
- ✅ Document where shares are stored (in a separate secure location)

**Don't:**
- ❌ Store all shares in one location
- ❌ Email shares unencrypted
- ❌ Store shares in public cloud without encryption
- ❌ Write shares on paper without secure storage
- ❌ Store shares on devices connected to the internet

### Security Recommendations

1. **For Financial Secrets** (bank accounts, crypto wallets)
   - Use: **ML-KEM-1024**
   - Shares: 5 total, 3 required
   - Distribution: Physical safe deposit boxes

2. **For Medical Records**
   - Use: **ML-KEM-768**
   - Shares: 3 total, 2 required
   - Distribution: Trusted family members + encrypted USB

3. **For Temporary Secrets** (project passwords, short-term keys)
   - Use: **AES-256-GCM**
   - Shares: 3 total, 2 required
   - Distribution: QR codes to team members

4. **For Government/Legal Documents**
   - Use: **ML-KEM-1024**
   - Shares: 7 total, 4 required
   - Distribution: Lawyers, family members, safe deposit boxes

---

## Troubleshooting

### Problem: "Share is too large for QR code"

**Cause**: ML-KEM shares are too large (4-10 KB) for QR code capacity (~2 KB).

**Solution**: This is expected! Use PDF download or JSON export instead.

```
✅ Correct Method for ML-KEM:
   1. Download each share as PDF
   2. Or copy the JSON text
   3. Store/distribute securely
```

### Problem: "Failed to combine shares"

**Possible Causes:**
1. Not enough shares (need threshold amount)
2. Corrupted share data
3. Mixing shares from different secrets

**Solution:**
```
1. Check: Do you have enough shares?
   - If threshold is 3, you need at least 3 shares

2. Verify: Are shares from the same secret?
   - All shares should have the same creation date

3. Check: Is JSON properly formatted?
   {
     "secretShare": "...",
     "keyShare": "..."
   }
```

### Problem: "Decryption failed"

**Possible Causes:**
1. Corrupted encryption key
2. Wrong shares combined
3. Data transmission error

**Solution:**
```
1. Try adding more shares (if available)
2. Re-copy the JSON carefully (no extra spaces/characters)
3. Download fresh PDFs if available
```

### Problem: Can't scan QR code

**Cause**: You're trying to scan a QR code for an ML-KEM secret.

**Solution**: ML-KEM secrets don't support QR codes. Use the JSON export:
```
1. Open the PDF
2. Find the "Share JSON" section
3. Copy the entire JSON block
4. Paste into the recovery page
```

---

## FAQs

### General Questions

**Q: Do I need to install anything to use quantum-resistant encryption?**
A: No! It's built into LightKPR and works in any modern browser.

**Q: Can I mix AES-GCM and ML-KEM shares?**
A: No. All shares for a secret must use the same algorithm. Each secret has its own algorithm.

**Q: How do I know which algorithm was used for my secret?**
A: The algorithm is embedded in each share. The recovery process detects it automatically. You can also see it in your secret list.

**Q: Can I upgrade an existing AES-GCM secret to ML-KEM?**
A: No. You must create a new secret with ML-KEM encryption and securely delete the old one.

### Security Questions

**Q: Is quantum-resistant encryption slower?**
A: Yes, but only slightly (2-5x slower). For creating/recovering secrets, the difference is imperceptible (milliseconds).

**Q: Can quantum computers break AES-256?**
A: Not easily. AES-256 is partially quantum-resistant, but ML-KEM provides stronger guarantees for long-term security.

**Q: What is "harvest now, decrypt later"?**
A: Adversaries could record encrypted data today and decrypt it later when quantum computers become available. ML-KEM protects against this.

**Q: Is ML-KEM proven secure?**
A: ML-KEM is standardized by NIST (FIPS 203) after years of cryptanalysis. It's based on hard mathematical problems believed to be secure against both classical and quantum attacks.

**Q: Should I use ML-KEM for everything?**
A: It depends on your threat model. For long-term secrets and highly sensitive data, yes. For short-term secrets, AES-256-GCM is sufficient and slightly more convenient (smaller shares, QR support).

### Technical Questions

**Q: Why are ML-KEM shares so large?**
A: ML-KEM uses lattice-based cryptography with large keys (2,400-3,168 bytes) to provide quantum resistance.

**Q: Can I compress ML-KEM shares?**
A: The shares are already efficient. Further compression would provide minimal benefit and add complexity.

**Q: What is the ML-KEM ciphertext?**
A: It's part of the ML-KEM key encapsulation process. It's safe to store publicly and is needed for decryption along with the secret key.

**Q: How does Shamir's Secret Sharing work with ML-KEM?**
A: The encrypted data and ML-KEM secret key are both split using Shamir's algorithm. You need the threshold number of shares to reconstruct both parts.

**Q: Can I verify my shares without recovering the secret?**
A: Not directly. You can verify the JSON format is correct, but actual verification requires combining shares and attempting decryption.

### Compatibility Questions

**Q: Can I recover ML-KEM secrets on different devices?**
A: Yes! As long as you have the shares and access to LightKPR, you can recover on any device.

**Q: Will my ML-KEM secrets work in future versions?**
A: Yes. LightKPR maintains backward compatibility. ML-KEM is a NIST standard (FIPS 203), ensuring long-term support.

**Q: Can I export secrets to other applications?**
A: The shares are specific to LightKPR's implementation. However, once recovered, you can copy the plaintext secret anywhere.

---

## Additional Resources

### Learn More About Post-Quantum Cryptography

- [NIST Post-Quantum Cryptography](https://csrc.nist.gov/Projects/post-quantum-cryptography)
- [ML-KEM (FIPS 203) Standard](https://csrc.nist.gov/pubs/fips/203/final)
- [CRYSTALS-KYBER](https://pq-crystals.org/kyber/)

### Related Documentation

- [QUANTUM-ENCRYPTION.md](./QUANTUM-ENCRYPTION.md) - Technical implementation details
- [README.md](./README.md) - General LightKPR documentation

### Support

For questions or issues:
- GitHub Issues: [Report a problem](https://github.com/your-org/lightkpr/issues)
- Documentation: Check the technical docs
- Community: Join our discussions

---

## Quick Reference Card

```
╔══════════════════════════════════════════════════════════╗
║          QUANTUM-RESISTANT ENCRYPTION QUICK REF          ║
╠══════════════════════════════════════════════════════════╣
║                                                          ║
║  CREATING A SECRET:                                      ║
║  1. Go to "Light a Beacon"                              ║
║  2. Enter your secret                                    ║
║  3. Select: ML-KEM-768 or ML-KEM-1024                   ║
║  4. Configure shares (e.g., 5 total, 3 needed)          ║
║  5. Click "Light a Beacon"                              ║
║  6. Download shares as PDFs or copy JSON                 ║
║                                                          ║
║  RECOVERING A SECRET:                                    ║
║  1. Go to "Recover Secret"                              ║
║  2. Paste JSON from each share                          ║
║  3. Add threshold number of shares                       ║
║  4. Click "Recover Secret"                              ║
║  5. Your secret is automatically decrypted               ║
║                                                          ║
║  ALGORITHM CHOICE:                                       ║
║  • Short-term (< 5 years):  AES-256-GCM                 ║
║  • Long-term (5-15 years):  ML-KEM-768                  ║
║  • Maximum security (15+):  ML-KEM-1024                 ║
║                                                          ║
║  IMPORTANT:                                              ║
║  ❌ ML-KEM does NOT support QR codes                    ║
║  ✅ Use PDF download or JSON export                     ║
║  ✅ Store shares in different secure locations          ║
║  ✅ Algorithm is auto-detected during recovery          ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
```

---

**Last Updated**: November 2025
**Version**: 2.0.0
**Algorithm**: ML-KEM (NIST FIPS 203)
