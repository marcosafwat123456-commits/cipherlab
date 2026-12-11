/* ============================================================
   Hill Cipher — linear algebra over Z26, 2x2 and 3x3 keys
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;
  var ALPHA = CL.LATIN;

  function parseMatrix(text, n) {
    var nums = String(text).split(/[^0-9-]+/).filter(function (x) { return x !== ''; }).map(Number);
    if (nums.length !== n * n) return null;
    var m = [];
    for (var r = 0; r < n; r++) m.push(nums.slice(r * n, r * n + n));
    return m;
  }

  function det2(m) { return m[0][0] * m[1][1] - m[0][1] * m[1][0]; }

  function det3(m) {
    return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
      - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
      + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  }

  function determinant(m) { return m.length === 2 ? det2(m) : det3(m); }

  function cofactorMatrix(m) {
    var n = m.length, out = [];
    for (var r = 0; r < n; r++) {
      out.push([]);
      for (var c = 0; c < n; c++) {
        var minor = [];
        for (var i = 0; i < n; i++) {
          if (i === r) continue;
          var row = [];
          for (var j = 0; j < n; j++) { if (j !== c) row.push(m[i][j]); }
          minor.push(row);
        }
        var d = n === 2 ? minor[0][0] : det2(minor);
        out[r].push(((r + c) % 2 ? -1 : 1) * d);
      }
    }
    return out;
  }

  function inverseMatrix(m, mod) {
    var n = m.length;
    var det = CL.mod(determinant(m), mod);
    var invDet = CL.modInverse(det, mod);
    if (invDet === null) return null;
    var cof = cofactorMatrix(m);
    var inv = [];
    for (var r = 0; r < n; r++) {
      inv.push([]);
      for (var c = 0; c < n; c++) inv[r].push(CL.mod(cof[c][r] * invDet, mod)); /* transpose of cofactors = adjugate */
    }
    return { inverse: inv, det: det, invDet: invDet };
  }

  function matVec(m, v, mod) {
    var out = [];
    for (var r = 0; r < m.length; r++) {
      var sum = 0;
      for (var c = 0; c < v.length; c++) sum += m[r][c] * v[c];
      out.push(CL.mod(sum, mod));
    }
    return out;
  }

  function run(text, keyText, dir, n) {
    n = n || 2;
    var key = parseMatrix(keyText, n);
    if (!key) return { error: 'المفتاح لازم يكون ' + (n * n) + ' أرقام (مصفوفة ' + n + '×' + n + ').' };
    var invInfo = inverseMatrix(key, 26);
    if (!invInfo) {
      return { error: 'المصفوفة دي ملهاش معكوس mod 26 (المحدد ' + CL.mod(determinant(key), 26) + ' مش أولي مع 26)، فمينفعش نفك بيها. جرّب مصفوفة تانية.' };
    }
    var letters = CL.lettersOnly(text, ALPHA);
    var padded = letters;
    while (padded.length % n !== 0) padded += 'X';
    var blocks = CL.chunk(padded.split(''), n);
    var matrix = dir === 1 ? key : invInfo.inverse;
    var out = '', rows = [];
    for (var i = 0; i < blocks.length; i++) {
      var vec = blocks[i].map(function (ch) { return ALPHA.indexOf(ch); });
      var res = matVec(matrix, vec, 26);
      var resText = res.map(function (x) { return ALPHA[x]; }).join('');
      out += resText;
      rows.push([
        blocks[i].join('') + ' → [' + vec.join(', ') + ']',
        res.join(', '),
        resText
      ]);
    }
    var steps = [
      S.grid('مفتاح التشفير K', key, 'مصفوفة ' + n + '×' + n + '، كل الأرقام بتتحسب mod 26.'),
      S.kv('فحص صلاحية المفتاح', [
        ['المحدد |K|', String(determinant(key)) + ' ≡ ' + CL.mod(determinant(key), 26) + ' (mod 26)'],
        ['معكوس المحدد', String(invInfo.invDet)],
        ['المصفوفة العكسية K⁻¹', invInfo.inverse.map(function (r) { return r.join('  '); }).join(' | ')]
      ]),
      S.table('تشفير كل بلوك', ['البلوك (أرقام)', 'الناتج قبل mod', 'الناتج بعد mod 26'], rows),
      S.code('المعادلة', 'C = K · P (mod 26)    P = K⁻¹ · C (mod 26)',
        'أول شيفرة بتحوّل أكتر من حرف مع بعض، فبتوزّع أثر كل حرف على كل حروف البلوك (Diffusion).')
    ];
    if (padded.length !== letters.length) {
      steps.push(S.text('حشو', 'طول النص مش من مضاعفات ' + n + '، فزودنا X في الآخر. عدد الحروف الأصلية: ' + letters.length + '، بعد الحشو: ' + padded.length));
    }
    return { output: out, steps: steps, inverse: invInfo.inverse, determinant: invInfo.det };
  }

  CL.hill = {
    encrypt: function (text, key, n) { return run(text, key, 1, n); },
    decrypt: function (text, key, n) { return run(text, key, -1, n); },
    parseMatrix: parseMatrix,
    inverseMatrix: inverseMatrix,
    determinant: determinant
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.hill;
})(typeof globalThis !== 'undefined' ? globalThis : this);
