/* ============================================================
   Caesar Cipher — shift substitution, with Latin and Arabic alphabets
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;

  var ALPHABETS = {
    latin: { letters: CL.LATIN, label: 'A–Z (26)' },
    arabic: { letters: CL.ARABIC, label: 'أ–ي (28)' }
  };

  /* Arabic text is folded to the 28 base letters before shifting:
     hamza forms -> bare alef, alef maqsura -> ya, ta marbuta -> ha,
     diacritics and tatweel removed. Explained in the trace. */
  var AR_FOLD = { '\u0623': '\u0627', '\u0625': '\u0627', '\u0622': '\u0627', '\u0649': '\u064A', '\u0626': '\u064A', '\u0624': '\u0648', '\u0629': '\u0647' };

  function normalizeArabic(text) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (AR_FOLD[ch]) out += AR_FOLD[ch];
      else if (/[\u064B-\u065F\u0640\u0670]/.test(ch)) continue; /* diacritics + tatweel */
      else out += ch;
    }
    return out;
  }

  function shiftOne(ch, shift, alphabet) {
    var idx = alphabet.indexOf(ch);
    if (idx === -1) return ch;
    return alphabet[CL.mod(idx + shift, alphabet.length)];
  }

  /* keeps the original case of Latin letters, leaves other characters alone */
  function transform(text, shift, alphabetKey) {
    var alphabet = ALPHABETS[alphabetKey || 'latin'].letters;
    if ((alphabetKey || 'latin') === 'arabic') text = normalizeArabic(text);
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var upper = ch.toUpperCase();
      if (alphabet.indexOf(upper) !== -1) {
        var enc = shiftOne(upper, shift, alphabet);
        out += (ch === upper) ? enc : enc.toLowerCase();
      } else {
        out += ch;
      }
    }
    return out;
  }

  function encrypt(text, shift, alphabetKey) {
    var alphabet = ALPHABETS[alphabetKey || 'latin'].letters;
    var k = CL.mod(Number(shift) || 0, alphabet.length);
    var output = transform(text, k, alphabetKey);
    var rows = [];
    for (var i = 0; i < alphabet.length; i++) {
      rows.push([alphabet[i], String(i), alphabet[CL.mod(i + k, alphabet.length)]]);
    }
    var steps = [
      S.text('مفتاح التشفير',
        'الإزاحة k = ' + k + ' على أبجدية طولها ' + alphabet.length + ' حرف. كل حرف بيتحرك ' + k +
        ' خطوة لقدام، ولو خرج من آخر الأبجدية بيرجع من الأول (mod ' + alphabet.length + ').' +
        (alphabetKey === 'arabic' ? ' الحروف العربية بتتطبّع الأول: أ إ آ → ا، ى → ي، ة → ه، والتشكيل بيتشال، عشان نشتغل على 28 حرف أساسي.' : '')),
      S.table('جدول التحويل الكامل (أبجدية ' + alphabet.length + ' حرف)', ['الحرف الأصلي', 'رقمه', 'بعد الإزاحة'], rows),
      S.code('المعادلة', 'C = (P + k) mod ' + alphabet.length + '   |   P = (C − k) mod ' + alphabet.length,
        'نفس المعادلة للفك، بس بإزاحة سالبة.')
    ];
    return { output: output, steps: steps, key: k };
  }

  function decrypt(text, shift, alphabetKey) {
    var alphabet = ALPHABETS[alphabetKey || 'latin'].letters;
    var k = CL.mod(Number(shift) || 0, alphabet.length);
    var res = encrypt(text, CL.mod(-k, alphabet.length), alphabetKey);
    res.steps.unshift(S.text('الفك', 'بنفس الإزاحة بس في الاتجاه العكسي: −' + k + ' ≡ ' + CL.mod(-k, alphabet.length) + ' (mod ' + alphabet.length + ')'));
    res.key = k;
    return res;
  }

  function bruteForce(text, alphabetKey) {
    var alphabet = ALPHABETS[alphabetKey || 'latin'].letters;
    var out = [];
    for (var k = 1; k < alphabet.length; k++) {
      out.push({ shift: k, text: transform(text, CL.mod(-k, alphabet.length), alphabetKey) });
    }
    return out;
  }

  /* index of coincidence + letter frequencies, used by the attack panel */
  function analysis(text, alphabetKey) {
    var alphabet = ALPHABETS[alphabetKey || 'latin'].letters;
    var f = CL.letterFreq(text, alphabet);
    var rows = [], expected = [];
    for (var i = 0; i < alphabet.length; i++) {
      var letter = alphabet[i];
      var count = f.counts[letter];
      var pct = f.total ? (count / f.total) * 100 : 0;
      rows.push({ letter: letter, count: count, pct: pct });
      expected.push({ letter: letter, pct: 0 });
    }
    rows.sort(function (a, b) { return b.count - a.count; });
    return { rows: rows, total: f.total };
  }

  CL.caesar = {
    encrypt: encrypt,
    decrypt: decrypt,
    bruteForce: bruteForce,
    analysis: analysis,
    alphabets: ALPHABETS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.caesar;
})(typeof globalThis !== 'undefined' ? globalThis : this);
