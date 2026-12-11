/* ============================================================
   CipherLab — core helpers
   Shared math, encoding and trace-building utilities.
   No dependencies. Works in the browser and in Node (for tests).
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL || (root.CL = {});

  CL.LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  CL.ARABIC = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';

  /* ---------- integer math (Number) ---------- */

  CL.mod = function (n, m) { return ((n % m) + m) % m; };

  CL.gcd = function (a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a;
  };

  /* extended euclid: returns [g, x, y] with a*x + b*y = g */
  CL.egcd = function (a, b) {
    var oldR = a, r = b, oldS = 1, s = 0, oldT = 0, t = 1;
    while (r !== 0) {
      var q = Math.floor(oldR / r);
      var tmp = oldR - q * r; oldR = r; r = tmp;
      tmp = oldS - q * s; oldS = s; s = tmp;
      tmp = oldT - q * t; oldT = t; t = tmp;
    }
    return [oldR, oldS, oldT];
  };

  CL.modInverse = function (a, m) {
    a = CL.mod(a, m);
    var g = CL.egcd(a, m);
    if (g[0] !== 1) return null;
    return CL.mod(g[1], m);
  };

  /* ---------- big integer math (BigInt) ---------- */

  CL.bgcd = function (a, b) {
    a = a < 0n ? -a : a; b = b < 0n ? -b : b;
    while (b) { var t = a % b; a = b; b = t; }
    return a;
  };

  CL.bmod = function (a, m) { var r = a % m; return r < 0n ? r + m : r; };

  CL.bmodPow = function (base, exp, mod) {
    base = CL.bmod(base, mod);
    var result = 1n;
    while (exp > 0n) {
      if (exp & 1n) result = (result * base) % mod;
      base = (base * base) % mod;
      exp >>= 1n;
    }
    return result;
  };

  CL.bmodInverse = function (a, m) {
    a = CL.bmod(a, m);
    var oldR = a, r = m, oldS = 1n, s = 0n;
    while (r !== 0n) {
      var q = oldR / r;
      var tr = oldR - q * r; oldR = r; r = tr;
      var ts = oldS - q * s; oldS = s; s = ts;
    }
    if (oldR !== 1n) return null;
    return CL.bmod(oldS, m);
  };

  CL.brandBits = function (bits) {
    var bytes = new Uint8Array(Math.ceil(bits / 8));
    var c = root.crypto || root.msCrypto;
    if (c && c.getRandomValues) c.getRandomValues(bytes);
    else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    var n = 0n;
    for (var j = 0; j < bytes.length; j++) n = (n << 8n) | BigInt(bytes[j]);
    var excess = BigInt(bytes.length * 8 - bits);
    if (excess > 0n) n >>= excess;
    return n | (1n << BigInt(bits - 1)) | 1n; /* force top bit and odd */
  };

  /* Miller-Rabin. Deterministic for n < 3.3e24 with these bases; random rounds above. */
  CL.isProbablePrime = function (n) {
    if (n < 2n) return false;
    var small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
    for (var i = 0; i < small.length; i++) {
      if (n === small[i]) return true;
      if (n % small[i] === 0n) return false;
    }
    var d = n - 1n, s = 0n;
    while (d % 2n === 0n) { d /= 2n; s += 1n; }
    var bases = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
    for (var b = 0; b < bases.length; b++) {
      var a = bases[b];
      if (a >= n) continue;
      var x = CL.bmodPow(a, d, n);
      if (x === 1n || x === n - 1n) continue;
      var ok = false;
      for (var r = 1n; r < s; r++) {
        x = (x * x) % n;
        if (x === n - 1n) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  };

  CL.randomPrime = function (bits) {
    for (;;) {
      var n = CL.brandBits(bits);
      if (CL.isProbablePrime(n)) return n;
    }
  };

  /* ---------- text / bytes ---------- */

  CL.utf8 = function (str) { return new TextEncoder().encode(str); };
  CL.fromUtf8 = function (bytes) { return new TextDecoder().decode(new Uint8Array(bytes)); };

  CL.bytesToHex = function (bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += ('0' + bytes[i].toString(16)).slice(-2);
    return s;
  };

  CL.hexToBytes = function (hex) {
    hex = String(hex).replace(/[^0-9a-fA-F]/g, '');
    if (hex.length % 2) hex = '0' + hex;
    var out = [];
    for (var i = 0; i < hex.length; i += 2) out.push(parseInt(hex.substr(i, 2), 16));
    return out;
  };

  CL.hex = function (n, width) {
    var s = n.toString(16).toUpperCase();
    while (width && s.length < width) s = '0' + s;
    return s;
  };

  /* PKCS#7 */
  CL.pkcs7Pad = function (bytes, block) {
    var pad = block - (bytes.length % block);
    if (pad === 0) pad = block;
    var out = Array.prototype.slice.call(bytes);
    for (var i = 0; i < pad; i++) out.push(pad);
    return out;
  };

  CL.pkcs7Unpad = function (bytes, block) {
    var arr = Array.prototype.slice.call(bytes);
    if (!arr.length) return arr;
    var pad = arr[arr.length - 1];
    if (pad < 1 || pad > block || pad > arr.length) return arr;
    for (var i = arr.length - pad; i < arr.length; i++) {
      if (arr[i] !== pad) return arr;
    }
    return arr.slice(0, arr.length - pad);
  };

  /* ---------- bits ---------- */

  CL.bytesToBits = function (bytes) {
    var bits = [];
    for (var i = 0; i < bytes.length; i++)
      for (var b = 7; b >= 0; b--) bits.push((bytes[i] >> b) & 1);
    return bits;
  };

  CL.bitsToBytes = function (bits) {
    var out = [];
    for (var i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      out.push(v);
    }
    return out;
  };

  CL.bitsToHex = function (bits) { return CL.bytesToHex(CL.bitsToBytes(bits)); };

  CL.bitsToStr = function (bits) { return bits.join(''); };

  CL.permute = function (bits, table) {
    var out = [];
    for (var i = 0; i < table.length; i++) out.push(bits[table[i] - 1]);
    return out;
  };

  CL.xorBits = function (a, b) {
    var out = [];
    for (var i = 0; i < a.length; i++) out.push(a[i] ^ b[i]);
    return out;
  };

  CL.hamming = function (a, b) {
    var n = 0;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
    return n;
  };

  /* ---------- trace step builders (used by every algorithm module) ---------- */

  CL.step = {
    text: function (title, body) { return { kind: 'text', title: title, body: body }; },
    table: function (title, head, rows, caption) {
      return { kind: 'table', title: title, head: head, rows: rows, caption: caption || '' };
    },
    grid: function (title, data, caption, options) {
      return { kind: 'grid', title: title, data: data, caption: caption || '', options: options || {} };
    },
    code: function (title, body, caption) {
      return { kind: 'code', title: title, body: body, caption: caption || '' };
    },
    kv: function (title, pairs) { return { kind: 'kv', title: title, pairs: pairs }; },
    group: function (title, items, caption) { return { kind: 'group', title: title, items: items, caption: caption || '' }; }
  };

  /* ---------- letter helpers ---------- */

  CL.lettersOnly = function (text, alphabet) {
    var up = String(text).toUpperCase();
    var out = '';
    for (var i = 0; i < up.length; i++) if (alphabet.indexOf(up[i]) !== -1) out += up[i];
    return out;
  };

  CL.letterFreq = function (text, alphabet) {
    var counts = {}, total = 0, i;
    for (i = 0; i < alphabet.length; i++) counts[alphabet[i]] = 0;
    var up = String(text).toUpperCase();
    for (i = 0; i < up.length; i++) {
      if (alphabet.indexOf(up[i]) !== -1) { counts[up[i]]++; total++; }
    }
    return { counts: counts, total: total };
  };

  CL.chunk = function (arr, n) {
    var out = [];
    for (var i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
  };

  CL.now = function () {
    if (root.performance && root.performance.now) return root.performance.now();
    return Date.now();
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL;
})(typeof globalThis !== 'undefined' ? globalThis : this);
