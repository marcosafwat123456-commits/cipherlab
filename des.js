/* ============================================================
   DES (Data Encryption Standard) — full implementation
   FIPS 46-3 tables, 16 Feistel rounds, ECB over 8-byte blocks.
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;

  var IP = [58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,
            62,54,46,38,30,22,14,6,64,56,48,40,32,24,16,8,
            57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,
            61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7];

  var FP = [40,8,48,16,56,24,64,32,39,7,47,15,55,23,63,31,
            38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,
            36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,
            34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25];

  var E = [32,1,2,3,4,5,4,5,6,7,8,9,8,9,10,11,12,13,
           12,13,14,15,16,17,16,17,18,19,20,21,20,21,22,23,24,25,
           24,25,26,27,28,29,28,29,30,31,32,1];

  var P = [16,7,20,21,29,12,28,17,1,15,23,26,5,18,31,10,
           2,8,24,14,32,27,3,9,19,13,30,6,22,11,4,25];

  var PC1 = [57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,
             59,51,43,35,27,19,11,3,60,52,44,36,63,55,47,39,31,23,15,7,
             62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,28,20,12,4];

  var PC2 = [14,17,11,24,1,5,3,28,15,6,21,10,23,19,12,4,
             26,8,16,7,27,20,13,2,41,52,31,37,47,55,30,40,
             51,45,33,48,44,49,39,56,34,53,46,42,50,36,29,32];

  var SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];

  var SBOX = [
    [14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7,
     0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8,
     4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0,
     15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13],
    [15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10,
     3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5,
     0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15,
     13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9],
    [10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8,
     13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1,
     13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7,
     1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12],
    [7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15,
     13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9,
     10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4,
     3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14],
    [2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9,
     14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6,
     4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14,
     11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3],
    [12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11,
     10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8,
     9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6,
     4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13],
    [4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1,
     13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6,
     1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2,
     6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12],
    [13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7,
     1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2,
     7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8,
     2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]
  ];

  function keySchedule(keyBits) {
    var k56 = CL.permute(keyBits, PC1);
    var C = k56.slice(0, 28), D = k56.slice(28);
    var keys = [], cShift = [], dShift = [];
    for (var i = 0; i < 16; i++) {
      var n = SHIFTS[i];
      C = C.slice(n).concat(C.slice(0, n));
      D = D.slice(n).concat(D.slice(0, n));
      keys.push(CL.permute(C.concat(D), PC2));
      cShift.push(CL.bitsToHex(pad28(C)));
      dShift.push(CL.bitsToHex(pad28(D)));
    }
    return { keys: keys, c: cShift, d: dShift, k56: k56 };
  }

  function pad28(bits) {
    var b = bits.slice();
    while (b.length % 8 !== 0) b.push(0);
    return b;
  }

  function feistel(R, K, detail) {
    var e = CL.permute(R, E);
    var x = CL.xorBits(e, K);
    var sOut = [];
    var rows = [];
    for (var i = 0; i < 8; i++) {
      var six = x.slice(i * 6, i * 6 + 6);
      var row = (six[0] << 1) | six[5];
      var col = (six[1] << 3) | (six[2] << 2) | (six[3] << 1) | six[4];
      var val = SBOX[i][row * 16 + col];
      for (var b = 3; b >= 0; b--) sOut.push((val >> b) & 1);
      if (detail) rows.push(['S' + (i + 1), six.join(''), row + ',' + col, val, val.toString(2).padStart(4, '0')]);
    }
    var f = CL.permute(sOut, P);
    if (detail) {
      detail.E = CL.bitsToHex(e);
      detail.x = CL.bitsToHex(x);
      detail.sRows = rows;
      detail.sOut = CL.bitsToHex(sOut);
      detail.f = CL.bitsToHex(f);
    }
    return f;
  }

  /* one 8-byte block, dir = 1 encrypt / -1 decrypt */
  function block(blockBytes, subkeys, dir, collect) {
    var bits = CL.bytesToBits(blockBytes);
    var p = CL.permute(bits, IP);
    var L = p.slice(0, 32), R = p.slice(32, 64);
    var roundRows = [];
    for (var i = 0; i < 16; i++) {
      var k = dir === 1 ? subkeys[i] : subkeys[15 - i];
      var detail = (dir === 1 && i === 0) ? {} : null;
      var f = feistel(R, k, detail);
      var newR = CL.xorBits(L, f);
      L = R;
      R = newR;
      if (collect) roundRows.push({
        round: i + 1,
        key: CL.bitsToHex(k),
        L: CL.bitsToHex(pad32(L)),
        R: CL.bitsToHex(pad32(R)),
        detail: detail
      });
    }
    var pre = R.concat(L);
    var ct = CL.permute(pre, FP);
    return { bytes: CL.bitsToBytes(ct), rounds: roundRows, ipHex: CL.bitsToHex(p), outHex: CL.bitsToHex(ct) };
  }

  function pad32(bits) { return bits.slice(); }

  function keyToBytes(key) {
    /* 8-byte key from hex or text; short keys are zero-padded */
    var bytes;
    if (/^[0-9a-fA-F]{16}$/.test(key)) bytes = CL.hexToBytes(key);
    else {
      bytes = Array.prototype.slice.call(CL.utf8(key));
      if (bytes.length > 8) bytes = bytes.slice(0, 8);
      while (bytes.length < 8) bytes.push(0);
    }
    return bytes;
  }

  function run(text, key, dir, options) {
    options = options || {};
    var collect = !(options.trace === false);
    var keyBytes = keyToBytes(key);
    var ks = keySchedule(CL.bytesToBits(keyBytes));
    var inputBytes = dir === 1 ? Array.prototype.slice.call(CL.utf8(text)) : CL.hexToBytes(text);
    if (dir === 1) inputBytes = CL.pkcs7Pad(inputBytes, 8);
    else if (inputBytes.length % 8 !== 0) {
      return { error: 'النص المشفّر لازم يكون Hex وطوله مضاعف 8 بايت (16 خانة Hex لكل بلوك).' };
    }
    var out = [], blocksTrace = [];
    for (var i = 0; i < inputBytes.length; i += 8) {
      var blk = inputBytes.slice(i, i + 8);
      var res = block(blk, ks.keys, dir, collect);
      out = out.concat(res.bytes);
      blocksTrace.push({
        index: i / 8 + 1,
        input: CL.bytesToHex(blk),
        ip: res.ipHex,
        output: res.outHex,
        rounds: res.rounds
      });
    }
    var output = dir === 1 ? CL.bytesToHex(out) : CL.fromUtf8(CL.pkcs7Unpad(out, 8));
    if (!collect) return { output: output, steps: [], subkeys: ks.keys };

    var steps = [
      S.text('المفتاح والجدول الزمني',
        'المفتاح 64 بت، لكن 8 بتات منه بتّات تكافؤ (Parity) مش بتستخدم، فالسر الحقيقي 56 بت بس. ' +
        'PC-1 بياخد الـ 56 بت ويقسمهم نصين C و D، وكل جولة فيهم بيلفوا شمال عدد خطوات، وبعدين PC-2 بيطلع مفتاح فرعي 48 بت.'),
      S.table('المفاتيح الفرعية الستاشر (48 بت)', ['#', 'إزاحة C/D', 'المفتاح الفرعي'], ks.keys.map(function (k, i) {
        return ['K' + (i + 1), String(SHIFTS[i]), CL.bitsToHex(k)];
      })),
      S.text('شبكة Feistel',
        'كل جولة: نصف اليمين R بيدخل دالة f مع المفتاح الفرعي، والنتيجة بتتـ XOR مع نصف الشمال L، وبعدين النصين بيتبادلوا. ' +
        '16 جولة، وفي الآخر تبديل نهائي بين النصين وبعدها التبديل العكسي FP. الفك بنفس الدايرة بس المفاتيح بالعكس.')
    ];

    if (blocksTrace.length === 1) {
      var b0 = blocksTrace[0];
      steps.push(S.kv('البلوك الواحد', [
        ['المدخل (64 بت)', b0.input],
        ['بعد التبديل الأولي IP', b0.ip],
        ['الخرج (64 بت)', b0.output]
      ]));
      steps.push(S.table('الـ 16 جولة', ['الجولة', 'المفتاح الفرعي', 'L', 'R'],
        b0.rounds.map(function (r) { return [String(r.round), r.key, r.L, r.R]; })));
      var d = b0.rounds[0].detail;
      if (d) {
        steps.push(S.kv('تفصيل الجولة الأولى', [
          ['E(R) بعد التوسيع (48 بت)', d.E],
          ['E(R) ⊕ K1', d.x],
          ['خرج صناديق S (32 بت)', d.sOut],
          ['بعد تبديل P = f(R,K)', d.f]
        ]));
        steps.push(S.table('صناديق S في الجولة الأولى', ['الصندوق', '6 بت داخل', 'الصف،العمود', 'الرقم العشري', '4 بت خارج'], d.sRows));
      }
    } else {
      steps.push(S.table('البلوكات (' + blocksTrace.length + ' بلوك 64 بت)', ['#', 'المدخل', 'بعد IP', 'الخرج'],
        blocksTrace.map(function (b) { return [String(b.index), b.input, b.ip, b.output]; })));
      steps.push(S.table('جولات البلوك الأول', ['الجولة', 'المفتاح الفرعي', 'L', 'R'],
        blocksTrace[0].rounds.map(function (r) { return [String(r.round), r.key, r.L, r.R]; })));
    }

    if (dir === 1) {
      steps.push(S.text('ملاحظة أمنية مهمة',
        'الوضع ده ECB: كل بلوك بيتشفر لوحده بنفس المفتاح. عشان كده لو عندك بلوكين متطابقين هيطلعوا نفس الشفرة. ' +
        'الحل في الأنظمة الحقيقية إننا نستخدم أوضاع زي CBC أو GCM اللي بتخلط بلوك عشوائي (IV) مع كل بلوك.'));
    }

    return { output: output, steps: steps, subkeys: ks.keys, blocks: blocksTrace };
  }

  CL.des = {
    encrypt: function (text, key, options) { return run(text, key, 1, options); },
    decrypt: function (hex, key, options) { return run(hex, key, -1, options); },
    keyToBytes: keyToBytes,
    tables: { IP: IP, FP: FP, E: E, P: P, PC1: PC1, PC2: PC2, SHIFTS: SHIFTS, SBOX: SBOX }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.des;
})(typeof globalThis !== 'undefined' ? globalThis : this);
