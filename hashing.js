/* ============================================================
   Hashing — SHA-256 from scratch, with padding and round trace
   FIPS 180-4.
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;

  var K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];

  var H0 = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];

  function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
  function hx(x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }

  function pad(bytes) {
    var msg = Array.prototype.slice.call(bytes);
    var bitLen = msg.length * 8;
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    msg.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    return { padded: msg, bitLen: bitLen };
  }

  function digest(bytes, collect) {
    var p = pad(bytes);
    var H = H0.slice();
    var blocks = CL.chunk(p.padded, 64);
    var trace = [];
    blocks.forEach(function (block, bi) {
      var w = new Array(64);
      for (var i = 0; i < 16; i++) {
        w[i] = ((block[i * 4] << 24) | (block[i * 4 + 1] << 16) | (block[i * 4 + 2] << 8) | block[i * 4 + 3]) >>> 0;
      }
      for (i = 16; i < 64; i++) {
        var s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      var roundRows = [];
      for (i = 0; i < 64; i++) {
        var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
        if (collect && bi === 0 && i < 8) {
          roundRows.push([String(i + 1), hx(w[i]), hx(a), hx(b), hx(c), hx(d), hx(e), hx(f), hx(g), hx(h)]);
        }
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
      if (collect) trace.push({ block: bi + 1, rows: roundRows, H: H.slice() });
    });
    var hex = H.map(hx).join('');
    return { hex: hex, padded: p.padded, bitLen: p.bitLen, blocks: blocks.length, trace: trace };
  }

  function sha256(text) { return digest(CL.utf8(text), false).hex; }

  function run(text) {
    var res = digest(CL.utf8(text), true);
    var first = res.trace[0];
    var steps = [
      S.kv('الخطوات', [
        ['طول الرسالة', CL.utf8(text).length + ' بايت (' + res.bitLen + ' بت)'],
        ['بعد الحشو', res.padded.length + ' بايت = ' + res.blocks + ' بلوك (كل بلوك 512 بت)'],
        ['البصمة النهائية', res.hex + '  (' + res.hex.length * 4 + ' بت)']
      ]),
      S.text('الحشو (Padding)',
        'بنضيف بايت 0x80 بعد الرسالة، وبعدين أصفار لحد ما الطول يوصل 56 mod 64، وفي الآخر 8 بايت فيها طول الرسالة بالبت. ' +
        'كده كل رسالة بتتقسّم لبلوكات 512 بت بالظبط، مهما كان طولها.'),
      S.table('أول 8 جولات من البلوك الأول', ['الجولة', 'W[i]', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], first.rows,
        'كل جولة بتحدّث 8 متغيرات (a..h) باستخدام دالتين: Σ (دوران) و Majority/Choose. 64 جولة لكل بلوك.'),
      S.code('المعادلات الأساسية',
        'Ch(e,f,g) = (e ∧ f) ⊕ (¬e ∧ g)\nMaj(a,b,c) = (a ∧ b) ⊕ (a ∧ c) ⊕ (b ∧ c)\nΣ1(e) = ROTR⁶(e) ⊕ ROTR¹¹(e) ⊕ ROTR²⁵(e)\nΣ0(a) = ROTR²(a) ⊕ ROTR¹³(a) ⊕ ROTR²²(a)\nT1 = h + Σ1(e) + Ch + K[i] + W[i]\nT2 = Σ0(a) + Maj')
    ];
    return { output: res.hex, steps: steps, digest: res };
  }

  /* bit-flip avalanche: how many output bits change for one input bit */
  function avalanche(text, bitIndex) {
    var bytes = Array.prototype.slice.call(CL.utf8(text));
    if (!bytes.length) return null;
    var idx = Math.floor((bitIndex || 0) / 8) % bytes.length;
    var bit = (bitIndex || 0) % 8;
    var flipped = bytes.slice();
    flipped[idx] ^= (1 << bit);
    var a = digest(bytes, false).hex;
    var b = digest(flipped, false).hex;
    var diff = 0;
    for (var i = 0; i < a.length; i++) {
      var x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
      diff += (x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1) + ((x >> 3) & 1);
    }
    return { original: a, flipped: b, changedBits: diff, totalBits: a.length * 4, percent: (diff / (a.length * 4)) * 100 };
  }

  CL.hashing = { sha256: sha256, run: run, avalanche: avalanche, digest: digest };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.hashing;
})(typeof globalThis !== 'undefined' ? globalThis : this);
