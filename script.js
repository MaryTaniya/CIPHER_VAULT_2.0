// Cipher Vault 2.0 - Core Engine JavaScript (hardened version)
'use strict';

const MAX_INPUT_LENGTH = 10000;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

let currentMode = 'encrypt';
let activeCipher = 'caesar';
let warningEl = null;

// Thrown for any problem caused by user input (shown as a friendly warning)
class CipherInputError extends Error {}

const cipherMetadata = {
  caesar: {
    title: "Caesar Cipher",
    type: "Substitution Cipher",
    desc: "Shifts each letter by a fixed integer shift (1 to 25). E_n(x) = (x + n) mod 26.",
    features: ["Fixed Shift", "Symmetric", "25 Keys"],
    controls: `
      <div class="control-item">
        <label for="shift-val">Shift (1-25):</label>
        <input type="number" id="shift-val" value="3" min="1" max="25" step="1">
      </div>`
  },
  atbash: {
    title: "Atbash Cipher",
    type: "Substitution Cipher",
    desc: "Reverses the alphabet mapping so that 'A' becomes 'Z', 'B' becomes 'Y', and so on.",
    features: ["Reverse Alphabet", "Monoalphabetic", "Fixed Key"],
    controls: `<span style="font-size:0.82rem; color:#94a3b8;">No additional parameters required.</span>`
  },
  rot13: {
    title: "ROT13 Cipher",
    type: "Substitution Cipher",
    desc: "A specific Caesar shift of 13 places. Applying it twice returns the original text.",
    features: ["Shift 13", "Self-Inverse", "Symmetric"],
    controls: `<span style="font-size:0.82rem; color:#94a3b8;">Fixed shift value: 13</span>`
  },
  monoalphabetic: {
    title: "Monoalphabetic Substitution",
    type: "Substitution Cipher",
    desc: "Replaces each letter with a corresponding character from a custom scrambled alphabet string. The key must use each of the 26 letters exactly once.",
    features: ["Custom Alphabet", "Static Mapping", "26! Key Space"],
    controls: `
      <div class="control-item" style="width:100%;">
        <label for="mono-key">Scrambled Alphabet (26 unique letters):</label>
        <input type="text" id="mono-key" value="QWERTYUIOPASDFGHJKLZXCVBNM" maxlength="26" style="width:100%;">
      </div>`
  },
  playfair: {
    title: "Playfair Cipher",
    type: "Substitution Cipher",
    desc: "Encrypts pairs of letters (digrams) using a 5x5 grid constructed from a keyword. J is treated as I, and X is used as padding.",
    features: ["Digram Substitution", "5x5 Grid", "Keyword Based"],
    controls: `
      <div class="control-item">
        <label for="playfair-key">Keyword (letters only):</label>
        <input type="text" id="playfair-key" value="KEYWORD" maxlength="50">
      </div>`
  },
  vigenere: {
    title: "Vigenère Cipher",
    type: "Substitution Cipher",
    desc: "Uses a repeating keyword to apply different Caesar shifts to each letter in succession.",
    features: ["Polyalphabetic", "Keyphrase", "Frequency Resilient"],
    controls: `
      <div class="control-item">
        <label for="vigenere-key">Keyphrase (letters only):</label>
        <input type="text" id="vigenere-key" value="LEMON" maxlength="50">
      </div>`
  },
  vernam: {
    title: "Vernam Cipher / One-Time Pad",
    type: "Substitution Cipher",
    desc: "XORs each character code of the text with the matching key character. The key must be at least as long as the message. Encrypted output is shown as hexadecimal; paste that hex back in to decrypt.",
    features: ["XOR Operation", "Hex Output", "Key >= Text Length"],
    controls: `
      <div class="control-item" style="width:100%;">
        <label for="vernam-key">Secret Key (at least as long as the text):</label>
        <input type="text" id="vernam-key" value="SECRETKEYSECRETKEY" style="width:100%;">
      </div>`
  },
  railfence: {
    title: "Rail Fence Cipher",
    type: "Transposition Cipher",
    desc: "Arranges text diagonally across a specified number of rail rows, reading off row-by-row.",
    features: ["Scrambled Order", "Zig-Zag Rail", "Depth Rails"],
    controls: `
      <div class="control-item">
        <label for="rails-count">Number of Rails (2-10):</label>
        <input type="number" id="rails-count" value="3" min="2" max="10" step="1">
      </div>`
  },
  columnar: {
    title: "Columnar Transposition",
    type: "Transposition Cipher",
    desc: "Writes message horizontally into columns, then reads out columns sorted by keyword order.",
    features: ["Grid Layout", "Column Permutation", "Keyword Ordering"],
    controls: `
      <div class="control-item">
        <label for="columnar-key">Column Key:</label>
        <input type="text" id="columnar-key" value="ZEBRA" maxlength="30">
      </div>`
  }
};

