/* ============================================================
   CipherLab — application shell, routing, algorithm pages
   ============================================================ */
(function () {
  'use strict';
  var C = window.CONTENT, A = window.ALGOS, el = UI.el;

  var state = { lang: 'ar', theme: 'dark', route: 'home', timers: [] };

  /* Arabic frame, English substance (Marco, 11 Dec): the chrome stays Arabic,
     every piece of course material reads in English. */
  (function contentLang() {
    ['comparison', 'attack', 'architecture', 'discussion'].forEach(function (s) {
      var sec = C[s];
      if (!sec || !sec.ar || !sec.en) return;
      Object.keys(sec.en).forEach(function (k) {
        if (k === 'title') return;
        sec.ar[k] = sec.en[k];
      });
    });
    A.forEach(function (a) {
      ['type', 'keyspace', 'statusLabel', 'lede', 'tags', 'theory', 'defence', 'memorize']
        .forEach(function (k) {
          if (a[k] && typeof a[k] === 'object' && a[k].en !== undefined) a[k].ar = a[k].en;
        });
    });
  })();

  function t(k) { var d = C.ui[state.lang]; return (d && d[k] !== undefined) ? d[k] : k; }
  function L(o) {
    if (o === null || o === undefined) return '';
    if (typeof o === 'string') return o;
    return o[state.lang] !== undefined ? o[state.lang] : o.ar;
  }
  function txt(o) { return L(o); }

  /* ---------------- shared builders ---------------- */

  function panel(title, hint, children, extraClass) {
    var kids = [];
    if (title) kids.push(UI.el('h3', null, [title]));
    return UI.el('div', { class: 'lab-block' + (extraClass ? ' ' + extraClass : '') }, kids.concat(children || []));
  }

  function field(label, input, help, cls) {
    var kids = [UI.el('label', { text: label }), input];
    if (help) kids.push(UI.el('div', { class: 'help', text: help }));
    return UI.el('div', { class: 'field' + (cls ? ' ' + cls : '') }, kids);
  }

  function outBox(labelText) {
    var out = UI.el('div', { class: 'out empty', text: t('emptyOut') });
    var copyBtn = UI.el('button', { class: 'btn plain tiny', type: 'button', text: t('copy') });
    var head = UI.el('div', { class: 'result-head' }, [UI.el('label', { class: 'lbl', text: labelText || t('output') }), copyBtn]);
    var node = UI.el('div', { class: 'result' }, [head, out]);
    var api = {
      node: node,
      out: out,
      value: '',
      set: function (v) {
        api.value = v;
        out.textContent = v;
        out.className = 'out';
        copyBtn.style.display = '';
      },
      error: function (msg) {
        api.value = '';
        out.textContent = msg;
        out.className = 'out err';
        copyBtn.style.display = 'none';
      },
      clear: function () {
        api.value = '';
        out.textContent = t('emptyOut');
        out.className = 'out empty';
      }
    };
    copyBtn.addEventListener('click', function () {
      if (api.value) UI.copy(api.value, t('copied'));
    });
    return api;
  }

  function seg(options, current, onChange) {
    var wrap = UI.el('div', { class: 'seg' });
    options.forEach(function (o) {
      var b = UI.el('button', {
        type: 'button',
        class: o.value === current ? 'on' : '',
        text: o.label
      });
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(wrap.children, function (c) { c.className = ''; });
        b.className = 'on';
        onChange(o.value);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function ta(value, cls, rows) {
    var node = UI.el('textarea', { class: cls || '', rows: rows || 3 });
    node.value = value;
    return node;
  }

  function inp(value, cls, type) {
    var node = UI.el('input', { type: type || 'text', class: cls || '' });
    node.value = value;
    return node;
  }

  function btn(label, cls, onclick) {
    var b = UI.el('button', { class: 'btn ' + (cls || ''), type: 'button', text: label });
    if (onclick) b.addEventListener('click', onclick);
    return b;
  }

  function pageHead(opts) {
    return UI.el('div', null, [
      UI.el('div', { class: 'crumbs' }, [UI.el('a', { href: '#/home', text: t('allAlgos') })]),
      UI.el('h1', { class: 'title' }, [
        UI.el('span', { text: opts.title }),
        opts.ar ? UI.el('span', { class: 'en', text: opts.ar }) : null
      ]),
      UI.el('p', { class: 'lede', text: opts.lede })
    ]);
  }

  function cards(items, cols) {
    return UI.el('div', { class: 'cards' }, items.map(function (it) {
      return UI.el('div', { class: 'card' }, [
        it.kicker ? UI.el('div', { class: 'small dim', text: it.kicker }) : null,
        UI.el('h4', { text: it.h }),
        UI.el('p', { text: it.p })
      ]);
    }));
  }

  /* ---------------- routes ---------------- */

  var ROUTES = [
    { id: 'home', group: 'main' },
    { id: 'comparison', group: 'lab' },
    { id: 'attack', group: 'lab' },
    { id: 'architecture', group: 'project' },
    { id: 'discussion', group: 'project' }
  ];

  function routeLabel(id) {
    var map = {
      home: 'home', comparison: 'comparison', attack: 'attack',
      architecture: 'architecture', discussion: 'discussion'
    };
    return t(map[id] || id);
  }

  function buildChrome() {
    var topnav = document.getElementById('topnav');
    UI.clear(topnav);
    [['home', ''], ['comparison', 'opt'], ['attack', 'opt'], ['discussion', 'opt']].forEach(function (p) {
      topnav.appendChild(UI.el('a', { href: '#/' + p[0], class: p[1], text: routeLabel(p[0]), 'data-route': p[0] }));
    });
    var bs = document.getElementById('brand-sub');
    if (bs) bs.textContent = t('brandSub');
    document.getElementById('lang-toggle').textContent = t('lang');
    var fn = document.getElementById('footer-note');
    if (fn) fn.textContent = t('footerNote');
    var fm = document.getElementById('footer-meta');
    if (fm) fm.textContent = t('course');
  }

  function navLink(id, num, label, sub) {
    return UI.el('a', { class: 'nav-item', href: '#/' + id, 'data-route': id }, [
      num ? UI.el('span', { class: 'nav-num', text: num }) : null,
      UI.el('span', { text: label }),
      sub ? UI.el('span', { class: 'nav-ar', text: sub }) : null
    ]);
  }

  function markActive(id) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-route]'), function (n) {
      n.classList.toggle('active', n.getAttribute('data-route') === id);
    });
  }

  /* ---------------- algorithm page ---------------- */

  function algoPage(algo) {
    var traceBox = UI.el('div', { class: 'trace' });
    var ctl = CONTROLS[algo.controls](algo, traceBox);
    var ar = state.lang === 'ar';

    var rail = UI.el('aside', { class: 'rail' }, [
      UI.el('h1', { text: algo.name }),
      UI.el('div', { class: 'en', text: algo.type.en }),
      UI.el('p', { class: 'desc', text: L(algo.lede) }),
      UI.el('dl', { class: 'meta' }, [
        UI.el('dt', { text: ar ? 'النوع' : 'Type' }),
        UI.el('dd', { text: L(algo.type) }),
        UI.el('dt', { text: ar ? 'المفتاح' : 'Key' }),
        UI.el('dd', { text: L(algo.keyspace) }),
        UI.el('dt', { text: ar ? 'الحالة' : 'Status' }),
        UI.el('dd', { text: L(algo.statusLabel) }),
        UI.el('dt', { text: ar ? 'السنة' : 'Year' }),
        UI.el('dd', { text: algo.era })
      ]),
      UI.el('div', { class: 'quote' }, [
        UI.el('span', { class: 'k', text: ar ? 'السطر اللي تحفظه' : 'One line to keep' }),
        UI.el('span', { text: L(algo.memorize) })
      ])
    ]);

    var depth = UI.el('div', { style: 'margin-top:34px' }, [
      UI.el('details', { class: 'block' }, [
        UI.el('summary', { text: t('trace') }),
        UI.el('div', { class: 'inner' }, [traceBox])
      ]),
      UI.el('details', { class: 'block' }, [
        UI.el('summary', { text: t('theory') }),
        UI.el('div', { class: 'inner' }, [cards(L(algo.theory), 2)])
      ]),
      UI.el('details', { class: 'block' }, [
        UI.el('summary', { text: t('defend') }),
        UI.el('div', { class: 'inner' }, [
          UI.el('div', { class: 'qa' }, L(algo.defence).map(function (q) {
            return UI.el('div', { class: 'q' }, [
              UI.el('div', { class: 'ask', text: q.q }),
              UI.el('div', { class: 'ans', text: q.a })
            ]);
          }))
        ])
      ])
    ]);

    var node = UI.el('div', null, [
      UI.el('div', { class: 'crumbs' }, [UI.el('a', { href: '#/home', text: t('allAlgos') })]),
      UI.el('div', { class: 'lab' }, [rail, UI.el('div', { class: 'main' }, [ctl.node, depth])])
    ]);
    setTimeout(function () { if (ctl.autorun) ctl.autorun(); }, 0);
    return node;
  }

  /* ---------------- per-algorithm controls ---------------- */

  function twoButtons(onRun) {
    return UI.el('div', { class: 'btn-row' }, [
      btn(t('encrypt'), 'primary', function () { onRun(1); }),
      btn(t('decrypt'), '', function () { onRun(-1); })
    ]);
  }

  function swapButton(inputEl, outApi) {
    var b = btn('⇄', 'small icon', function () {
      if (!outApi.value) return;
      inputEl.value = outApi.value;
      inputEl.dispatchEvent(new Event('input'));
    });
    b.title = state.lang === 'ar' ? 'استخدم الخرج كمدخل' : 'Use output as input';
    return b;
  }

  var CONTROLS = {

    caesar: function (algo, traceBox) {
      var text = ta('THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG', 'mono', 3);
      var shift = 3;
      var num = inp('3', 'mono', 'number');
      num.min = 1; num.max = 25;
      var range = UI.el('input', { type: 'range', min: 1, max: 25, value: 3 });
      var alpha = 'latin';
      var out = outBox();

      function sync(v) {
        shift = Math.max(1, Math.min(25, Number(v) || 1));
        num.value = shift; range.value = shift;
      }
      num.addEventListener('input', function () { sync(num.value); run(1); });
      range.addEventListener('input', function () { sync(range.value); run(1); });
      text.addEventListener('input', function () { run(1); });

      function run(dir) {
        var value = text.value;
        if (!value.trim()) return out.error(t('errEmpty'));
        var res = dir === 1
          ? CL.caesar.encrypt(value, shift, alpha)
          : CL.caesar.decrypt(value, shift, alpha);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
      }

      var alphaSeg = seg([{ value: 'latin', label: 'A–Z' }, { value: 'arabic', label: 'عربي ٢٨' }], alpha, function (v) {
        alpha = v; run(1);
      });

      var node = UI.el('div', null, [
        field(t('plaintext'), text),
        UI.el('div', { class: 'row-inline' }, [
          field(state.lang === 'ar' ? 'الإزاحة (المفتاح)' : 'Shift (key)', num, '1 – 25', 'narrow'),
          UI.el('div', { class: 'field' }, [UI.el('label', { text: state.lang === 'ar' ? 'الأبجدية' : 'Alphabet' }), alphaSeg])
        ]),
        twoButtons(run),
        out.node
      ]);
      return { node: node, autorun: function () { run(1); } };
    },

    playfair: function (algo, traceBox) {
      var text = ta('HIDE THE GOLD IN THE TREE STUMP', 'mono', 3);
      var key = inp('PLAYFAIR EXAMPLE', 'mono');
      var out = outBox();
      text.addEventListener('input', function () { run(1); });
      key.addEventListener('input', function () { run(1); });

      function run(dir) {
        if (!text.value.trim()) return out.error(t('errEmpty'));
        var res = dir === 1
          ? CL.playfair.encrypt(text.value, key.value)
          : CL.playfair.decrypt(text.value, key.value);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
      }

      var node = UI.el('div', null, [
        field(t('plaintext'), text, state.lang === 'ar' ? 'الحروف بس هي اللي بتتشفّر، والمسافات بتتشال.' : 'Only letters are encrypted; spaces are dropped.'),
        field(t('key'), key, state.lang === 'ar' ? 'كلمة أو جملة — J بتتحول لـ I' : 'A word or phrase — J becomes I'),
        twoButtons(run),
        out.node
      ]);
      return { node: node, autorun: function () { run(1); } };
    },

    hill: function (algo, traceBox) {
      var text = ta('CRYPTO LAB', 'mono', 2);
      var size = 2;
      var key = inp('3 3 2 5', 'mono');
      var out = outBox();
      text.addEventListener('input', function () { run(1); });
      key.addEventListener('input', function () { run(1); });

      function run(dir) {
        if (!text.value.trim()) return out.error(t('errEmpty'));
        var res = dir === 1
          ? CL.hill.encrypt(text.value, key.value, size)
          : CL.hill.decrypt(text.value, key.value, size);
        if (res.error) return out.error(res.error);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
      }

      var sizeSeg = seg([{ value: 2, label: '2 × 2' }, { value: 3, label: '3 × 3' }], 2, function (v) {
        size = v;
        key.value = v === 2 ? '3 3 2 5' : '6 24 1 13 16 10 20 17 15';
        run(1);
      });

      var node = UI.el('div', null, [
        field(t('plaintext'), text),
        UI.el('div', { class: 'row-inline' }, [
          field(state.lang === 'ar' ? 'حجم المصفوفة' : 'Matrix size', sizeSeg),
          field(t('key'), key, state.lang === 'ar' ? 'أرقام المصفوفة سطر سطر' : 'Matrix numbers, row by row')
        ]),
        twoButtons(run),
        out.node
      ]);
      return { node: node, autorun: function () { run(1); } };
    },

    des: function (algo, traceBox) {
      var text = ta('COMPUTER', 'mono', 2);
      var key = inp('12345678', 'mono');
      var out = outBox();
      var hint = UI.el('div', { class: 'help', text: '' });

      function run(dir) {
        if (!text.value.trim()) return out.error(t('errEmpty'));
        var res = CL.des.encrypt(text.value, key.value);
        if (dir === -1) res = CL.des.decrypt(text.value.replace(/\s+/g, ''), key.value);
        if (res.error) return out.error(res.error);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
        hint.textContent = dir === 1
          ? (state.lang === 'ar' ? 'النص المشفّر Hex — اضغط ⇄ عشان تفكّه.' : 'Hex ciphertext — press ⇄ to decrypt it.')
          : '';
      }
      text.addEventListener('input', function () { hint.textContent = ''; });

      var node = UI.el('div', null, [
        field(t('plaintext'), text),
        field(t('key'), key, state.lang === 'ar' ? '8 حروف أو 16 خانة Hex' : '8 characters or 16 hex digits'),
        UI.el('div', { class: 'btn-row' }, [
          btn(t('encrypt'), 'primary', function () { run(1); }),
          btn(t('decrypt'), '', function () { run(-1); }),
          swapButton(text, out)
        ]),
        hint,
        out.node
      ]);
      return { node: node, autorun: function () { run(1); } };
    },

    aes: function (algo, traceBox) {
      var text = ta('CIPHERLAB', 'mono', 2);
      var key = inp('Thats my Kung Fu', 'mono');
      var keySize = 16;
      var out = outBox();
      var hint = UI.el('div', { class: 'help', text: '' });

      function run(dir) {
        if (!text.value.trim()) return out.error(t('errEmpty'));
        var input = dir === 1 ? text.value : text.value.replace(/\s+/g, '');
        var res = dir === 1
          ? CL.aes.encrypt(input, key.value, keySize)
          : CL.aes.decrypt(input, key.value, keySize);
        if (res.error) return out.error(res.error);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
        hint.textContent = dir === 1
          ? (state.lang === 'ar' ? 'النص المشفّر Hex — اضغط ⇄ عشان تفكّه.' : 'Hex ciphertext — press ⇄ to decrypt it.')
          : '';
      }

      var sizeSeg = seg([{ value: 16, label: '128' }, { value: 24, label: '192' }, { value: 32, label: '256' }], 16, function (v) {
        keySize = v;
        key.value = v === 16 ? 'Thats my Kung Fu' : (v === 24 ? 'Thats my Kung Fu 24 bytes!' : 'Thats my Kung Fu 32 bytes key!!!!');
        run(1);
      });

      var node = UI.el('div', null, [
        field(t('plaintext'), text),
        field(t('key'), key, state.lang === 'ar' ? '16 / 24 / 32 بايت' : '16 / 24 / 32 bytes'),
        UI.el('div', { class: 'field' }, [UI.el('label', { text: state.lang === 'ar' ? 'حجم المفتاح (بت)' : 'Key size (bits)' }), sizeSeg]),
        UI.el('div', { class: 'btn-row' }, [
          btn(t('encrypt'), 'primary', function () { run(1); }),
          btn(t('decrypt'), '', function () { run(-1); }),
          swapButton(text, out)
        ]),
        hint,
        out.node
      ]);
      return { node: node, autorun: function () { run(1); } };
    },

    rsa: function (algo, traceBox) {
      var text = ta('HI', 'mono', 2);
      var out = outBox();
      var keyBox = UI.el('div');
      var preset = 'classic';
      var keys = { classic: CL.rsa.fromPQ(61n, 53n, 17n) };
      var current = keys.classic;

      function showKey() {
        UI.clear(keyBox);
        keyBox.appendChild(UI.kv([
          ['n', current.n.toString()],
          ['e', current.e.toString()],
          ['d', current.d.toString()],
          [state.lang === 'ar' ? 'حجم n' : 'n size', current.n.toString(2).length + ' bits']
        ]));
      }

      function run(dir) {
        if (!text.value.trim()) return out.error(t('errEmpty'));
        var res = dir === 1 ? CL.rsa.encrypt(text.value, current) : CL.rsa.decrypt(text.value, current);
        if (res.error) return out.error(res.error);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
      }

      var presetSeg = seg([
        { value: 'classic', label: state.lang === 'ar' ? 'مثال صغير' : 'Tiny example' },
        { value: 'gen256', label: '256-bit' },
        { value: 'gen512', label: '512-bit' }
      ], 'classic', function (v) {
        preset = v;
        if (v === 'classic') { current = keys.classic; showKey(); run(1); return; }
        var bits = v === 'gen256' ? 256 : 512;
        var g = CL.rsa.generate(bits);
        current = g; showKey(); run(1);
      });

      showKey();

      var node = UI.el('div', null, [
        field(t('key'), presetSeg),
        keyBox,
        field(t('plaintext'), text, state.lang === 'ar' ? 'كل بايت بيتشفّر لوحده (تعليمي)' : 'Each byte encrypted on its own (teaching demo)'),
        UI.el('div', { class: 'btn-row' }, [
          btn(t('encrypt'), 'primary', function () { run(1); }),
          btn(t('decrypt'), '', function () { run(-1); }),
          swapButton(text, out)
        ]),
        out.node
      ]);
      return { node: node, autorun: function () { run(1); } };
    },

    hash: function (algo, traceBox) {
      var text = ta('CipherLab', '', 2);
      var out = outBox(state.lang === 'ar' ? 'بصمة SHA-256' : 'SHA-256 digest');
      text.addEventListener('input', function () { run(); });

      function run() {
        var res = CL.hashing.run(text.value);
        out.set(res.output);
        UI.trace(traceBox, res.steps, state.lang);
      }

      var node = UI.el('div', null, [
        field(state.lang === 'ar' ? 'الرسالة' : 'Message', text, state.lang === 'ar' ? 'البصمة بتتحدث وانت بتكتب' : 'The digest updates as you type'),
        UI.el('div', { class: 'btn-row' }, [
          btn(state.lang === 'ar' ? 'احسب البصمة' : 'Hash it', 'primary', run),
          swapButton(text, out)
        ]),
        out.node
      ]);
      return { node: node, autorun: run };
    }
  };

  /* ---------------- home ---------------- */

  var SAMPLES = {
    caesar: 'A → D', playfair: '5 × 5', hill: 'K · P mod 26',
    des: '16 rounds', rsa: 'm^e mod n', aes: '4 × 4 state', hash: '256 bit'
  };

  function algoCard(a) {
    return UI.el('a', { class: 'algo-card', href: '#/' + a.id }, [
      UI.el('div', { class: 'top' }, [
        UI.el('span', { class: 'num', text: a.num }),
        UI.el('span', { class: 'name', text: a.name })
      ]),
      UI.el('p', { class: 'desc', text: L(a.lede) }),
      UI.el('div', { class: 'sample', text: SAMPLES[a.id] || '' })
    ]);
  }

  function homePage() {
    var h = C.home[state.lang];
    var ar = state.lang === 'ar';
    var byId = {};
    A.forEach(function (a) { byId[a.id] = a; });

    var more = [
      { id: 'comparison', t: t('comparison'), d: ar ? 'نفس الرسالة بالسبعة مع الوقت والحجم' : 'One text through all seven, timed' },
      { id: 'attack', t: t('attack'), d: ar ? 'كسر قيصر واسترجاع مفتاح Hill' : 'Break Caesar, recover a Hill key' },
      { id: 'architecture', t: t('architecture'), d: ar ? 'الكود والاختبارات والأرقام' : 'The code, tests and numbers' },
      { id: 'discussion', t: t('discussion'), d: ar ? 'أسئلة وأجوبة للتحضير' : 'Questions and answers to prepare' }
    ];

    /* the one moving element: the word CIPHERLAB being encrypted, quietly */
    var liveWord = UI.el('span', { class: 'live-word', text: 'CIPHERLAB' });
    var liveTag = UI.el('span', { class: 'live-tag', text: 'plain' });
    var frames = [['plain', 'CIPHERLAB']];
    function addFrame(tag, fn) {
      try {
        var v = fn();
        if (v) frames.push([tag, String(v)]);
      } catch (e) { /* engine unavailable, skip the frame */ }
    }
    addFrame('Caesar +7', function () { return CL.caesar.encrypt('CIPHERLAB', 7).output; });
    addFrame('Playfair', function () { return CL.playfair.encrypt('CIPHERLAB', 'CIPHER').output; });
    addFrame('DES', function () { return CL.des.encrypt('CIPHERLAB', '12345678').output.slice(0, 16).toUpperCase() + '...'; });
    addFrame('AES-128', function () { return CL.aes.encrypt('CIPHERLAB', 'Thats my Kung Fu').output.slice(0, 16).toUpperCase() + '...'; });
    addFrame('SHA-256', function () { return CL.hashing.sha256('CIPHERLAB').slice(0, 16).toUpperCase() + '...'; });
    if (frames.length > 1) {
      var liveIdx = 0;
      state.timers.push(setInterval(function () {
        liveIdx = (liveIdx + 1) % frames.length;
        liveWord.classList.add('fade');
        setTimeout(function () {
          liveWord.textContent = frames[liveIdx][1];
          liveTag.textContent = frames[liveIdx][0];
          liveWord.classList.remove('fade');
        }, 380);
      }, 3000));
    }

    return UI.el('div', null, [
      UI.el('div', { class: 'band' }, [
        UI.el('div', { class: 'section-label', text: 'Computer Security & Cryptography' }),
        UI.el('h1', { class: 'title', text: h.simpleTitle }),
        UI.el('p', { class: 'lede', text: h.simpleSub }),
        UI.el('div', { class: 'live-strip' }, [UI.el('span', { class: 'live-dot' }), liveTag, liveWord])
      ]),
      UI.el('div', { class: 'section-label', text: ar ? 'الشيفرات الكلاسيكية' : 'Classical ciphers' }),
      UI.el('div', { class: 'grid grid-3' }, ['caesar', 'playfair', 'hill'].map(function (id) { return algoCard(byId[id]); })),
      UI.el('div', { class: 'section-label', text: ar ? 'الشيفرات الحديثة' : 'Modern ciphers' }),
      UI.el('div', { class: 'grid grid-4' }, ['des', 'rsa', 'aes', 'hash'].map(function (id) { return algoCard(byId[id]); })),
      UI.el('div', { class: 'section-label', text: ar ? 'المزيد' : 'More' }),
      UI.el('div', { class: 'grid grid-4' }, more.map(function (m) {
        return UI.el('a', { class: 'link-card', href: '#/' + m.id }, [
          UI.el('b', { text: m.t }),
          UI.el('span', { text: m.d })
        ]);
      }))
    ]);
  }

  /* ---------------- router ---------------- */

  function currentRoute() {
    var hash = location.hash.replace(/^#\/?/, '');
    return hash || 'home';
  }

  function render() {
    state.timers.forEach(function (t) { clearInterval(t); });
    state.timers = [];

    var id = currentRoute();
    state.route = id;
    var main = document.getElementById('main');
    UI.clear(main);

    var algo = A.filter(function (a) { return a.id === id; })[0];
    var node;
    if (id === 'home') node = homePage();
    else if (algo) node = algoPage(algo);
    else if (window.PAGE_BUILDERS && window.PAGE_BUILDERS[id]) node = window.PAGE_BUILDERS[id](H);
    else node = homePage();

    main.appendChild(UI.el('div', { class: 'wrap' }, [node]));
    markActive(id);
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = 'CipherLab — ' + (algo ? algo.name : routeLabel(id));
  }

  function setLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('cipherlab-lang', lang); } catch (e) {}
    buildChrome();
    render();
  }

  function boot() {
    var savedLang = null;
    try { savedLang = localStorage.getItem('cipherlab-lang'); } catch (e) {}
    state.lang = savedLang === 'en' ? 'en' : 'ar';
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';

    buildChrome();
    render();

    document.getElementById('lang-toggle').addEventListener('click', function () {
      setLang(state.lang === 'ar' ? 'en' : 'ar');
    });
    var mt = document.getElementById('menu-toggle');
    if (mt) mt.addEventListener('click', function () {
      var sb = document.getElementById('sidebar');
      if (sb) sb.classList.toggle('open');
    });
    window.addEventListener('hashchange', render);
  }

  /* helpers handed to the page builders in pages.js */
  var H = {
    el: el, t: t, L: L, txt: txt, panel: panel, field: field, outBox: outBox,
    seg: seg, ta: ta, inp: inp, btn: btn, pageHead: pageHead, cards: cards,
    state: state, copy: UI.copy, toast: UI.toast
  };
  window.CL_APP = H;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
