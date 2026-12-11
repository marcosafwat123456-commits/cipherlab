/* ============================================================
   CipherLab — application shell, routing, algorithm pages
   ============================================================ */
(function () {
  'use strict';
  var C = window.CONTENT, A = window.ALGOS, el = UI.el;

  var state = { lang: 'ar', theme: 'dark', route: 'home', timers: [] };

  function t(k) { var d = C.ui[state.lang]; return (d && d[k] !== undefined) ? d[k] : k; }
  function L(o) {
    if (o === null || o === undefined) return '';
    if (typeof o === 'string') return o;
    return o[state.lang] !== undefined ? o[state.lang] : o.ar;
  }
  function txt(o) { return L(o); }

  /* ---------------- shared builders ---------------- */

  function panel(title, hint, children, extraClass) {
    var h = UI.el('h3', null, [title]);
    if (hint) h.appendChild(UI.el('span', { class: 'hint', text: hint }));
    return UI.el('div', { class: 'panel' + (extraClass ? ' ' + extraClass : '') }, [h].concat(children || []));
  }

  function field(label, input, help) {
    var kids = [UI.el('label', { text: label }), input];
    if (help) kids.push(UI.el('div', { class: 'help', text: help }));
    return UI.el('div', { class: 'field' }, kids);
  }

  function outBox(labelText) {
    var out = UI.el('div', { class: 'out empty', text: t('emptyOut') });
    var copyBtn = UI.el('button', { class: 'btn small ghost', type: 'button', text: t('copy') });
    var head = UI.el('div', { class: 'out-head' }, [UI.el('label', { text: labelText || t('output') }), copyBtn]);
    var node = UI.el('div', null, [head, out]);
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
    return UI.el('div', { class: 'algo-head' }, [
      opts.num ? UI.el('div', { class: 'watermark', text: opts.num }) : null,
      UI.el('h1', null, [
        UI.el('span', { text: opts.title }),
        opts.ar ? UI.el('span', { class: 'ar', text: opts.ar }) : null
      ]),
      UI.el('p', { class: 'lede', text: opts.lede }),
      UI.el('div', { class: 'tags' }, (opts.tags || []).map(function (tag) {
        return UI.el('span', { class: 'tag' + (tag.cls ? ' ' + tag.cls : ''), text: tag.text });
      }))
    ]);
  }

  function cards(items, cols) {
    return UI.el('div', { class: 'grid-' + (cols || 2) }, items.map(function (it) {
      return UI.el('div', { class: 'card' }, [
        it.kicker ? UI.el('div', { class: 'kicker', text: it.kicker }) : null,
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
    var sidebar = document.getElementById('sidebar');
    UI.clear(sidebar);

    var blockMain = UI.el('div', { class: 'side-block' }, [
      UI.el('div', { class: 'side-title', text: t('navMain') }),
      navLink('home', null, t('home'), null)
    ]);
    sidebar.appendChild(blockMain);

    var algoLinks = A.map(function (a) {
      return navLink(a.id, a.num, a.name, a.ar);
    });
    sidebar.appendChild(UI.el('div', { class: 'side-block' }, [
      UI.el('div', { class: 'side-title', text: t('navAlgos') })
    ].concat(algoLinks)));

    sidebar.appendChild(UI.el('div', { class: 'side-block' }, [
      UI.el('div', { class: 'side-title', text: t('navLab') }),
      navLink('comparison', null, t('comparison'), null),
      navLink('attack', null, t('attack'), null)
    ]));

    sidebar.appendChild(UI.el('div', { class: 'side-block' }, [
      UI.el('div', { class: 'side-title', text: t('navProject') }),
      navLink('architecture', null, t('architecture'), null),
      navLink('discussion', null, t('discussion'), null)
    ]));

    var topnav = document.getElementById('topnav');
    UI.clear(topnav);
    ['home', 'comparison', 'attack', 'discussion'].forEach(function (id) {
      topnav.appendChild(UI.el('a', { href: '#/' + id, text: routeLabel(id), 'data-route': id }));
    });

    document.getElementById('brand-sub').textContent = t('brandSub');
    document.getElementById('lang-toggle').textContent = t('lang');
    document.getElementById('footer-note').textContent = t('footerNote');
    document.getElementById('footer-meta').textContent = t('course');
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

    var head = pageHead({
      num: algo.num,
      title: algo.name,
      ar: algo.ar,
      lede: L(algo.lede),
      tags: L(algo.tags).map(function (x, i) {
        return { text: x, cls: i === 0 ? 'info' : '' };
      }).concat([
        { text: algo.era, cls: '' },
        { text: L(algo.type), cls: '' },
        { text: L(algo.keyspace), cls: '' },
        { text: L(algo.statusLabel), cls: algo.status === 'secure' ? 'ok' : (algo.status === 'broken' ? 'bad' : 'warn') }
      ])
    });

    var lab = UI.el('div', { class: 'lab' }, [
      panel(t('inputPanel'), null, [ctl.node]),
      panel(t('trace'), t('traceHint'), [traceBox])
    ]);

    var theory = UI.el('div', null, [
      UI.el('h2', { class: 'section-title', text: t('theory') }),
      cards(L(algo.theory), 2)
    ]);

    var defend = UI.el('div', null, [
      UI.el('h2', { class: 'section-title', text: t('defend') }),
      UI.el('div', { class: 'memorize' }, [
        UI.el('span', { class: 'lbl', text: t('memorize') }),
        UI.el('span', { text: L(algo.memorize) })
      ]),
      UI.el('div', { class: 'spacer' }),
      UI.el('div', { class: 'qa' }, L(algo.defence).map(function (q) {
        return UI.el('div', { class: 'q' }, [
          UI.el('div', { class: 'ask', text: q.q }),
          UI.el('div', { class: 'ans', text: q.a })
        ]);
      }))
    ]);

    var wrap = UI.el('div', null, [head, lab, theory, defend]);
    setTimeout(function () { if (ctl.autorun) ctl.autorun(); }, 0);
    return wrap;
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
          field(state.lang === 'ar' ? 'الإزاحة (المفتاح)' : 'Shift (key)', num, '1 – 25'),
          UI.el('div', { class: 'field' }, [UI.el('label', { text: state.lang === 'ar' ? 'الأبجدية' : 'Alphabet' }), alphaSeg])
        ]),
        UI.el('div', { class: 'field' }, [range]),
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

  function homePage() {
    var h = C.home[state.lang];
    var algoCards = A.map(function (a) {
      return UI.el('a', { class: 'card', href: '#/' + a.id }, [
        UI.el('div', { class: 'kicker', text: a.num + ' · ' + a.era }),
        UI.el('h4', { text: a.name + ' — ' + a.ar }),
        UI.el('p', { text: L(a.lede) })
      ]);
    });

    var stats = UI.el('div', { class: 'stats' }, h.stats.map(function (s) {
      return UI.el('div', { class: 'stat' }, [
        UI.el('div', { class: 'n', text: s[0] }),
        UI.el('div', { class: 'l', text: s[1] })
      ]);
    }));

    var strip = UI.el('div', { class: 'hero-strip', id: 'hero-strip' });

    var team = UI.el('div', { class: 'grid-3' }, (window.TEAM || []).map(function (m) {
      return UI.el('div', { class: 'card' }, [
        UI.el('div', { class: 'kicker', text: 'STUDENT' }),
        UI.el('h4', { text: m.name }),
        UI.el('p', { text: m.role })
      ]);
    }));

    var wrap = UI.el('div', null, [
      UI.el('div', { class: 'hero' }, [
        UI.el('div', { class: 'eyebrow', text: h.eyebrow }),
        UI.el('h1', { html: h.title }),
        UI.el('p', { class: 'sub', text: h.sub }),
        UI.el('div', { class: 'btn-row' }, [
          UI.el('a', { class: 'btn primary', href: '#/caesar', text: h.ctaStart }),
          UI.el('a', { class: 'btn', href: '#/discussion', text: h.ctaDiscuss }),
          UI.el('a', { class: 'btn ghost', href: '#/architecture', text: h.ctaArch })
        ]),
        UI.el('div', { class: 'small dim', style: 'margin-bottom:8px', text: h.stripTitle }),
        strip,
        stats
      ]),
      UI.el('h2', { class: 'section-title', text: h.whyTitle }),
      cards(h.why, 2),
      UI.el('h2', { class: 'section-title', text: h.algosTitle }),
      UI.el('p', { class: 'muted small', text: h.algosSub }),
      UI.el('div', { class: 'grid-3', style: 'margin-top:12px' }, algoCards),
      UI.el('h2', { class: 'section-title', text: h.techTitle }),
      UI.el('div', { class: 'callout' }, [
        UI.el('strong', { text: 'HTML · CSS · JavaScript' }),
        UI.el('p', { text: h.tech })
      ]),
      UI.el('h2', { class: 'section-title', text: h.teamTitle }),
      UI.el('p', { class: 'muted small', html: h.teamSub }),
      team,
      UI.el('div', { class: 'panel', style: 'margin-top:26px;text-align:center' }, [
        UI.el('h3', { style: 'justify-content:center', text: h.ctaEndTitle }),
        UI.el('p', { class: 'muted', text: h.ctaEndSub }),
        UI.el('div', { class: 'btn-row', style: 'justify-content:center;margin-top:8px' }, [
          UI.el('a', { class: 'btn primary', href: '#/discussion', text: h.ctaDiscuss })
        ])
      ])
    ]);

    setTimeout(function () { runStrip(strip); }, 0);
    return wrap;
  }

  var STRIP_WORDS = ['SECRET', 'CAIRO', 'MARCO', 'HELLO', 'CYBER2'];
  var stripIndex = 0;

  function stripValue(id, word) {
    try {
      if (id === 'caesar') return CL.caesar.encrypt(word, 7).output;
      if (id === 'playfair') return CL.playfair.encrypt(word, 'CIPHERLAB').output;
      if (id === 'hill') return CL.hill.encrypt(word, '3 3 2 5', 2).output;
      if (id === 'des') return CL.des.encrypt(word, '12345678').output.slice(0, 16).toUpperCase();
      if (id === 'rsa') return CL.rsa.encrypt(word, CL.rsa.fromPQ(61n, 53n, 17n)).output.slice(0, 22).toUpperCase();
      if (id === 'aes') return CL.aes.encrypt(word, 'Thats my Kung Fu').output.slice(0, 16);
      if (id === 'hash') return CL.hashing.sha256(word).slice(0, 16);
    } catch (e) { return '—'; }
    return '—';
  }

  function runStrip(container) {
    UI.clear(container);
    var word = STRIP_WORDS[stripIndex % STRIP_WORDS.length];
    container.appendChild(UI.el('div', { class: 'strip-cell plain' }, [
      UI.el('div', { class: 'k', text: state.lang === 'ar' ? 'الكلمة الأصلية' : 'Plaintext' }),
      UI.el('div', { class: 'v', text: word })
    ]));
    A.forEach(function (a) {
      var id = a.id === 'hash' ? 'hash' : a.id;
      container.appendChild(UI.el('div', { class: 'strip-cell' }, [
        UI.el('div', { class: 'k', text: a.name }),
        UI.el('div', { class: 'v', text: stripValue(id, word) || '—' })
      ]));
    });
    stripIndex++;
    var timer = setInterval(function () {
      if (!document.body.contains(container)) { clearInterval(timer); return; }
      runStrip(container);
    }, 2600);
    state.timers.push(timer);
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

    main.appendChild(node);
    markActive(algo ? id : id);
    document.getElementById('sidebar').classList.remove('open');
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

  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('theme-toggle').textContent = theme === 'dark' ? '☀' : '☾';
    try { localStorage.setItem('cipherlab-theme', theme); } catch (e) {}
  }

  function boot() {
    var savedLang = null, savedTheme = null;
    try {
      savedLang = localStorage.getItem('cipherlab-lang');
      savedTheme = localStorage.getItem('cipherlab-theme');
    } catch (e) {}
    state.lang = savedLang === 'en' ? 'en' : 'ar';
    setTheme(savedTheme === 'light' ? 'light' : 'dark');
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';

    buildChrome();
    render();

    document.getElementById('lang-toggle').addEventListener('click', function () {
      setLang(state.lang === 'ar' ? 'en' : 'ar');
    });
    document.getElementById('theme-toggle').addEventListener('click', function () {
      setTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
    document.getElementById('menu-toggle').addEventListener('click', function () {
      document.getElementById('sidebar').classList.toggle('open');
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