/* ---------- Input helpers (validation) ---------- */

function getField(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

function readInteger(id, label, min, max) {
  const raw = getField(id).trim();
  const n = Number(raw);
  if (raw === '' || !Number.isInteger(n) || n < min || n > max) {
    throw new CipherInputError(`${label} must be a whole number between ${min} and ${max}.`);
  }
  return n;
}

function readKey(id, label) {
  const value = getField(id);
  if (!value) throw new CipherInputError(`${label} cannot be empty.`);
  return value;
}

function readLetterKey(id, label) {
  const key = getField(id).toUpperCase().replace(/[^A-Z]/g, '');
  if (!key) throw new CipherInputError(`${label} must contain at least one letter (A-Z).`);
  return key;
}

/* ---------- Warning banner ---------- */

function createWarningElement() {
  warningEl = document.createElement('div');
  warningEl.id = 'cipher-warning';
  warningEl.setAttribute('role', 'alert');
  warningEl.style.display = 'none';   // look and feel is defined in style.css (#cipher-warning)
  const modeSelector = document.querySelector('.mode-selector');
  if (modeSelector && modeSelector.parentNode) {
    modeSelector.parentNode.insertBefore(warningEl, modeSelector);
  } else {
    document.getElementById('dynamic-controls').appendChild(warningEl);
  }
}

function showWarning(message) {
  if (!warningEl) return;
  warningEl.textContent = message || '';
  warningEl.style.display = message ? 'block' : 'none';
}

/* ---------- UI handlers ---------- */

document.addEventListener('DOMContentLoaded', () => {
  createWarningElement();

  const options = document.querySelectorAll('.algo-option');
  options.forEach(option => {
    option.addEventListener('click', () => {
      options.forEach(o => o.classList.remove('active'));
      option.classList.add('active');
      const radio = option.querySelector('input[type="radio"]');
      radio.checked = true;
      activeCipher = radio.value;
      updateUI();
    });
  });

  const inputBox = document.getElementById('input-text');
  inputBox.maxLength = MAX_INPUT_LENGTH;
  inputBox.addEventListener('input', processCipher);

  // Event delegation replaces inline oninput attributes on dynamic controls
  const controls = document.getElementById('dynamic-controls');
  controls.addEventListener('input', processCipher);

  // When a number box loses focus, clamp it into its allowed range
  controls.addEventListener('change', (event) => {
    const field = event.target;
    if (field && field.type === 'number') {
      const min = Number(field.min);
      const max = Number(field.max);
      let n = Math.round(Number(field.value));
      if (!Number.isFinite(n)) n = min;
      field.value = Math.min(max, Math.max(min, n));
      processCipher();
    }
  });

  updateUI();
});

function setMode(mode) {
  currentMode = mode;
  document.getElementById('btn-encrypt').classList.toggle('active', mode === 'encrypt');
  document.getElementById('btn-decrypt').classList.toggle('active', mode === 'decrypt');
  processCipher();
}

function updateUI() {
  const meta = cipherMetadata[activeCipher];
  document.getElementById('algo-title').textContent = meta.title;
  document.getElementById('algo-type').textContent = meta.type;
  document.getElementById('algo-description').textContent = meta.desc;

  const featureBox = document.getElementById('algo-features');
  featureBox.innerHTML = '';
  meta.features.forEach(feature => {
    const badge = document.createElement('span');
    badge.className = 'feature-badge';
    badge.textContent = feature;
    featureBox.appendChild(badge);
  });

  // controls markup comes only from the hard-coded metadata above, never from user input
  document.getElementById('dynamic-controls').innerHTML = meta.controls;
  showWarning('');
  processCipher();
}

function clearInput() {
  document.getElementById('input-text').value = '';
  document.getElementById('output-text').value = '';
  showWarning('');
}

async function copyOutput() {
  const output = document.getElementById('output-text');
  if (!output.value) return;

  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(output.value);
      copied = true;
    }
  } catch (err) {
    copied = false;
  }
  if (!copied) {
    // Fallback for older browsers or non-secure contexts
    output.select();
    try { copied = document.execCommand('copy'); } catch (err) { copied = false; }
  }

  const btn = Array.from(document.querySelectorAll('.action-link'))
    .find(b => b.textContent.trim().startsWith('Copy'));
  if (btn) {
    const original = btn.textContent;
    btn.textContent = copied ? 'Copied!' : 'Copy failed';
    setTimeout(() => { btn.textContent = original; }, 1500);
  }
}

/* ---------- Master dispatcher ---------- */

