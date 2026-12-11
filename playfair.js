/* ============================================================
   Playfair Cipher — digraph substitution on a 5x5 square (I/J merged)
   ============================================================ */
(function (root) {
  'use strict';
  var CL = root.CL;
  var S = CL.step;
  var ALPHA = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'; /* 25 letters, J merged into I */

  function buildSquare(key) {
    var used = {}, order = [], i, ch;
    var clean = CL.lettersOnly(key, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').replace(/J/g, 'I');
    for (i = 0; i < clean.length; i++) {
      ch = clean[i];
      if (!used[ch]) { used[ch] = true; order.push(ch); }
    }
    var filled = [];
    for (i = 0; i < ALPHA.length; i++) {
      if (!used[ALPHA[i]]) { used[ALPHA[i]] = true; order.push(ALPHA[i]); filled.push(ALPHA[i]); }
    }
    var square = [];
    for (var r = 0; r < 5; r++) square.push(order.slice(r * 5, r * 5 + 5));
    return { square: square, order: order, added: filled, keyLetters: CL.lettersOnly(key, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').replace(/J/g, 'I') };
  }

  function posOf(square, ch) {
    for (var r = 0; r < 5; r++)
      for (var c = 0; c < 5; c++)
        if (square[r][c] === ch) return { r: r, c: c };
    return null;
  }

  /* split into digraphs: same-letter pairs get a filler X (or Q), odd length padded */
  function prepare(text) {
    var letters = CL.lettersOnly(text, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').replace(/J/g, 'I');
    var out = [], notes = [], i = 0;
    while (i < letters.length) {
      var a = letters[i];
      var b = i + 1 < letters.length ? letters[i + 1] : '';
      if (!b) {
        out.push([a, 'X']);
        notes.push({ pair: a + 'X', rule: 'حرف لوحده في الآخر، فبنجيب معاه حشو X عشان الزوج يكمل.' });
        i += 1;
      } else if (a === b) {
        var filler = a === 'X' ? 'Q' : 'X';
        out.push([a, filler]);
        notes.push({ pair: a + filler, rule: 'حرفين متكررين (' + a + a + ')، فبنفصلهم بحشو ' + filler + '.' });
        i += 1;
      } else {
        out.push([a, b]);
        notes.push({ pair: a + b, rule: '' });
        i += 2;
      }
    }
    return { digraphs: out, notes: notes };
  }

  function convertPair(square, a, b, dir) {
    var pa = posOf(square, a), pb = posOf(square, b);
    if (pa.r === pb.r) {
      return {
        out: [square[pa.r][CL.mod(pa.c + dir, 5)], square[pb.r][CL.mod(pb.c + dir, 5)]],
        rule: 'نفس الصف: كل حرف بياخد اللي على يمينه (' + (dir === 1 ? 'تشفير' : 'فك') + ') ويلف من الآخر للأول.'
      };
    }
    if (pa.c === pb.c) {
      return {
        out: [square[CL.mod(pa.r + dir, 5)][pa.c], square[CL.mod(pb.r + dir, 5)][pb.c]],
        rule: 'نفس العمود: كل حرف بينزل خطوة تحت (' + (dir === 1 ? 'تشفير' : 'فك') + ').'
      };
    }
    return {
      out: [square[pa.r][pb.c], square[pb.r][pa.c]],
      rule: 'مستطيل: كل حرف بياخد الزاوية المقابلة في نفس صفه.'
    };
  }

  function run(text, key, dir) {
    var sq = buildSquare(key);
    var prep = prepare(text);
    var out = '', rows = [];
    for (var i = 0; i < prep.digraphs.length; i++) {
      var pair = prep.digraphs[i];
      var res = convertPair(sq.square, pair[0], pair[1], dir);
      out += res.out.join('');
      rows.push([pair.join(''), res.out.join(''), res.rule]);
    }
    var squareGrid = sq.square.map(function (row) { return row.slice(); });
    var steps = [
      S.text('بناء المربع 5×5',
        'بناخد حروف المفتاح من غير تكرار، بعد ما نحوّل J إلى I، وبعدين نكمل باقي الحروف الأبجدية بالترتيب. الناتج 25 حرف (J مدموج مع I).'),
      S.grid('مربع المفتاح', squareGrid, 'حروف المفتاح الأول، وبعدهم باقي الأبجدية: ' + sq.added.join(' ')),
      S.table('تجهيز النص لأزواج (Digraphs)', ['الزوج', 'ليه اتعمل كده'],
        prep.notes.map(function (n) { return [n.pair, n.rule || 'زوج عادي']; })),
      S.table('تنفيذ القواعد على كل زوج', ['الزوج', 'الناتج', 'القاعدة المطبقة'], rows)
    ];
    return { output: out, steps: steps, square: sq.square, digraphs: prep.digraphs };
  }

  CL.playfair = {
    encrypt: function (text, key) { return run(text, key, 1); },
    decrypt: function (text, key) { return run(text, key, -1); },
    buildSquare: buildSquare
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL.playfair;
})(typeof globalThis !== 'undefined' ? globalThis : this);
