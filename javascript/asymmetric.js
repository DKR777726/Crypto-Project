/* ════════════════════ RSA CRYPTO ════════════════════ */

/*
 * FIX: Replaced JSEncrypt (PKCS#1 v1.5 padding) with the native Web Crypto API
 *      using RSA-OAEP padding — the modern, universally accepted standard.
 *
 * BEFORE (broken):
 *   JSEncrypt used PKCS#1 v1.5 padding. Most other tools default to OAEP padding.
 *   Even with the correct key, the padding mismatch caused decryption to fail
 *   on any external site or tool.
 *
 * AFTER (fixed):
 *   Uses window.crypto.subtle with RSA-OAEP + SHA-256. This is the W3C standard
 *   and is compatible with OpenSSL, CyberChef, Python (cryptography lib), Java, etc.
 *   Keys are exported/imported as standard PEM-compatible SPKI (public) and
 *   PKCS#8 (private) formats.
 */

// Store the CryptoKey objects in memory after generation
let _rsaPublicKey  = null;
let _rsaPrivateKey = null;

/* ── Helpers: ArrayBuffer ↔ Base64 ── */
function ab2b64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
function b642ab(b64) {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}

/* ── Helpers: PEM encode / decode ── */
function wrapPem(b64, label) {
  const lines = b64.match(/.{1,64}/g).join('\n');
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`;
}
function stripPem(pem) {
  return pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s+/g, '');
}

async function generateRSA() {
  const bits    = parseInt(document.getElementById('rsa-size').value, 10);
  const spinner = document.getElementById('rsa-spinner');
  const genBtn  = document.getElementById('rsa-gen-btn');
  genBtn.disabled = true;
  spinner.style.display = 'inline';
  try {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: bits,
        publicExponent: new Uint8Array([1, 0, 1]), // 65537
        hash: 'SHA-256',
      },
      true,  // extractable
      ['encrypt', 'decrypt']
    );

    // Export public key as SPKI → Base64 PEM
    const pubRaw  = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
    const pubPem  = wrapPem(ab2b64(pubRaw), 'PUBLIC KEY');

    // Export private key as PKCS#8 → Base64 PEM
    const privRaw = await window.crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
    const privPem = wrapPem(ab2b64(privRaw), 'PRIVATE KEY');

    document.getElementById('rsa-pub').value  = pubPem;
    document.getElementById('rsa-priv').value = privPem;

    // Cache CryptoKey objects for immediate use
    _rsaPublicKey  = keyPair.publicKey;
    _rsaPrivateKey = keyPair.privateKey;

    showResult('rsa-result', `✓ ${bits}-bit RSA-OAEP key pair generated. Ready to encrypt/decrypt.`);
  } catch (err) {
    showResult('rsa-result', 'KEY GEN ERROR: ' + err.message, true);
  } finally {
    genBtn.disabled = false;
    spinner.style.display = 'none';
  }
}

/* Import a PEM public key (SPKI) into a CryptoKey */
async function importPublicKey(pem) {
  const raw = b642ab(stripPem(pem));
  return window.crypto.subtle.importKey(
    'spki',
    raw,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  );
}

/* Import a PEM private key (PKCS#8) into a CryptoKey */
async function importPrivateKey(pem) {
  const raw = b642ab(stripPem(pem));
  return window.crypto.subtle.importKey(
    'pkcs8',
    raw,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['decrypt']
  );
}

async function rsaEncrypt() {
  const pubPem = document.getElementById('rsa-pub').value.trim();
  const input  = document.getElementById('rsa-input').value.trim();
  if (!pubPem) return showResult('rsa-result', 'ERROR: No Public Key. Click "Generate RSA Keys" first (Step ①).', true);
  if (!input)  return showResult('rsa-result', 'ERROR: Type the message to encrypt in the Input box (Step ②).', true);
  try {
    // Use cached key if available, otherwise import from PEM textarea
    const pubKey = _rsaPublicKey || await importPublicKey(pubPem);
    const encoded = new TextEncoder().encode(input);
    const cipherBuf = await window.crypto.subtle.encrypt(
      { name: 'RSA-OAEP' },
      pubKey,
      encoded
    );
    const cipherB64 = ab2b64(cipherBuf);
    showResult('rsa-result', cipherB64);
  } catch (err) {
    showResult('rsa-result',
      'ENCRYPT ERROR: ' + err.message +
      '\n  • Public Key may be invalid or wrong format.\n  • Message may be too long for key size.', true);
  }
}

async function rsaDecrypt() {
  const privPem = document.getElementById('rsa-priv').value.trim();
  const input   = document.getElementById('rsa-input').value.trim();
  if (!privPem) return showResult('rsa-result', 'ERROR: No Private Key. Generate keys first (Step ①).', true);
  if (!input)   return showResult('rsa-result', 'ERROR: Paste the encrypted Base64 ciphertext (Step ②).', true);
  try {
    // Use cached key if available, otherwise import from PEM textarea
    const privKey = _rsaPrivateKey || await importPrivateKey(privPem);
    const cipherBuf = b642ab(input);
    const plainBuf  = await window.crypto.subtle.decrypt(
      { name: 'RSA-OAEP' },
      privKey,
      cipherBuf
    );
    const plainText = new TextDecoder().decode(plainBuf);
    showResult('rsa-result', plainText);
  } catch (err) {
    showResult('rsa-result',
      'DECRYPT ERROR: ' + err.message +
      '\n  1. Wrong Private Key\n  2. Corrupted ciphertext\n  3. Text was not encrypted with RSA-OAEP', true);
  }
}