function processCipher() {
  const outputBox = document.getElementById('output-text');
  const input = document.getElementById('input-text').value;

  if (!input) {
    outputBox.value = '';
    showWarning('');
    return;
  }

  try {
    if (input.length > MAX_INPUT_LENGTH) {
      throw new CipherInputError(`Input is too long. Maximum is ${MAX_INPUT_LENGTH} characters.`);
    }

    let result = '';
    switch (activeCipher) {
      case 'caesar': {
        const shift = readInteger('shift-val', 'Shift', 1, 25);
        result = caesarCipher(input, shift, currentMode);
        break;
      }
      case 'atbash':
        result = atbashCipher(input);
        break;
      case 'rot13':
        result = caesarCipher(input, 13, 'encrypt');
        break;
      case 'monoalphabetic': {
        const key = getField('mono-key').toUpperCase();
        if (!/^[A-Z]{26}$/.test(key) || new Set(key).size !== 26) {
          throw new CipherInputError('Key must contain all 26 letters A-Z exactly once (no repeats, no symbols).');
        }
        result = monoalphabeticCipher(input, key, currentMode);
        break;
      }
      case 'playfair': {
        const pfKey = readLetterKey('playfair-key', 'Keyword');
        result = playfairCipher(input, pfKey, currentMode);
        break;
      }
      case 'vigenere': {
        const vigKey = readLetterKey('vigenere-key', 'Keyphrase');
        result = vigenereCipher(input, vigKey, currentMode);
        break;
      }
      case 'vernam': {
        const vernamKey = readKey('vernam-key', 'Secret key');
        result = vernamCipher(input, vernamKey, currentMode);
        break;
      }
      case 'railfence': {
        const rails = readInteger('rails-count', 'Number of rails', 2, 10);
        result = railFenceCipher(input, rails, currentMode);
        break;
      }
      case 'columnar': {
        const colKey = readKey('columnar-key', 'Column key');
        result = columnarCipher(input, colKey, currentMode);
        break;
      }
    }

    outputBox.value = result;
    showWarning('');
  } catch (err) {
    outputBox.value = '';
    if (err instanceof CipherInputError) {
      showWarning(err.message);
    } else {
      console.error(err);
      showWarning('Something went wrong while processing the text.');
    }
  }
}

/* ---------- Implementation routines ---------- */

function caesarCipher(str, shift, mode) {
  let s = ((shift % 26) + 26) % 26;          // normalise any integer, including negatives
  if (mode === 'decrypt') s = (26 - s) % 26;
  return str.replace(/[a-zA-Z]/g, (char) => {
    const base = char >= 'a' ? 97 : 65;
    return String.fromCharCode(((char.charCodeAt(0) - base + s) % 26) + base);
  });
}

function atbashCipher(str) {
  return str.replace(/[a-zA-Z]/g, (char) => {
    const base = char >= 'a' ? 97 : 65;
    return String.fromCharCode(base + (25 - (char.charCodeAt(0) - base)));
  });
}

function monoalphabeticCipher(str, key, mode) {
  // key is already validated: 26 unique uppercase letters
  return str.replace(/[a-zA-Z]/g, (char) => {
    const isLower = char >= 'a';
    const upper = char.toUpperCase();
    const idx = mode === 'encrypt' ? ALPHABET.indexOf(upper) : key.indexOf(upper);
    const res = mode === 'encrypt' ? key[idx] : ALPHABET[idx];
    return isLower ? res.toLowerCase() : res;
  });
}

function vigenereCipher(str, key, mode) {
  // key is already cleaned: uppercase letters only, non-empty
  let res = '';
  let kIdx = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (/[a-zA-Z]/.test(char)) {
      const base = char >= 'a' ? 97 : 65;
      const kShift = key.charCodeAt(kIdx % key.length) - 65;
      const shift = mode === 'encrypt' ? kShift : (26 - kShift) % 26;
      res += String.fromCharCode(((char.charCodeAt(0) - base + shift) % 26) + base);
      kIdx++;
    } else {
      res += char;
    }
  }
  return res;
}

