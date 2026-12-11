/* ============================================================
   RSA — key generation, textbook encryption, small-key attack demo
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;

  var PRESETS = {
    classic: { p: 61n, q: 53n, e: 17n, label: 'المثال الكلاسيكي (p=61, q=53)' },
    small: { p: 1009n, q: 1013n, e: 17n, label: 'مفتاح صغير (حوالي 20 بت)' }
  };

  function buildFromPQ(p, q, e) {
    var n = p * q;
    var phi = (p - 1n) * (q - 1n);
    if (e === undefined) e = 65537n;
    while (CL.bgcd(e, phi) !== 1n) e += 2n;
    var d = CL.bmodInverse(e, phi);
    return { p: p, q: q, n: n, phi: phi, e: e, d: d };
  }

  function generate(bits) {
    var half = Math.max(8, Math.floor(bits / 2));
    for (;;) {
      var p = CL.randomPrime(half);
      var q = CL.randomPrime(half);
      if (p === q) continue;
      var n = p * q;
      var phi = (p - 1n) * (q - 1n);
      var e = 65537n;
      if (CL.bgcd(e, phi) !== 1n) continue;
      var d = CL.bmodInverse(e, phi);
      if (d === null) continue;
      return { p: p, q: q, n: n, phi: phi, e: e, d: d };
    }
  }

  function encryptBytes(bytes, n, e) {
    return Array.prototype.map.call(bytes, function (b) {
      var m = BigInt(b);
      return { m: m, c: CL.bmodPow(m, e, n) };
    });
  }

  function decryptBlocks(blocks, n, d) {
    var bytes = blocks.map(function (blk) { return Number(CL.bmodPow(blk.c, d, n)); });
    return bytes;
  }

  /* trial division: only meaningful for tiny moduli, which is the point */
  function factorSmall(n, limit) {
    limit = limit || 5000000;
    var start = CL.now();
    var N = n;
    if (N % 2n === 0n) return { p: 2n, q: N / 2n, attempts: 1, ms: CL.now() - start };
    for (var i = 3n; i * i <= N; i += 2n) {
      if (i > BigInt(limit)) return null;
      if (N % i === 0n) return { p: i, q: N / i, attempts: Number((i - 1n) / 2n), ms: CL.now() - start };
    }
    return null;
  }

  function run(text, key, dir, options) {
    options = options || {};
    if (!key || !key.n) return { error: 'لازم مفتاح أولاً (اضغط توليد مفتاح).' };
    var n = key.n, e = key.e, d = key.d;
    if (dir === 1) {
      if (n <= 255n) return { error: 'المعامل n صغير جداً (لازم أكبر من 255 عشان نشفّر حروف). ولّد مفتاح أكبر.' };
      var bytes = Array.prototype.slice.call(CL.utf8(text));
      if (bytes.length > 400) bytes = bytes.slice(0, 400);
      var enc = encryptBytes(bytes, n, e);
      var out = enc.map(function (x) { return x.c.toString(16); }).join('-');
      var rows = enc.slice(0, 24).map(function (x, i) {
        return [String(i + 1), x.m.toString(), x.c.toString(), CL.hex(x.c, 0)];
      });
      var steps = keySteps(key);
      steps.push(S.text('التشفير',
        'كل بايت من الرسالة بيتحوّل لرقم m، وبعدين C = m^e mod n. ملاحظة: الحرف اللي بيتكرر بيطلع نفس الشفرة، ' +
        'وده أضعف نقطة في "RSA الكتاب المدرسي" — الحل في الأنظمة الحقيقية اسمه OAEP Padding.'));
      steps.push(S.table('أول ' + rows.length + ' بايت', ['#', 'm (البايت)', 'C = m^e mod n', 'C بالهكس'], rows));
      if (bytes.length > 24) steps.push(S.text('', 'الجدول بيوضح أول 24 بايت من ' + bytes.length + ' بايت.'));
      return { output: out, steps: steps, encrypted: enc, blocks: enc.length };
    }
    /* decrypt: expect hex numbers separated by dashes */
    var parts = String(text).trim().split(/[\s,\-]+/).filter(Boolean);
    var blocks = parts.map(function (p) { return { c: BigInt('0x' + p.replace(/^0x/i, '')) }; });
    var decBytes = decryptBlocks(blocks, n, d);
    var steps2 = keySteps(key);
    steps2.push(S.table('الفك', ['#', 'C', 'm = C^d mod n', 'الحرف'],
      blocks.slice(0, 24).map(function (b, i) {
        return [String(i + 1), b.c.toString(), String(decBytes[i]), decBytes[i] ? String.fromCharCode(decBytes[i]) : ''];
      })));
    return { output: CL.fromUtf8(decBytes), steps: steps2, blocks: blocks.length };
  }

  function keySteps(key) {
    var steps = [];
    var full = key.p !== undefined && key.q !== undefined && key.phi !== undefined;
    var rows = [];
    if (full) rows.push(['p (أولي 1)', key.p.toString()], ['q (أولي 2)', key.q.toString()]);
    rows.push(['n = p × q (المعامل)', key.n.toString() + '  (' + key.n.toString(2).length + ' بت)']);
    if (full) rows.push(['φ(n) = (p−1)(q−1)', key.phi.toString()]);
    rows.push(['e (المفتاح العام)', key.e.toString()],
              ['d = e⁻¹ mod φ(n) (المفتاح الخاص)', key.d.toString()]);
    if (full) rows.push(['تحقق: e × d mod φ', CL.bmod(key.e * key.d, key.phi).toString() + '  (لازم يساوي 1)']);
    steps.push(S.kv('المفتاح', rows));
    steps.push(S.text('ليه ده شغال',
      'نظرية أويلر: m^(φ(n)) ≡ 1 (mod n) لأي m أولي مع n. وبما إن e×d ≡ 1 (mod φ)، يبقى (m^e)^d = m^(1+kφ) ≡ m. ' +
      'اللي بيخلي المفتاح العام آمن إنك تعرف n وe بس، وتفك محتاج p وq، وتحليل n (Factorization) مش عملية سهلة لما n كبير.'));
    return steps;
  }

  CL.rsa = {
    generate: generate,
    fromPQ: buildFromPQ,
    presets: PRESETS,
    encrypt: function (text, key) { return run(text, key, 1); },
    decrypt: function (text, key) { return run(text, key, -1); },
    factorSmall: factorSmall,
    keySteps: keySteps
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.rsa;
})(typeof globalThis !== 'undefined' ? globalThis : this);
