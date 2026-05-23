/* ════════════════════ ENCODING / DECODING ════════════════════ */
let currentEncMethod = 'base64';

const ENC_INFO = {
  base64:   '<b>Base64</b>: Encodes binary/text as ASCII using a 64-symbol alphabet. Used in email attachments, JWT tokens, and data URIs.',
  hex:      '<b>Hex</b>: Converts each character to its two-digit hexadecimal ASCII code. Useful for debugging binary data.',
  url:      '<b>URL Encode</b>: Replaces unsafe URL characters with % sequences (e.g. space → %20). Used in HTTP query strings.',
  baconian: '<b>Baconian Cipher</b>: A steganographic cipher by Francis Bacon. Each letter is encoded as a 5-character sequence of "a" and "b".',
  rot47:    '<b>ROT-47</b>: Rotates printable ASCII characters by 47 positions. Self-inverse — applying it twice returns the original text.',
  jsfuck:   '<b>JSFuck</b>: Encodes JavaScript using only 6 characters: ( ) [ ] ! + . Decoded by JavaScript eval().',
};

function selectEncMethod(method) {
  currentEncMethod = method;
  document.querySelectorAll('.enc-method-btn').forEach(b => b.classList.remove('selected'));
  document.getElementById('enc-btn-' + method).classList.add('selected');
  document.getElementById('enc-method-info').innerHTML = ENC_INFO[method];
}

const EncDec = {
  encodeBase64(str) {
    try { return btoa(unescape(encodeURIComponent(str))); }
    catch(e) { return btoa(str); }
  },
  decodeBase64(s) {
    try { return decodeURIComponent(escape(atob(s))); }
    catch(e) { return atob(s); }
  },
  encodeHex(str) {
    return str.split('').map(c => c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
  },
  decodeHex(hexStr) {
    const m = hexStr.match(/.{1,2}/g);
    if (!m) return '';
    return m.map(b => String.fromCharCode(parseInt(b,16))).join('');
  },
  encodeUrl(str) { return encodeURIComponent(str); },
  decodeUrl(str) { return decodeURIComponent(str); },
  encodeBaconian(str) {
    const map = {
      'a':'aaaaa','b':'aaaab','c':'aaaba','d':'aaabb','e':'aabaa',
      'f':'aabab','g':'aabba','h':'aabbb','i':'abaaa','j':'abaab',
      'k':'ababa','l':'ababb','m':'abbaa','n':'abbab','o':'abbba',
      'p':'abbbb','q':'baaaa','r':'baaab','s':'baaba','t':'baabb',
      'u':'babaa','v':'babab','w':'babba','x':'babbb','y':'bbaaa','z':'bbaab'
    };
    return str.toLowerCase().split('').map(c => map[c] || c).join(' ');
  },
  decodeBaconian(s) {
    const map = {
      'aaaaa':'a','aaaab':'b','aaaba':'c','aaabb':'d','aabaa':'e',
      'aabab':'f','aabba':'g','aabbb':'h','abaaa':'i','abaab':'j',
      'ababa':'k','ababb':'l','abbaa':'m','abbab':'n','abbba':'o',
      'abbbb':'p','baaaa':'q','baaab':'r','baaba':'s','baabb':'t',
      'babaa':'u','babab':'v','babba':'w','babbb':'x','bbaaa':'y','bbaab':'z'
    };
    return s.replace(/[ab]{5}/gi, m => map[m.toLowerCase()] || m);
  },
  encodeRot47(str) {
    return str.split('').map(c => {
      const code = c.charCodeAt(0);
      if (code >= 33 && code <= 126) return String.fromCharCode(33 + ((code - 33 + 47) % 94));
      return c;
    }).join('');
  },
  decodeRot47(str) { return this.encodeRot47(str); },

};

function encEncode() {
  const input = document.getElementById('enc-input').value;
  if (!input) { setEncOutput('ERROR: Input is empty.', true); return; }
  try {
    let result;
    switch(currentEncMethod) {
      case 'base64':   result = EncDec.encodeBase64(input);   break;
      case 'hex':      result = EncDec.encodeHex(input);      break;
      case 'url':      result = EncDec.encodeUrl(input);      break;
      case 'baconian': result = EncDec.encodeBaconian(input); break;
      case 'rot47':    result = EncDec.encodeRot47(input);    break;
      case 'jsfuck':   result = EncDec.encodeJSFuck(input);   break;
      default:         result = 'Unknown method'; break;
    }
    setEncOutput(result);
  } catch(e) {
    setEncOutput('ENCODE ERROR: ' + e.message, true);
  }
}

function encDecode() {
  const input = document.getElementById('enc-input').value;
  if (!input) { setEncOutput('ERROR: Input is empty.', true); return; }
  try {
    let result;
    switch(currentEncMethod) {
      case 'base64':   result = EncDec.decodeBase64(input);   break;
      case 'hex':      result = EncDec.decodeHex(input);      break;
      case 'url':      result = EncDec.decodeUrl(input);      break;
      case 'baconian': result = EncDec.decodeBaconian(input); break;
      case 'rot47':    result = EncDec.decodeRot47(input);    break;
      case 'jsfuck':   result = EncDec.decodeJSFuck(input);   break;
      default:         result = 'Unknown method'; break;
    }
    setEncOutput(result);
  } catch(e) {
    setEncOutput('DECODE ERROR: ' + e.message, true);
  }
}

function setEncOutput(text, isError) {
  const el = document.getElementById('enc-output');
  el.textContent = text;
  el.className = 'output-box' + (isError ? ' err' : '');
}