function playfairCipher(str, key, mode) {
  const preparedKey = key.replace(/J/g, 'I') + 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
  const grid = Array.from(new Set(preparedKey.split(''))).slice(0, 25);
  const cleanStr = str.toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');

  if (cleanStr.length === 0) return '';

  const digrams = [];
  if (mode === 'encrypt') {
    for (let i = 0; i < cleanStr.length; i += 2) {
      const a = cleanStr[i];
      let b = cleanStr[i + 1];
      if (b === undefined) {
        b = 'X';                      // pad an odd-length message
      } else if (a === b) {
        b = 'X';                      // split repeated letters
        i--;                          // the second letter starts the next pair
      }
      digrams.push([a, b]);
    }
  } else {
    // Ciphertext must already be in valid pairs; never insert padding while decrypting
    if (cleanStr.length % 2 !== 0) {
      throw new CipherInputError('Playfair ciphertext must contain an even number of letters.');
    }
    for (let i = 0; i < cleanStr.length; i += 2) {
      if (cleanStr[i] === cleanStr[i + 1]) {
        throw new CipherInputError('Invalid Playfair ciphertext: a pair has two identical letters.');
      }
      digrams.push([cleanStr[i], cleanStr[i + 1]]);
    }
  }

  const step = mode === 'encrypt' ? 1 : 4; // +1 to encrypt, -1 (same as +4 mod 5) to decrypt
  let out = '';
  digrams.forEach(([a, b]) => {
    const idxA = grid.indexOf(a);
    const idxB = grid.indexOf(b);
    let r1 = Math.floor(idxA / 5), c1 = idxA % 5;
    let r2 = Math.floor(idxB / 5), c2 = idxB % 5;

    if (r1 === r2) {
      c1 = (c1 + step) % 5;
      c2 = (c2 + step) % 5;
    } else if (c1 === c2) {
      r1 = (r1 + step) % 5;
      r2 = (r2 + step) % 5;
    } else {
      const tmp = c1; c1 = c2; c2 = tmp;
    }
    out += grid[r1 * 5 + c1] + grid[r2 * 5 + c2];
  });
  return out;
}

function vernamCipher(str, key, mode) {
  if (mode === 'encrypt') {
    if (key.length < str.length) {
      throw new CipherInputError(
        `Key is too short: ${str.length} characters needed, but the key has ${key.length}. ` +
        `A one-time pad key must be at least as long as the message.`
      );
    }
    let hex = '';
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i) ^ key.charCodeAt(i);
      hex += code.toString(16).padStart(4, '0');   // 4 hex digits per character
    }
    return hex;
  }

  // Decrypt: input must be the hex produced by encryption
  const hex = str.replace(/\s+/g, '');
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 4 !== 0) {
    throw new CipherInputError('To decrypt, paste the hexadecimal output produced by Vernam encryption.');
  }
  const units = hex.length / 4;
  if (key.length < units) {
    throw new CipherInputError(
      `Key is too short: ${units} characters needed, but the key has ${key.length}.`
    );
  }
  let res = '';
  for (let i = 0; i < units; i++) {
    const code = parseInt(hex.substr(i * 4, 4), 16) ^ key.charCodeAt(i);
    res += String.fromCharCode(code);
  }
  return res;
}

function railFenceCipher(str, rails, mode) {
  if (rails <= 1 || str.length <= rails) return str;
  if (mode === 'encrypt') {
    const fence = Array.from({ length: rails }, () => []);
    let rail = 0, direction = 1;
    for (const char of str) {
      fence[rail].push(char);
      rail += direction;
      if (rail === 0 || rail === rails - 1) direction *= -1;
    }
    return fence.flat().join('');
  }

  const pattern = Array.from({ length: rails }, () => Array(str.length).fill(null));
  let rail = 0, direction = 1;
  for (let i = 0; i < str.length; i++) {
    pattern[rail][i] = '*';
    rail += direction;
    if (rail === 0 || rail === rails - 1) direction *= -1;
  }
  let idx = 0;
  for (let r = 0; r < rails; r++) {
    for (let c = 0; c < str.length; c++) {
      if (pattern[r][c] === '*' && idx < str.length) {
        pattern[r][c] = str[idx++];
      }
    }
  }
  let result = '';
  rail = 0; direction = 1;
  for (let i = 0; i < str.length; i++) {
    result += pattern[rail][i];
    rail += direction;
    if (rail === 0 || rail === rails - 1) direction *= -1;
  }
  return result;
}

function columnarCipher(str, key, mode) {
  key = key.toUpperCase();
  const kLen = key.length;
  if (kLen === 0) return str;

  // Stable ordering: sort by character, then by original position
  const order = key.split('').map((c, i) => ({ c, i }))
    .sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : a.i - b.i));

  if (mode === 'encrypt') {
    const cols = Array.from({ length: kLen }, () => '');
    for (let i = 0; i < str.length; i++) {
      cols[i % kLen] += str[i];
    }
    let out = '';
    order.forEach(item => { out += cols[item.i]; });
    return out;
  }

  const rows = Math.ceil(str.length / kLen);
  const fullCols = str.length % kLen;
  const colLengths = Array(kLen).fill(rows);
  if (fullCols !== 0) {
    for (let i = fullCols; i < kLen; i++) {
      colLengths[i] = rows - 1;
    }
  }
  const grid = Array.from({ length: kLen }, () => '');
  let pos = 0;
  order.forEach(item => {
    const len = colLengths[item.i];
    grid[item.i] = str.substr(pos, len);
    pos += len;
  });
  let out = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < kLen; c++) {
      if (r < grid[c].length) out += grid[c][r];
    }
  }
  return out;
}
