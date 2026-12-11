/* ============================================================
   CipherLab — UI helpers
   Small DOM builders used by app.js. No framework.
   ============================================================ */
(function (root) {
  'use strict';
  var UI = {};

  UI.el = function (tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'text') node.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return node;
  };

  UI.frag = function (children) {
    var f = document.createDocumentFragment();
    (Array.isArray(children) ? children : [children]).forEach(function (c) {
      if (c) f.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return f;
  };

  UI.clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); return node; };

  /* ---------- trace ---------- */

  UI.table = function (head, rows, caption, opts) {
    opts = opts || {};
    var monoCols = opts.mono || [];
    var thead = UI.el('thead', null, UI.el('tr', null, head.map(function (h) { return UI.el('th', { text: String(h) }); })));
    var tbody = UI.el('tbody', null, rows.map(function (r) {
      return UI.el('tr', null, r.map(function (c, ci) {
        var text = String(c === null || c === undefined ? '' : c);
        var long = text.length > 60;
        var cls = (long ? 'wrap ' : '') + (monoCols.indexOf(ci) > -1 ? 'mono-cell' : '');
        return UI.el('td', { class: cls.trim(), title: long ? text : null }, text);
      }));
    }));
    var t = UI.el('table', { class: 'tbl' + (opts.cls ? ' ' + opts.cls : '') }, [thead, tbody]);
    if (caption) t.appendChild(UI.el('caption', { text: caption }));
    return UI.el('div', { class: 'tbl-wrap' + (opts.cls ? ' ' + opts.cls : '') }, t);
  };

  UI.grid = function (data, caption, changed) {
    var rows = data.length, cols = data[0] ? data[0].length : 0;
    var grid = UI.el('div', {
      class: 'matrix',
      style: 'grid-template-columns: repeat(' + (cols + 1) + ', minmax(38px, auto));'
    });
    grid.appendChild(UI.el('div', { class: 'cell head', text: '' }));
    for (var c = 0; c < cols; c++) grid.appendChild(UI.el('div', { class: 'cell head', text: String(c + 1) }));
    for (var r = 0; r < rows; r++) {
      grid.appendChild(UI.el('div', { class: 'cell head', text: String(r + 1) }));
      for (var cc = 0; cc < cols; cc++) {
        var isChanged = changed && changed[r] && changed[r][cc];
        grid.appendChild(UI.el('div', { class: 'cell' + (isChanged ? ' changed' : ''), text: String(data[r][cc]) }));
      }
    }
    var box = UI.el('div', null, grid);
    if (caption) box.appendChild(UI.el('div', { class: 'small dim', style: 'margin-top:8px', text: caption }));
    return box;
  };

  UI.kv = function (pairs) {
    var dl = UI.el('dl', { class: 'kv' });
    pairs.forEach(function (p) {
      dl.appendChild(UI.el('dt', { text: p[0] }));
      dl.appendChild(UI.el('dd', { text: p[1] }));
    });
    return dl;
  };

  UI.trace = function (container, steps, lang) {
    UI.clear(container);
    if (!steps || !steps.length) {
      container.appendChild(UI.el('div', { class: 'small dim', text: '—' }));
      return;
    }
    var prevGrid = null;
    steps.forEach(function (step, i) {
      var body = UI.el('div', { class: 'body' });
      if (step.kind === 'text') {
        if (step.body) body.appendChild(UI.el('p', { text: step.body }));
      } else if (step.kind === 'table') {
        body.appendChild(UI.table(step.head, step.rows, step.caption));
      } else if (step.kind === 'grid') {
        var changed = null;
        if (prevGrid && prevGrid.length === step.data.length && prevGrid[0] && prevGrid[0].length === (step.data[0] || []).length) {
          changed = step.data.map(function (row, r) {
            return row.map(function (v, c) { return prevGrid[r][c] !== v; });
          });
        }
        body.appendChild(UI.grid(step.data, step.caption, changed));
        prevGrid = step.data;
      } else if (step.kind === 'group') {
        var wrap = UI.el('div', { class: 'matrix-wrap' });
        (step.items || []).forEach(function (it) {
          var ch = null;
          if (prevGrid && prevGrid.length === it.grid.length && prevGrid[0] && prevGrid[0].length === (it.grid[0] || []).length) {
            ch = it.grid.map(function (row, r) { return row.map(function (v, c) { return prevGrid[r][c] !== v; }); });
          }
          wrap.appendChild(UI.el('div', { class: 'matrix-block' }, [
            UI.el('div', { class: 'matrix-label', text: it.label }),
            UI.grid(it.grid, '', ch)
          ]));
          prevGrid = it.grid;
        });
        body.appendChild(wrap);
        if (step.caption) body.appendChild(UI.el('p', { class: 'small dim', style: 'margin-top:8px', text: step.caption }));
      } else if (step.kind === 'kv') {
        body.appendChild(UI.kv(step.pairs));
      } else if (step.kind === 'code') {
        body.appendChild(UI.el('pre', { class: 'code', text: step.body }));
        if (step.caption) body.appendChild(UI.el('div', { class: 'small dim', style: 'margin-top:8px', text: step.caption }));
      }
      var det = UI.el('details', { class: 'step', open: (i < 4 || step.kind === 'group') ? '' : null }, [
        UI.el('summary', null, [
          UI.el('span', { class: 'dim mono', style: 'font-size:11px', text: String(i + 1).padStart(2, '0') }),
          UI.el('span', { text: step.title || '' })
        ]),
        body
      ]);
      container.appendChild(det);
    });
  };

  /* ---------- charts ---------- */

  UI.freqChart = function (items, opts) {
    opts = opts || {};
    var max = 1;
    items.forEach(function (it) { if (it.count > max) max = it.count; });
    var top = items.slice().sort(function (a, b) { return b.count - a.count; })[0];
    var chart = UI.el('div', { class: 'chart' });
    items.forEach(function (it) {
      var h = Math.max(1, (it.count / max) * 100);
      chart.appendChild(UI.el('div', {
        class: 'bar' + (top && it.letter === top.letter && it.count > 0 ? ' hi' : ''),
        style: 'height:' + h + '%',
        title: it.letter + ': ' + it.count
      }));
    });
    var x = UI.el('div', { class: 'chart-x' }, items.map(function (it) { return UI.el('div', { text: it.letter }); }));
    var wrap = UI.el('div', null, [chart, x]);
    if (opts.note) wrap.appendChild(UI.el('div', { class: 'small dim', style: 'margin-top:8px', text: opts.note }));
    return wrap;
  };

  UI.bars = function (items) {
    var max = 1;
    items.forEach(function (it) { if (it.value > max) max = it.value; });
    var box = UI.el('div', { class: 'bars' });
    items.forEach(function (it) {
      var pct = Math.max(1.5, (Math.log(1 + it.value) / Math.log(1 + max)) * 100);
      box.appendChild(UI.el('div', { class: 'row' }, [
        UI.el('div', { class: 'lbl', text: it.label }),
        UI.el('div', { class: 'track' }, UI.el('div', { class: 'fill', style: 'width:' + pct + '%' })),
        UI.el('div', { class: 'val', text: it.text })
      ]));
    });
    return box;
  };

  /* ---------- feedback ---------- */

  var toastTimer = null;
  UI.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  };

  UI.copy = function (text, msg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      UI.toast(msg);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { UI.toast(msg); }, fallback);
    } else fallback();
  };

  /* ---------- formatting ---------- */

  UI.ms = function (v) {
    if (v < 1) return v.toFixed(2) + ' ms';
    if (v < 100) return v.toFixed(1) + ' ms';
    return Math.round(v) + ' ms';
  };

  UI.short = function (s, n) {
    s = String(s);
    return s.length > n ? s.slice(0, n) + '…' : s;
  };

  UI.sig = function (n) {
    if (n === 0) return '0';
    var exp = Math.floor(Math.log10(Math.abs(n)));
    if (exp < 6) return String(Math.round(n));
    var mant = n / Math.pow(10, exp);
    return mant.toFixed(1) + ' × 10^' + exp;
  };

  UI.duration = function (seconds) {
    if (!isFinite(seconds)) return '—';
    var units = [
      ['ثانية', 1], ['دقيقة', 60], ['ساعة', 3600], ['يوم', 86400],
      ['سنة', 31557600], ['قرن', 3155760000]
    ];
    if (seconds < 1) return 'أقل من ثانية';
    var label = 'ثانية', value = seconds;
    for (var i = 0; i < units.length; i++) {
      if (seconds >= units[i][1]) { label = units[i][0]; value = seconds / units[i][1]; }
    }
    if (label === 'سنة' && value > 1e6) return UI.sig(value) + ' سنة';
    if (label === 'قرن' && value > 1e4) return UI.sig(value * 100) + ' سنة';
    return (value > 100 ? Math.round(value).toLocaleString('en-US') : value.toFixed(value < 10 ? 1 : 0)) + ' ' + label;
  };

  root.UI = UI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
