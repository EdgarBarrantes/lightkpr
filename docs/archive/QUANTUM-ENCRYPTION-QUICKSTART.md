# Quantum-Resistant Encryption - Quick Start Guide

## 🚀 In 60 Seconds

### What is it?
Quantum-resistant encryption protects your secrets against future quantum computer attacks using **ML-KEM (NIST FIPS 203)**.

### Should I use it?
**Yes, if:**
- Your secret must stay confidential for 10+ years
- You're protecting highly sensitive data
- You want maximum future-proof security

**No, if:**
- Your secret expires within 5 years
- You need QR codes (ML-KEM shares are too large)
- You want the smallest possible file sizes

---

## ⚡ How to Use

### Creating a Secret

1. **Go to "Light a Beacon"**
2. **Enter your secret**
3. **Select encryption:**
   ```
   [▼] ML-KEM-768 (Quantum-Resistant)
   ```
   - `ML-KEM-768`: Standard quantum resistance (recommended)
   - `ML-KEM-1024`: Maximum security
   - `AES-GCM`: Traditional encryption (faster, smaller)

4. **Set shares:** e.g., 5 total, 3 needed
5. **Click "Light a Beacon"**
6. **Download PDFs** (QR codes not available for ML-KEM)

### Recovering a Secret

1. **Go to "Recover Secret"**
2. **Paste JSON from shares:**
   ```json
   {
     "secretShare": "...",
     "keyShare": "..."
   }
   ```
3. **Add 3+ shares** (or your threshold)
4. **Click "Recover Secret"**
5. **Done!** Your secret is automatically decrypted

---

## 📊 Quick Comparison

| Feature | AES-GCM | ML-KEM-768 | ML-KEM-1024 |
|---------|---------|------------|-------------|
| Quantum Safe | ⚠️ Partial | ✅ Yes | ✅ Yes |
| Speed | ⚡⚡⚡ | ⚡⚡ | ⚡⚡ |
| Share Size | ~600 bytes | ~4 KB | ~5 KB |
| QR Codes | ✅ Yes | ❌ No | ❌ No |
| Security Level | AES-256 | AES-192 | AES-256 |

---

## ⚠️ Important Notes

### For ML-KEM Secrets:

- ❌ **No QR codes** (shares too large)
- ✅ **Use PDF download** or copy JSON text
- ✅ **Auto-detected** during recovery (no manual config needed)
- ✅ **Same recovery process** as traditional secrets

### Distribution:
```
✅ DO:
   - Store shares in different physical locations
   - Use encrypted PDFs or encrypted USB drives
   - Give to different trusted individuals

❌ DON'T:
   - Email shares unencrypted
   - Store all shares together
   - Upload to public cloud without encryption
```

---

## 🔧 Troubleshooting

### "QR Code Too Large"
**This is normal for ML-KEM!** Download as PDF or copy JSON instead.

### "Failed to combine shares"
- Need enough shares (e.g., 3 out of 5)
- Check JSON formatting (no extra spaces)
- Verify shares are from same secret

### Recovery taking too long?
- ML-KEM is 2-3x slower than AES (still just seconds)
- This is normal and expected

---

## 📚 Full Documentation

- **User Guide**: [QUANTUM-ENCRYPTION-USER-GUIDE.md](./QUANTUM-ENCRYPTION-USER-GUIDE.md)
- **Technical Docs**: [QUANTUM-ENCRYPTION.md](./QUANTUM-ENCRYPTION.md)

---

## 🎯 Decision Guide

```
┌─────────────────────────────────────────┐
│ Does your secret need to stay safe     │
│ for more than 10 years?                │
│                                         │
│  YES → Use ML-KEM-768 or ML-KEM-1024   │
│   NO → Use AES-GCM                     │
└─────────────────────────────────────────┘
```

**Still unsure?** Use **ML-KEM-768** - it's secure for both today and tomorrow with minimal overhead.

---

**Version**: 2.0.0 | **Standard**: NIST FIPS 203 | **Algorithm**: ML-KEM
