/* ============================================================
   CipherLab — the lab pages: comparison, attacks, architecture,
   discussion guide. Each builder receives the shell helpers (H).
   ============================================================ */
(function () {
  'use strict';
  var P = {};
  var EN_FREQ = {
    A: 8.167, B: 1.492, C: 2.782, D: 4.253, E: 12.702, F: 2.228, G: 2.015,
    H: 6.094, I: 6.966, J: 0.153, K: 0.772, L: 4.025, M: 2.406, N: 6.749,
    O: 7.507, P: 1.929, Q: 0.095, R: 5.987, S: 6.327, T: 9.056, U: 2.758,
    V: 0.978, W: 2.360, X: 0.150, Y: 1.974, Z: 0.074
  };

  function freqItems(text) {
    var f = CL.letterFreq(text, CL.LATIN), out = [];
    for (var i = 0; i < CL.LATIN.length; i++) {
      var ch = CL.LATIN[i];
      out.push({ letter: ch, count: f.counts[ch] });
    }
    return out;
  }

  function chiSquared(text) {
    var f = CL.letterFreq(text, CL.LATIN), total = f.total || 1, score = 0;
    for (var i = 0; i < CL.LATIN.length; i++) {
      var ch = CL.LATIN[i];
      var expected = (EN_FREQ[ch] / 100) * total;
      var observed = f.counts[ch];
      score += Math.pow(observed - expected, 2) / expected;
    }
    return score;
  }

  function matMul(A, B, mod) {
    var n = A.length, out = [];
    for (var r = 0; r < n; r++) {
      out.push([]);
      for (var c = 0; c < n; c++) {
        var s = 0;
        for (var k = 0; k < n; k++) s += A[r][k] * B[k][c];
        out[r].push(CL.mod(s, mod));
      }
    }
    return out;
  }

  function gridText(m) { return m.map(function (r) { return r.join('  '); }).join(' | '); }

  /* ==================== comparison ==================== */
  P.comparison = function (H) {
    var t = H.t, L = H.L, el = H.el;
    var d = window.CONTENT.comparison[H.state.lang];
    var rsaKey = CL.rsa.generate(512);
    var KEYS = { caesar: 7, playfair: 'CIPHERLAB', hill: '3 3 2 5', des: '12345678', aes: 'Thats my Kung Fu', rsa: rsaKey };

    var text = H.ta('MARCO SAFWAT CYBER2', 'mono', 2);
    var tableBox = el('div');
    var barsBox = el('div');

    function runOne(id, value) {
      var t0 = CL.now(), out = '', err = null;
      try {
        if (id === 'caesar') out = CL.caesar.encrypt(value, KEYS.caesar).output;
        else if (id === 'playfair') out = CL.playfair.encrypt(value, KEYS.playfair).output;
        else if (id === 'hill') out = CL.hill.encrypt(value, KEYS.hill, 2).output;
        else if (id === 'des') out = CL.des.encrypt(value, KEYS.des, { trace: false }).output;
        else if (id === 'aes') out = CL.aes.encrypt(value, KEYS.aes, 16, { trace: false }).output;
        else if (id === 'rsa') out = CL.rsa.encrypt(value.slice(0, 40), KEYS.rsa).output;
        else if (id === 'hash') out = CL.hashing.sha256(value);
      } catch (e) { err = e.message; }
      var ms = CL.now() - t0;
      return { out: out, ms: ms, err: err };
    }

    function run() {
      var value = text.value || '';
      /* warm up the JIT so the first measured algorithm is not penalised */
      window.ALGOS.forEach(function (a) { runOne(a.id, value.slice(0, 8)); });
      var rows = [], bars = [];
      window.ALGOS.forEach(function (a) {
        var r = runOne(a.id, value);
        var keyLabel = a.id === 'caesar' ? String(KEYS.caesar)
          : a.id === 'rsa' ? 'n = ' + KEYS.rsa.n.toString().length + ' digits'
          : a.id === 'hash' ? '—' : String(KEYS[a.id]);
        rows.push([
          a.name,
          L(a.type),
          keyLabel,
          r.err ? '—' : UI.short(r.out, 34),
          r.err ? '—' : String(r.out.length),
          UI.ms(r.ms),
          L(a.statusLabel)
        ]);
        bars.push({ label: a.name, value: Math.max(0.05, r.ms), text: UI.ms(r.ms) });
      });
      UI.clear(tableBox);
      tableBox.appendChild(UI.table(
        [d.tableAlgo, d.tableType, d.tableKey, d.tableOut, d.tableSize, d.tableTime, d.tableStatus],
        rows,
        H.state.lang === 'ar' ? 'الخرج مختصر للعرض — الخرج الكامل في صفحة كل خوارزمية.' : 'Output truncated for display — full output on each algorithm page.'
      ));
      UI.clear(barsBox);
      barsBox.appendChild(UI.bars(bars));
    }

    var debounce = null;
    text.addEventListener('input', function () {
      clearTimeout(debounce);
      debounce = setTimeout(run, 320);
    });

    var node = el('div', null, [
      H.pageHead({
        num: '08',
        title: d.title,
        ar: d.arName,
        lede: d.lede,
        tags: [{ text: H.state.lang === 'ar' ? 'قياس حي' : 'Measured live', cls: 'info' }]
      }),
      H.panel(d.inputLabel, null, [
        text,
        el('div', { class: 'btn-row', style: 'margin-top:12px' }, [H.btn(d.run, 'primary', run)]),
        el('div', { class: 'spacer' }),
        tableBox,
        el('p', { class: 'small dim', style: 'margin:10px 0 0', text: H.state.lang === 'ar'
          ? 'طول الخرج بالحروف — DES و AES و RSA خرجهم Hex، فكل بايت = حرفين.'
          : 'Output length in characters — DES, AES and RSA output hex, so one byte is two characters.' })
      ]),
      el('h2', { class: 'section-title', text: d.speedTitle }),
      H.panel(H.state.lang === 'ar' ? 'وقت التشفير' : 'Encryption time', null, [barsBox, el('div', { class: 'small dim', style: 'margin-top:10px', text: d.speedSub })]),
      el('h2', { class: 'section-title', text: H.state.lang === 'ar' ? 'قراءة الأرقام' : 'Reading the numbers' }),
      H.cards(d.notes, 3)
    ]);
    setTimeout(run, 0);
    return node;
  };

  /* ==================== attacks ==================== */
  P.attack = function (H) {
    var t = H.t, el = H.el, ar = H.state.lang === 'ar';
    var d = window.CONTENT.attack[H.state.lang];

    /* attack rows: icon + name, the working demo opens underneath */
    var ATK_ICONS = {
      key: '<circle cx="7.5" cy="7.5" r="3.6"/><path d="M10.2 10.2l7 7M14.4 14.4l2.2 2.2"/>',
      bars: '<path d="M4 19V12M9.3 19V5M14.6 19v-9M20 19V8"/>',
      grid: '<rect x="4" y="4" width="6.4" height="6.4" rx="1"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1"/>',
      lock: '<rect x="4.5" y="10" width="15" height="9.5" rx="2"/><path d="M8.2 10V7.2a3.8 3.8 0 017.6 0V10"/>',
      scale: '<path d="M3 13h18M6.5 13v-3M11 13V9.6M15.5 13v-3M20 13V9.6"/>',
      hash: '<path d="M9.4 3.5L7.4 20.5M16.6 3.5l-2 17M4 9h16M3 15h16"/>'
    };
    function atkRow(icon, title, kids) {
      var head = el('button', { class: 'atk-head', type: 'button' }, [
        el('span', { class: 'atk-ico', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + ATK_ICONS[icon] + '</svg>' }),
        el('span', { class: 'atk-name', text: title }),
        el('span', { class: 'atk-mark', text: '+' })
      ]);
      var row = el('div', { class: 'atk' }, [
        head,
        el('div', { class: 'atk-body' }, [el('div', { class: 'atk-inner' }, kids)])
      ]);
      head.addEventListener('click', function () { row.classList.toggle('open'); });
      return row;
    }

    /* ---- 1. Caesar brute force ---- */
    var caesarPlain = 'THE SECRET MESSAGE IS HIDDEN IN THE GARDEN BEHIND THE OLD STONE WALL';
    var caesarCipher = CL.caesar.encrypt(caesarPlain, 7).output;
    var cText = H.ta(caesarCipher, 'mono', 2);
    var cResult = el('div');
    var cTable = el('div');
    var cChart = el('div');

    function breakCaesar() {
      var value = cText.value;
      var rows = [], best = null, bestScore = Infinity;
      for (var k = 1; k < 26; k++) {
        var guess = CL.caesar.decrypt(value, k).output;
        var score = chiSquared(guess);
        if (score < bestScore) { bestScore = score; best = { k: k, text: guess }; }
        rows.push([String(k), UI.short(guess, 56), score.toFixed(1)]);
      }
      UI.clear(cResult);
      cResult.appendChild(el('div', { class: 'callout ok' }, [
        el('strong', { text: d.caesarGuess + ': ' + d.caesarShift + ' ' + best.k }),
        el('p', { text: best.text })
      ]));
      UI.clear(cTable);
      cTable.appendChild(UI.table([d.caesarShift, d.caesarGuess, d.caesarScore],
        rows.map(function (r) { return [r[0] + (r[0] === String(best.k) ? ' ★' : ''), r[1], r[2]]; })));
      UI.clear(cChart);
      cChart.appendChild(UI.freqChart(freqItems(value), { note: ar ? 'أعلى عمود = أشهر حرف في النص المشفّر' : 'Tallest bar = most common ciphertext letter' }));
    }
    cText.addEventListener('input', breakCaesar);

    var caesarSection = atkRow('key', d.caesarTitle, [
      H.field(d.caesarCipher, cText),
      el('div', { class: 'btn-row', style: 'margin-bottom:14px' }, [H.btn(d.caesarBtn, 'primary', breakCaesar)]),
      cResult,
      el('div', { class: 'spacer' }),
      cChart,
      el('div', { class: 'spacer' }),
      cTable
    ]);

    /* ---- 2. Playfair frequencies ---- */
    var pfPlain = 'THE PLAYFAIR CIPHER WAS USED BY BRITISH FORCES IN THE FIRST WORLD WAR AND IT REPLACED THE MONOALPHABETIC SUBSTITUTION BECAUSE IT HIDES THE FREQUENCY OF SINGLE LETTERS IN THE MESSAGE';
    var pfText = H.ta(pfPlain, '', 3);
    var pfCharts = el('div');
    function comparePlayfair() {
      var enc = CL.playfair.encrypt(pfText.value, 'CIPHERLAB').output;
      UI.clear(pfCharts);
      var plainItems = freqItems(pfText.value);
      var cipherItems = freqItems(enc);
      var plainTop = plainItems.slice().sort(function (a, b) { return b.count - a.count; })[0];
      var cipherTop = cipherItems.slice().sort(function (a, b) { return b.count - a.count; })[0];
      pfCharts.appendChild(el('div', { class: 'grid-2' }, [
        el('div', { class: 'card' }, [
          el('h4', { text: d.playfairPlainFreq }),
          UI.freqChart(plainItems, { note: (ar ? 'الأشهر: ' : 'Top: ') + plainTop.letter + ' (' + plainTop.count + ')' })
        ]),
        el('div', { class: 'card' }, [
          el('h4', { text: d.playfairCipherFreq }),
          UI.freqChart(cipherItems, { note: (ar ? 'الأشهر: ' : 'Top: ') + cipherTop.letter + ' (' + cipherTop.count + ')' })
        ])
      ]));
      pfCharts.appendChild(el('div', { class: 'spacer' }));
      pfCharts.appendChild(el('div', { class: 'callout warn' }, [
        el('strong', { text: ar ? 'الفرق' : 'The difference' }),
      ]));
    }
    pfText.addEventListener('input', function () { clearTimeout(pfText._t); pfText._t = setTimeout(comparePlayfair, 350); });

    var playfairSection = atkRow('bars', d.playfairTitle, [
      H.field(d.playfairPlain, pfText),
      el('div', { class: 'btn-row', style: 'margin-bottom:14px' }, [H.btn(d.playfairBtn, 'primary', comparePlayfair)]),
      pfCharts
    ]);

    /* ---- 3. Hill known-plaintext ---- */
    var hillPlain = H.inp('HELPME', 'mono');
    var hillCipher = H.inp('HIATWS', 'mono');
    var hillOut = el('div');
    function recoverHill() {
      var p = CL.lettersOnly(hillPlain.value, CL.LATIN);
      var c = CL.lettersOnly(hillCipher.value, CL.LATIN);
      UI.clear(hillOut);
      if (p.length < 4 || c.length < 4) {
        hillOut.appendChild(el('div', { class: 'callout bad' }, [el('p', { text: ar ? 'محتاج 4 حروف على الأقل في كل خانة (بلوكين).' : 'Need at least 4 letters in each field (two blocks).' })]));
        return;
      }
      var b1 = [p.charCodeAt(0) - 65, p.charCodeAt(1) - 65];
      var b2 = [p.charCodeAt(2) - 65, p.charCodeAt(3) - 65];
      var Pm = [[b1[0], b2[0]], [b1[1], b2[1]]];
      var c1 = [c.charCodeAt(0) - 65, c.charCodeAt(1) - 65];
      var c2 = [c.charCodeAt(2) - 65, c.charCodeAt(3) - 65];
      var Cm = [[c1[0], c2[0]], [c1[1], c2[1]]];
      var inv = CL.hill.inverseMatrix(Pm, 26);
      if (!inv) {
        hillOut.appendChild(el('div', { class: 'callout bad' }, [
          el('strong', { text: ar ? 'مش قابلة للحل' : 'Not solvable' }),
          el('p', { text: ar ? 'مصفوفة النص الأصلي ملهاش معكوس mod 26 (محددها مش أولي مع 26)، فجرّب حروف تانية.' : 'The plaintext matrix has no inverse mod 26, so try different letters.' })
        ]));
        return;
      }
      var K = matMul(Cm, inv.inverse, 26);
      hillOut.appendChild(el('div', { class: 'grid-2' }, [
        el('div', { class: 'card' }, [
          el('h4', { text: d.hillRecovered }),
          el('div', { class: 'mono', style: 'font-size:15px', text: gridText(K) })
        ]),
        el('div', { class: 'card' }, [
          el('h4', { text: d.hillOriginal }),
          el('div', { class: 'mono', style: 'font-size:15px', text: '3  3 | 2  5' })
        ])
      ]));
      var match = K[0][0] === 3 && K[0][1] === 3 && K[1][0] === 2 && K[1][1] === 5;
      hillOut.appendChild(el('div', { class: 'spacer' }));
      hillOut.appendChild(el('div', { class: 'callout ' + (match ? 'ok' : 'warn') }, [
        el('p', { text: match ? d.hillMatch : (ar ? 'المفتاح المسترجع مختلف — تأكد إن البلوكات متقابلة بالترتيب.' : 'Recovered key differs — check that the blocks line up.') })
      ]));
    }

    var hillSection = atkRow('grid', d.hillTitle, [
      el('div', { class: 'grid-2' }, [
        H.field(d.hillPlain, hillPlain),
        H.field(d.hillCipher, hillCipher)
      ]),
      el('div', { class: 'btn-row', style: 'margin-bottom:14px' }, [H.btn(d.hillBtn, 'primary', recoverHill)]),
      hillOut
    ]);

    /* ---- 4. RSA factoring ---- */
    var smallKey = CL.rsa.fromPQ(1009n, 1013n, 65537n);
    var rsaOut = el('div');
    function breakRsa() {
      var t0 = CL.now();
      var fac = CL.rsa.factorSmall(smallKey.n);
      var ms = CL.now() - t0;
      var enc = CL.rsa.encrypt('HI', smallKey);
      var recoveredD = CL.bmodInverse(smallKey.e, (fac.p - 1n) * (fac.q - 1n));
      var broken = CL.rsa.decrypt(enc.output, { n: fac.p * fac.q, e: smallKey.e, d: recoveredD });
      UI.clear(rsaOut);
      rsaOut.appendChild(UI.kv([
        [d.rsaN, smallKey.n.toString()],
        [d.rsaFactor, 'p = ' + fac.p + '   ,   q = ' + fac.q],
        [d.rsaRecoveredD, recoveredD.toString()],
        [d.rsaMessage, enc.output],
        [d.rsaDecrypted, broken.output],
        [d.rsaTime, ms.toFixed(2) + ' ms  (' + fac.attempts + (ar ? ' قسمة)' : ' divisions)')]
      ]));
    }

    var rsaSection = atkRow('lock', d.rsaTitle, [
      el('div', { class: 'btn-row', style: 'margin-bottom:14px' }, [H.btn(d.rsaBtn, 'primary', breakRsa)]),
      rsaOut
    ]);

    /* ---- 5. key space ---- */
    function keyspaceRows() {
      var perSecond = 1e18;
      var rows = [
        ['Caesar', '25', '4.6', 25],
        ['Playfair', '25! ≈ 1.55×10²⁵', '83.4', 1.5511210043330986e25],
        ['Hill (2×2)', '≈ 1.6×10⁵', '17', 157248],
        ['DES', '2⁵⁶ ≈ 7.2×10¹⁶', '56', Math.pow(2, 56)],
        ['AES-128', '2¹²⁸ ≈ 3.4×10³⁸', '128', Math.pow(2, 128)],
        ['AES-256', '2²⁵⁶ ≈ 1.2×10⁷⁷', '256', Math.pow(2, 256)]
      ].map(function (r) {
        return [r[0], r[1], r[2], UI.duration(r[3] / perSecond)];
      });
      rows.push(['RSA-2048', ar ? 'لا يوجد بحث شامل — التعقيد في تحليل n' : 'No exhaustive search — cost is factoring n', '≈ 110', ar ? 'غير عملي' : 'Not practical']);
      return rows;
    }

    var keyspaceSection = atkRow('scale', d.keyspaceTitle, [
      UI.table([d.keyspaceAlgo, d.keyspaceSize, d.keyspaceBits, d.keyspaceTime], keyspaceRows())
    ]);

    /* ---- 6. hash avalanche ---- */
    var hashText = H.ta('The exam is on Tuesday.', '', 2);
    var hashOut = el('div');
    function diffHex(a, b) {
      var wrap = el('div', { class: 'mono', style: 'font-size:12px;word-break:break-all;direction:ltr;text-align:left;line-height:1.9' });
      for (var i = 0; i < a.length; i++) {
        wrap.appendChild(el('span', {
          style: a[i] === b[i] ? 'color:var(--muted)' : 'color:var(--red);font-weight:700',
          text: a[i]
        }));
      }
      return wrap;
    }
    function avalanche() {
      var res = CL.hashing.avalanche(hashText.value || 'x', 3);
      UI.clear(hashOut);
      hashOut.appendChild(el('div', { class: 'field' }, [
        el('label', { text: d.hashOriginal }),
        el('div', { class: 'out', text: res.original })
      ]));
      hashOut.appendChild(el('div', { class: 'field' }, [
        el('label', { text: d.hashChanged }),
        el('div', { class: 'out err', text: res.flipped })
      ]));
      hashOut.appendChild(diffHex(res.original, res.flipped));
      hashOut.appendChild(el('div', { class: 'spacer' }));
      hashOut.appendChild(el('div', { class: 'callout ok' }, [
        el('strong', { text: res.changedBits + ' / ' + res.totalBits + ' ' + d.hashChangedBits + ' — ' + res.percent.toFixed(1) + '%' }),
      ]));
    }

    var hashSection = atkRow('hash', d.hashTitle, [
      H.field(ar ? 'الرسالة' : 'Message', hashText),
      el('div', { class: 'btn-row', style: 'margin-bottom:14px' }, [H.btn(d.hashBtn, 'primary', avalanche)]),
      hashOut
    ]);

    var node = el('div', null, [
      H.pageHead({
        num: '09',
        title: d.title,
        ar: d.arName,
        lede: d.lede,
        tags: [
          { text: ar ? 'هجمات شغالة فعلاً' : 'Attacks that run', cls: 'bad' },
          { text: ar ? 'مقارنة قديم/حديث' : 'Old vs modern', cls: 'info' }
        ]
      }),
      caesarSection,
      playfairSection,
      hillSection,
      rsaSection,
      keyspaceSection,
      hashSection
    ]);
    setTimeout(function () { breakCaesar(); comparePlayfair(); recoverHill(); breakRsa(); avalanche(); }, 0);
    return node;
  };

  /* ==================== architecture ==================== */
  P.architecture = function (H) {
    var el = H.el, ar = H.state.lang === 'ar';
    var d = window.CONTENT.architecture[H.state.lang];

    var tree = [
      'cipherlab/',
      '├── index.html      ' + (ar ? 'الواجهة والهيكل' : 'markup and shell'),
      '├── style.css       ' + (ar ? 'التصميم والثيمين' : 'design, two themes'),
      '├── core.js         ' + (ar ? 'الرياضيات والترميز' : 'maths and encoding'),
      '├── caesar.js       ' + (ar ? 'شيفرة قيصر' : 'Caesar'),
      '├── playfair.js     ' + (ar ? 'شيفرة بلايفير' : 'Playfair'),
      '├── hill.js         ' + (ar ? 'شيفرة هيل' : 'Hill'),
      '├── des.js          ' + (ar ? 'DES كاملة' : 'full DES'),
      '├── aes.js          ' + (ar ? 'AES كاملة' : 'full AES'),
      '├── rsa.js          ' + (ar ? 'RSA وتوليد المفاتيح' : 'RSA and key generation'),
      '├── hashing.js      ' + (ar ? 'SHA-256' : 'SHA-256'),
      '├── algos.js        ' + (ar ? 'بيانات الخوارزميات' : 'algorithm metadata'),
      '├── content.js      ' + (ar ? 'نصوص الصفحات (عربي/إنجليزي)' : 'page copy, both languages'),
      '├── ui.js           ' + (ar ? 'مكوّنات العرض' : 'render helpers'),
      '├── app.js          ' + (ar ? 'التوجيه وصفحات الخوارزميات' : 'routing and algorithm pages'),
      '├── pages.js        ' + (ar ? 'المقارنة والهجوم والمناقشة' : 'comparison, attacks, guide'),
      '├── tests.js        ' + (ar ? 'اختبارات Test Vectors' : 'test vectors (node tests.js)'),
      '└── README.md'
    ].join('\n');

    var vectors = [
      ['Caesar', 'HELLO, shift 3', 'KHOOR', 'PASS'],
      ['Playfair', 'hide the gold in the tree stump / PLAYFAIR EXAMPLE', 'BMODZBXDNABEKUDMUIXMMOUVIF', 'PASS'],
      ['Hill', 'ACT / 6 24 1 13 16 10 20 17 15', 'POH', 'PASS'],
      ['DES', '0123456789ABCDEF / 133457799BBCDFF1', '85E813540F0AB405', 'PASS'],
      ['AES-128', '00112233…EEFF / 000102…0F (FIPS-197 C.1)', '69C4E0D86A7B0430D8CDB78070B4C55A', 'PASS'],
      ['RSA', 'm=65, p=61 q=53 e=17', 'c=2790 → 65', 'PASS'],
      ['SHA-256', '"abc"', 'ba7816bf8f01cfea414140de5dae2223…', 'PASS']
    ];

    var sample = new Array(10001).join('a');
    function measure(fn) { var t0 = CL.now(); fn(); return CL.now() - t0; }
    var perf = [
      ['Caesar', measure(function () { CL.caesar.encrypt(sample, 7); })],
      ['Playfair', measure(function () { CL.playfair.encrypt(sample, 'KEY'); })],
      ['Hill', measure(function () { CL.hill.encrypt(sample, '3 3 2 5', 2); })],
      ['DES', measure(function () { CL.des.encrypt(sample, '12345678'); })],
      ['AES-128', measure(function () { CL.aes.encrypt(sample, 'Thats my Kung Fu'); })],
      ['SHA-256', measure(function () { CL.hashing.sha256(sample); })]
    ].sort(function (a, b) { return a[1] - b[1]; });

    var node = el('div', null, [
      H.pageHead({
        num: '10',
        title: d.title,
        ar: d.arName,
        lede: d.lede,
        tags: [{ text: ar ? 'بدون مكتبات' : 'No libraries', cls: 'info' }]
      }),
      el('h2', { class: 'section-title', text: d.stackTitle }),
      H.cards(d.stack, 2),
      el('h2', { class: 'section-title', text: d.filesTitle }),
      H.panel(d.filesTitle, null, [
        el('div', { class: 'file-tree', text: tree }),
        el('p', { class: 'small dim', style: 'margin:10px 0 0', text: d.filesNote })
      ]),
      el('h2', { class: 'section-title', text: d.vectorsTitle }),
      H.panel(d.vectorsTitle, null, [
        el('p', { class: 'small muted', html: d.vectorsSub }),
        el('div', { class: 'spacer' }),
        UI.table([d.vecAlgo, d.vecInput, d.vecExpected, d.vecResult], vectors)
      ]),
      el('h2', { class: 'section-title', text: d.perfTitle }),
      H.panel(d.perfTitle, null, [
        el('p', { class: 'small muted', text: d.perfSub }),
        el('div', { class: 'spacer' }),
        UI.bars(perf.map(function (p) { return { label: p[0], value: Math.max(0.1, p[1]), text: UI.ms(p[1]) }; })),
        el('p', { class: 'small dim', style: 'margin-top:10px', text: d.perfNote })
      ]),
      el('h2', { class: 'section-title', text: d.deployTitle }),
      H.panel(d.deployTitle, null, [
        el('p', { class: 'small muted', text: d.deploySub }),
        el('div', { class: 'spacer' }),
        H.cards(d.deploy, 2)
      ]),
      el('h2', { class: 'section-title', text: d.addTitle }),
      H.panel(d.addTitle, null, [
        el('ul', { class: 'clean' }, d.add.map(function (s) { return el('li', { html: s }); }))
      ])
    ]);
    return node;
  };

  /* ==================== discussion ==================== */
  P.discussion = function (H) {
    var el = H.el, ar = H.state.lang === 'ar';
    var d = window.CONTENT.discussion[H.state.lang];

    var perAlgo = el('div', { class: 'grid-2' }, window.ALGOS.map(function (a) {
      return el('div', { class: 'card' }, [
        el('div', { class: 'kicker', text: a.num + ' · ' + a.name }),
        el('p', { style: 'color:var(--text);margin-top:6px', text: H.L(a.memorize) }),
        el('a', { href: '#/' + a.id, class: 'small', style: 'color:var(--cyan);text-decoration:none', text: ar ? 'افتح الصفحة ←' : 'Open the page →' })
      ]);
    }));

    var node = el('div', null, [
      H.pageHead({
        num: '11',
        title: d.title,
        ar: d.arName,
        lede: d.lede,
        tags: [{ text: ar ? 'ورقة تحضير' : 'Prep sheet', cls: 'info' }]
      }),
      el('h2', { class: 'section-title', text: d.generalTitle }),
      el('div', { class: 'qa' }, d.general.map(function (q) {
        return el('div', { class: 'q' }, [
          el('div', { class: 'ask', text: q.q }),
          el('div', { class: 'ans', text: q.a })
        ]);
      })),
      el('h2', { class: 'section-title', text: d.perAlgoTitle }),
      el('p', { class: 'muted small', text: d.perAlgoSub }),
      el('div', { class: 'spacer' }),
      perAlgo,
      el('h2', { class: 'section-title', text: d.teamTitle }),
      el('p', { class: 'muted small', text: d.teamSub }),
      el('div', { class: 'spacer' }),
      el('div', { class: 'team-cards' }, [H.cards((window.TEAM || []).map(function (m) {
        return { h: m.name, p: (m.number ? m.number + ' · ' : '') + m.role };
      }), 2)]),
      el('h2', { class: 'section-title', text: d.demoTitle }),
      H.panel(null, null, [
        el('ol', { class: 'clean' }, d.demo.map(function (s) { return el('li', { text: s }); }))
      ]),
      el('h2', { class: 'section-title', text: d.tipsTitle }),
      H.panel(null, null, [
        el('ul', { class: 'clean' }, d.tips.map(function (s) { return el('li', { text: s }); }))
      ])
    ]);
    return node;
  };

  window.PAGE_BUILDERS = P;
})();
