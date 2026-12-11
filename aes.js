/* ============================================================
   AES (Rijndael) — 128/192/256-bit keys, full rounds
   FIPS-197. S-box is generated from the GF(2^8) inverse + affine map.
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;

  /* ---------- GF(2^8) ---------- */
  function xtime(a) { return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff; }
  function gmul(a, b) {
    var p = 0;
    for (var i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      var hi = a & 0x80;
      a = (a << 1) & 0xff;
      if (hi) a ^= 0x1b;
      b >>= 1;
    }
    return p;
  }
  function gpow(a, n) {
    var r = 1;
    while (n > 0) { if (n & 1) r = gmul(r, a); a = gmul(a, a); n >>= 1; }
    return r;
  }
  function rotl8(b, n) { return ((b << n) | (b >> (8 - n))) & 0xff; }

  var SBOX = new Uint8Array(256), INV_SBOX = new Uint8Array(256);
  (function buildSbox() {
    for (var i = 0; i < 256; i++) {
      var inv = i ? gpow(i, 254) : 0;
      var s = inv ^ rotl8(inv, 1) ^ rotl8(inv, 2) ^ rotl8(inv, 3) ^ rotl8(inv, 4) ^ 0x63;
      SBOX[i] = s;
      INV_SBOX[s] = i;
    }
  })();

  /* ---------- key expansion ---------- */
  function expandKey(keyBytes) {
    var Nk = keyBytes.length / 4, Nr = Nk + 6;
    var w = [], i;
    for (i = 0; i < Nk; i++) w.push(keyBytes.slice(i * 4, i * 4 + 4));
    var rcon = 1;
    for (i = Nk; i < 4 * (Nr + 1); i++) {
      var temp = w[i - 1].slice();
      if (i % Nk === 0) {
        temp = [temp[1], temp[2], temp[3], temp[0]].map(function (b) { return SBOX[b]; });
        temp[0] ^= rcon;
        rcon = xtime(rcon);
      } else if (Nk > 6 && i % Nk === 4) {
        temp = temp.map(function (b) { return SBOX[b]; });
      }
      var prev = w[i - Nk];
      w.push([prev[0] ^ temp[0], prev[1] ^ temp[1], prev[2] ^ temp[2], prev[3] ^ temp[3]]);
    }
    var roundKeys = [];
    for (var r = 0; r <= Nr; r++) {
      var rk = [];
      for (var c = 0; c < 4; c++) rk = rk.concat(w[r * 4 + c]);
      roundKeys.push(rk);
    }
    return { roundKeys: roundKeys, Nr: Nr, Nk: Nk, words: w };
  }

  /* ---------- rounds ---------- */
  function addRoundKey(state, rk) {
    for (var i = 0; i < 16; i++) state[i] ^= rk[i];
  }
  function subBytes(state, box) {
    for (var i = 0; i < 16; i++) state[i] = box[state[i]];
  }
  function shiftRows(state, inv) {
    /* row r is state[r], state[r+4], state[r+8], state[r+12] */
    for (var r = 1; r < 4; r++) {
      var row = [state[r], state[r + 4], state[r + 8], state[r + 12]];
      var shift = inv ? 4 - r : r;
      row = row.slice(shift).concat(row.slice(0, shift));
      state[r] = row[0]; state[r + 4] = row[1]; state[r + 8] = row[2]; state[r + 12] = row[3];
    }
  }
  function mixColumns(state, inv) {
    for (var c = 0; c < 4; c++) {
      var i = c * 4;
      var a0 = state[i], a1 = state[i + 1], a2 = state[i + 2], a3 = state[i + 3];
      if (!inv) {
        state[i] = gmul(a0, 2) ^ gmul(a1, 3) ^ a2 ^ a3;
        state[i + 1] = a0 ^ gmul(a1, 2) ^ gmul(a2, 3) ^ a3;
        state[i + 2] = a0 ^ a1 ^ gmul(a2, 2) ^ gmul(a3, 3);
        state[i + 3] = gmul(a0, 3) ^ a1 ^ a2 ^ gmul(a3, 2);
      } else {
        state[i] = gmul(a0, 14) ^ gmul(a1, 11) ^ gmul(a2, 13) ^ gmul(a3, 9);
        state[i + 1] = gmul(a0, 9) ^ gmul(a1, 14) ^ gmul(a2, 11) ^ gmul(a3, 13);
        state[i + 2] = gmul(a0, 13) ^ gmul(a1, 9) ^ gmul(a2, 14) ^ gmul(a3, 11);
        state[i + 3] = gmul(a0, 11) ^ gmul(a1, 13) ^ gmul(a2, 9) ^ gmul(a3, 14);
      }
    }
  }

  function gridOf(state) {
    var rows = [];
    for (var r = 0; r < 4; r++) {
      rows.push([state[r], state[r + 4], state[r + 8], state[r + 12]].map(function (b) {
        return ('0' + b.toString(16)).slice(-2).toUpperCase();
      }));
    }
    return rows;
  }

  function encryptBlock(block, roundKeys, Nr, collect) {
    var state = block.slice();
    var trace = [];
    if (collect) {
      var initial = state.map(function (b, i) { return b ^ roundKeys[0][i]; });
      trace.push({ label: 'AddRoundKey — الحالة الابتدائية', items: [{ label: 'AddRoundKey', grid: gridOf(initial) }] });
    }
    addRoundKey(state, roundKeys[0]);
    for (var round = 1; round <= Nr; round++) {
      subBytes(state, SBOX);
      var afterSub = collect ? gridOf(state) : null;
      shiftRows(state, false);
      var afterShift = collect ? gridOf(state) : null;
      if (round !== Nr) {
        mixColumns(state, false);
        var afterMix = collect ? gridOf(state) : null;
        addRoundKey(state, roundKeys[round]);
        if (collect) trace.push({ label: 'الجولة ' + round, items: [
          { label: 'SubBytes', grid: afterSub },
          { label: 'ShiftRows', grid: afterShift },
          { label: 'MixColumns', grid: afterMix },
          { label: 'AddRoundKey', grid: gridOf(state) }
        ] });
      } else {
        addRoundKey(state, roundKeys[round]);
        if (collect) trace.push({ label: 'الجولة الأخيرة ' + round + ' (بدون MixColumns)', items: [
          { label: 'SubBytes', grid: afterSub },
          { label: 'ShiftRows', grid: afterShift },
          { label: 'AddRoundKey', grid: gridOf(state) }
        ] });
      }
    }
    return { state: state, trace: trace };
  }

  function decryptBlock(block, roundKeys, Nr, collect) {
    var state = block.slice();
    var trace = [];
    addRoundKey(state, roundKeys[Nr]);
    if (collect) trace.push({ label: 'AddRoundKey بالمفتاح الأخير', items: [{ label: 'AddRoundKey', grid: gridOf(state) }] });
    for (var round = Nr - 1; round >= 0; round--) {
      shiftRows(state, true);
      subBytes(state, INV_SBOX);
      addRoundKey(state, roundKeys[round]);
      if (round !== 0) mixColumns(state, true);
      if (collect) trace.push({ label: 'جولة عكسية ' + (Nr - round), items: [{ label: 'InvShiftRows + InvSubBytes + AddRoundKey' + (round !== 0 ? ' + InvMixColumns' : ''), grid: gridOf(state) }] });
    }
    return { state: state, trace: trace };
  }

  function keyBytesFrom(key, size) {
    var bytes;
    if (/^[0-9a-fA-F]+$/.test(key) && key.replace(/\s/g, '').length === size * 2) bytes = CL.hexToBytes(key);
    else {
      bytes = Array.prototype.slice.call(CL.utf8(key));
      while (bytes.length < size) bytes.push(0);
      if (bytes.length > size) bytes = bytes.slice(0, size);
    }
    return bytes;
  }

  function run(text, key, dir, keySize, options) {
    options = options || {};
    var collect = !(options.trace === false);
    keySize = keySize || 16;
    var kb = keyBytesFrom(key, keySize);
    var ks = expandKey(kb);
    var input = dir === 1 ? Array.prototype.slice.call(CL.utf8(text)) : CL.hexToBytes(text);
    if (dir === 1) input = CL.pkcs7Pad(input, 16);
    else if (input.length % 16 !== 0) return { error: 'النص المشفّر لازم Hex وطوله مضاعف 16 بايت (32 خانة Hex لكل بلوك).' };

    var out = [], blockRows = [], firstTrace = null, firstIn = null, firstOut = null;
    for (var i = 0; i < input.length; i += 16) {
      var blk = input.slice(i, i + 16);
      var res = dir === 1 ? encryptBlock(blk, ks.roundKeys, ks.Nr, collect && i === 0) : decryptBlock(blk, ks.roundKeys, ks.Nr, collect && i === 0);
      if (i === 0 && collect) { firstTrace = res.trace; firstIn = blk; firstOut = res.state; }
      out = out.concat(res.state);
      blockRows.push([String(i / 16 + 1), CL.bytesToHex(blk).toUpperCase(), CL.bytesToHex(res.state).toUpperCase()]);
    }
    var output = dir === 1 ? CL.bytesToHex(out).toUpperCase() : CL.fromUtf8(CL.pkcs7Unpad(out, 16));
    if (!collect) return { output: output, steps: [], roundKeys: ks.roundKeys, Nr: ks.Nr };

    var steps = [
      S.kv('المفتاح', [
        ['حجم المفتاح', (keySize * 8) + ' بت (' + keySize + ' بايت)'],
        ['عدد الجولات', String(ks.Nr) + ' جولة (Nr = Nk + 6)'],
        ['كلمات المفتاح الموسّع', String(ks.words.length) + ' كلمة (كل كلمة 4 بايت)']
      ]),
      S.text('توسيع المفتاح (Key Expansion)',
        'المفتاح بيتوسّع لـ ' + (ks.Nr + 1) + ' مفتاح جولة، كل واحد 16 بايت (128 بت). كل كلمة جديدة = الكلمة اللي قبلها XOR الكلمة اللي قبل ' + ks.Nk + ' كلمات. ' +
        'كل ' + ks.Nk + ' كلمات بنعمل RotWord و SubWord و XOR مع ثابت الجولة Rcon، وده اللي بيمنع التماثل بين المفاتيح.'),
      S.table('مفاتيح الجولات', ['الجولة', 'المفتاح (Hex)'], ks.roundKeys.map(function (rk, i) {
        return ['K' + i, CL.bytesToHex(rk).toUpperCase()];
      }))
    ];

    if (firstTrace) {
      steps.push(S.grid('الحالة (State) — مصفوفة 4×4 من البايتات', gridOf(firstIn),
        'المدخل (أو النص المشفّر) قبل أول خطوة. كل عمود في المصفوفة = 4 بايت من البلوك.'));
      firstTrace.forEach(function (t) { steps.push(S.group(t.label, t.items)); });
      steps.push(S.grid('الناتج النهائي للبلوك الأول', gridOf(firstOut)));
    }
    if (blockRows.length > 1) {
      steps.push(S.table('كل البلوكات (' + blockRows.length + ' بلوك 128 بت)', ['#', 'المدخل', 'الخرج'], blockRows));
    }
    steps.push(S.text('ليه AES صعب يتكسر',
      'كل جولة فيها 4 خطوات: SubBytes (استبدال غير خطي بيحط عشوائية)، ShiftRows (خلط بين الأعمدة)، MixColumns (خلط داخل العمود)، AddRoundKey (إدخال المفتاح). ' +
      'التتابع ده بيخلي كل بايت في الخرج يعتمد على كل بايت في المدخل وكل بايت في المفتاح، فمفيش تحليل إحصائي يفيد.'));
    return { output: output, steps: steps, roundKeys: ks.roundKeys, Nr: ks.Nr };
  }

  CL.aes = {
    encrypt: function (text, key, keySize, options) { return run(text, key, 1, keySize, options); },
    decrypt: function (hex, key, keySize, options) { return run(hex, key, -1, keySize, options); },
    expandKey: expandKey,
    sbox: SBOX,
    gmul: gmul,
    gridOf: gridOf
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.aes;
})(typeof globalThis !== 'undefined' ? globalThis : this);
