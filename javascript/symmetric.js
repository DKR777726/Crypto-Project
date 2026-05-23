/* ════════════════════ TAB SWITCHING ════════════════════ */
function switchTab(name, btn) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  btn.classList.add('active');
}

/* ════════════════════ SHARED UTILITIES ════════════════════ */
function showResult(id, text, isError) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = 'output-box' + (isError ? ' err' : '');
}

function copyBox(id) {
  const el   = document.getElementById(id);
  const text = el.value !== undefined ? el.value : el.textContent;
  if (!text || text.startsWith('//')) return;
  navigator.clipboard.writeText(text).catch(() => prompt('Copy manually:', text));
}

function copyOutputBox(id) {
  const el   = document.getElementById(id);
  const text = el.textContent;
  if (!text || text.startsWith('//')) return;
  navigator.clipboard.writeText(text).catch(() => prompt('Copy manually:', text));
}

function clearField(id) {
  document.getElementById(id).value = '';
}

function randomHex(n) {
  const buf = new Uint8Array(n);
  crypto.getRandomValues(buf);
  return Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ════════════════════ SYMMETRIC CRYPTO ════════════════════ */
const KEY_SIZES = { AES: 32, DES: 8, '3DES': 24 };
const IV_SIZES  = { AES: 16, DES: 8, '3DES': 8 };
const ALGO_INFO = {
  AES:   '<b>AES-CBC (256-bit)</b>: NIST standard. Strong and fast. IV = 16 bytes. Recommended.',
  DES:   '<b>DES-CBC (56-bit)</b>: Legacy. Considered insecure — avoid for sensitive data. IV = 8 bytes.',
  '3DES':'<b>3DES-CBC (168-bit)</b>: Applies DES three times. More secure than DES, but slower than AES. IV = 8 bytes.',
};
const KEY_HINT_TEXT = {
  AES:   'AES key must be a 64-character hex string (32 bytes / 256-bit). Use "Generate Key" to create one.',
  DES:   'DES key must be a 16-character hex string (8 bytes / 64-bit). Use "Generate Key" to create one.',
  '3DES':'3DES key must be a 48-character hex string (24 bytes / 192-bit). Use "Generate Key" to create one.',
};

function onAlgoChange() {
  const algo = document.getElementById('sym-algo').value;
  document.getElementById('key-hint').textContent = KEY_HINT_TEXT[algo];
  document.getElementById('sym-info').innerHTML   = ALGO_INFO[algo];
}

function genSymKey() {
  const algo = document.getElementById('sym-algo').value;
  document.getElementById('sym-key').value = randomHex(KEY_SIZES[algo]);
}

/*
 * FIX: buildKey now parses the key as a hex string directly into raw bytes.
 *
 * BEFORE (broken):
 *   The key was treated as a UTF-8 passphrase and padded/truncated to size.
 *   e.g. a hex key like "a3f1..." was read as the ASCII characters 'a','3','f','1'...
 *   making the actual key bytes completely different from what other tools expect.
 *
 * AFTER (fixed):
 *   The hex key string is parsed directly into its true binary representation.
 *   e.g. "a3" becomes byte 0xA3, "f1" becomes byte 0xF1 — matching any standard tool.
 */
function buildKey(hexKey) {
  return CryptoJS.enc.Hex.parse(hexKey);
}

function validateHexKey(algo, hexKey) {
  const expectedLen = KEY_SIZES[algo] * 2; // each byte = 2 hex chars
  if (!/^[0-9a-fA-F]+$/.test(hexKey)) {
    return 'ERROR: Key must be a valid hex string (0-9, a-f). Use "Generate Key" button.';
  }
  if (hexKey.length !== expectedLen) {
    return `ERROR: ${algo} key must be exactly ${expectedLen} hex characters (${KEY_SIZES[algo]} bytes). Got ${hexKey.length}.`;
  }
  return null;
}

function symEncrypt() {
  const algo  = document.getElementById('sym-algo').value;
  const pass  = document.getElementById('sym-key').value.trim();
  const plain = document.getElementById('sym-plain').value;
  if (!pass)  return showResult('sym-result', 'ERROR: Enter a Secret Key (Step ①).', true);
  if (!plain) return showResult('sym-result', 'ERROR: Enter a Plaintext message (Step ②).', true);

  const keyErr = validateHexKey(algo, pass);
  if (keyErr) return showResult('sym-result', keyErr, true);

  try {
    const keyWA = buildKey(pass);
    const ivHex = randomHex(IV_SIZES[algo]);
    const ivWA  = CryptoJS.enc.Hex.parse(ivHex);
    const opts  = { iv: ivWA, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 };
    let encrypted;
    if      (algo === 'AES')  encrypted = CryptoJS.AES.encrypt(plain, keyWA, opts);
    else if (algo === 'DES')  encrypted = CryptoJS.DES.encrypt(plain, keyWA, opts);
    else                      encrypted = CryptoJS.TripleDES.encrypt(plain, keyWA, opts);
    const combined = ivHex + ':' + encrypted.toString();
    document.getElementById('sym-cipher').value = combined;
    showResult('sym-result',
      'Encryption successful! The ciphertext is in the box above (③).\n' +
      'Click 🔓 Decrypt to verify, or copy the ciphertext to store it.\n\n' + combined);
  } catch (err) {
    showResult('sym-result', 'ENCRYPT ERROR: ' + err.message, true);
  }
}

function symDecrypt() {
  const algo     = document.getElementById('sym-algo').value;
  const pass     = document.getElementById('sym-key').value.trim();
  const combined = document.getElementById('sym-cipher').value.trim();
  if (!pass)     return showResult('sym-result', 'ERROR: Enter the Secret Key.', true);
  if (!combined) return showResult('sym-result', 'ERROR: The Ciphertext box (③) is empty.', true);

  const keyErr = validateHexKey(algo, pass);
  if (keyErr) return showResult('sym-result', keyErr, true);

  const colonIdx = combined.indexOf(':');
  if (colonIdx === -1) return showResult('sym-result', 'ERROR: Invalid format — no colon found.\nExpected: <IV>:<CipherBase64>', true);
  const ivHex     = combined.substring(0, colonIdx);
  const cipherB64 = combined.substring(colonIdx + 1);
  if (!ivHex || !cipherB64) return showResult('sym-result', 'ERROR: Could not parse IV and ciphertext.', true);
  try {
    const keyWA = buildKey(pass);
    const ivWA  = CryptoJS.enc.Hex.parse(ivHex);
    const opts  = { iv: ivWA, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 };
    let decrypted;
    if      (algo === 'AES')  decrypted = CryptoJS.AES.decrypt(cipherB64, keyWA, opts);
    else if (algo === 'DES')  decrypted = CryptoJS.DES.decrypt(cipherB64, keyWA, opts);
    else                      decrypted = CryptoJS.TripleDES.decrypt(cipherB64, keyWA, opts);
    const plaintext = decrypted.toString(CryptoJS.enc.Utf8);
    if (!plaintext) return showResult('sym-result',
      'ERROR: Decryption produced no output.\nCauses:\n  1. Wrong Secret Key\n  2. Wrong Algorithm\n  3. Incomplete ciphertext', true);
    showResult('sym-result', plaintext);
  } catch (err) {
    showResult('sym-result', 'DECRYPT ERROR: ' + err.message, true);
  }
}
