/* ════════════════════ HASHING ════════════════════ */
async function webCryptoHash(algorithm, text) {
  const buf = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest(algorithm, buf);
  return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2,'0')).join('');
}

function md5(text) {
  return CryptoJS.MD5(text).toString();
}

function crc32(text) {
  const table = new Uint32Array(256);
  for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[i]=c;}
  let crc=0xffffffff;
  for(let i=0;i<text.length;i++) crc=table[(crc^text.charCodeAt(i))&0xff]^(crc>>>8);
  return((crc^0xffffffff)>>>0).toString(16).padStart(8,'0');
}

let _computedHashes = {};

async function hashAll() {
  const text = document.getElementById('hash-input').value;
  if (!text) {
    ['sha256','sha512','sha1','md5','crc32'].forEach(id => {
      const el = document.getElementById('hash-' + id);
      el.textContent = 'ERROR: Input is empty.';
      el.className = 'hash-val err';
    });
    return;
  }

  ['sha256','sha512','sha1','md5','crc32'].forEach(id => {
    document.getElementById('badge-' + id).innerHTML = '';
  });

  try {
    const h = await webCryptoHash('SHA-256', text);
    _computedHashes.sha256 = h;
    setHashVal('hash-sha256', h);
  } catch(e) { setHashVal('hash-sha256', 'Error: ' + e.message, true); }

  try {
    const h = await webCryptoHash('SHA-512', text);
    _computedHashes.sha512 = h;
    setHashVal('hash-sha512', h);
  } catch(e) { setHashVal('hash-sha512', 'Error: ' + e.message, true); }

  try {
    const h = await webCryptoHash('SHA-1', text);
    _computedHashes.sha1 = h;
    setHashVal('hash-sha1', h);
  } catch(e) { setHashVal('hash-sha1', 'Error: ' + e.message, true); }

  try {
    const h = md5(text);
    _computedHashes.md5 = h;
    setHashVal('hash-md5', h);
  } catch(e) { setHashVal('hash-md5', 'Error: ' + e.message, true); }

  try {
    const h = crc32(text);
    _computedHashes.crc32 = h;
    setHashVal('hash-crc32', h);
  } catch(e) { setHashVal('hash-crc32', 'Error: ' + e.message, true); }
}

function setHashVal(id, text, isError) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = 'hash-val' + (isError ? ' err' : '');
}

function verifyHash(algo) {
  const expected = document.getElementById('verify-' + algo).value.trim().toLowerCase();
  const computed  = _computedHashes[algo];
  const badge     = document.getElementById('badge-' + algo);

  if (!expected) { badge.innerHTML = '<span class="verify-badge badge-nomatch">Enter a hash to verify</span>'; return; }
  if (!computed) { badge.innerHTML = '<span class="verify-badge badge-nomatch">Hash input text first (click ⚡ Hash All)</span>'; return; }

  if (computed === expected) {
    badge.innerHTML = '<span class="verify-badge badge-match">✓ Match</span>';
  } else {
    badge.innerHTML = '<span class="verify-badge badge-nomatch">✗ No Match</span>';
  }
}

async function computeSalted() {
  const text     = document.getElementById('hash-input').value;
  let   salt     = document.getElementById('hash-salt-input').value.trim();
  const outEl    = document.getElementById('hash-salted');
  const saltDisp = document.getElementById('hash-salted-salt');

  if (!text) {
    outEl.textContent = 'ERROR: Type text in the Input box first.';
    outEl.className   = 'hash-val err';
    return;
  }

  if (!salt) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    salt = Array.from(arr).map(b => b.toString(16).padStart(2,'0')).join('');
  }

  try {
    const hash = await webCryptoHash('SHA-256', salt + text);
    outEl.textContent  = hash;
    outEl.className    = 'hash-val';
    saltDisp.textContent = 'Salt used: ' + salt;
  } catch(e) {
    outEl.textContent = 'Error: ' + e.message;
    outEl.className   = 'hash-val err';
  }
}
























let currentFileHash = "";

// 1. حساب الـ Hash للفايل
async function hashFile() {
  const fileInput = document.getElementById('file-input');
  const outEl = document.getElementById('file-hash-output');
  
  if (fileInput.files.length === 0) {
    outEl.textContent = "No file selected.";
    return;
  }

  const file = fileInput.files[0];
  outEl.textContent = "Calculating hash...";

  try {
    // قراءة الفايل كـ ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // حساب SHA-256 باستخدام Web Crypto API
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    
    // تحويل النتيجة لـ Hexadecimal String
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    currentFileHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    outEl.textContent = currentFileHash;
    
    // تشغيل دالة المقارنة لو فيه Hash مكتوب في المربع التاني
    verifyFileHash();
    
  } catch (err) {
    outEl.textContent = "Error calculating file hash: " + err.message;
  }
}

// 2. التحقق من تطابق الـ Hash
function verifyFileHash() {
  const expectedHash = document.getElementById('expected-file-hash').value.trim().toLowerCase();
  const badge = document.getElementById('file-verify-badge');

  if (!expectedHash) {
    badge.innerHTML = '';
    return;
  }

  if (!currentFileHash) {
    badge.innerHTML = '<span style="color: orange;">Upload a file first to verify.</span>';
    return;
  }

  if (currentFileHash === expectedHash) {
    badge.innerHTML = '<strong style="color: green;">✓ MATCH: The file has not been modified.</strong>';
  } else {
    badge.innerHTML = '<strong style="color: red;">✗ MISMATCH: The file has been modified or corrupted!</strong>';
  }
}