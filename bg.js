/* ============================================================
   CipherLab — the background layer
   A slow drift of hex digits over the grid, clear enough to see,
   quiet enough to read over. It stops for reduced motion.
   ============================================================ */
(function () {
  'use strict';
  var cv = document.getElementById('bg-live');
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HEX = '0123456789ABCDEF';
  var COLS = [];
  var W = 0, H = 0;
  var LINE = 19;
  var TRAIL = 13;

  function resize() {
    W = cv.width = window.innerWidth;
    H = cv.height = window.innerHeight;
    var step = 48;
    COLS = [];
    for (var x = step * 0.55; x < W; x += step) {
      COLS.push({
        x: x,
        y: Math.random() * H,
        v: 8 + Math.random() * 8,
        seed: Math.floor(Math.random() * 4096),
        phase: Math.random() * 6,
        bright: 0.72 + Math.random() * 0.28
      });
    }
  }

  function charAt(col, i, tick) {
    var n = (col.seed + i * 7 + tick * (1 + (col.seed % 3))) % HEX.length;
    return HEX.charAt(n);
  }

  function draw(tick) {
    ctx.clearRect(0, 0, W, H);
    ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    for (var c = 0; c < COLS.length; c++) {
      var col = COLS[c];
      for (var i = 0; i < TRAIL; i++) {
        var y = col.y - i * LINE;
        if (y < -LINE || y > H + LINE) continue;
        var a;
        if (i === 0) {
          a = 0.34 * col.bright;
          ctx.fillStyle = 'rgba(150, 248, 206, ' + a.toFixed(3) + ')';
        } else {
          a = (0.17 - i * 0.011) * col.bright;
          if (a <= 0.02) continue;
          ctx.fillStyle = 'rgba(92, 222, 184, ' + a.toFixed(3) + ')';
        }
        ctx.fillText(charAt(col, i, tick + Math.floor(col.phase)), col.x, y);
      }
    }
  }

  var last = 0, tick = 0;
  function frame(now) {
    if (!last) last = now;
    var dt = Math.min(80, now - last);
    last = now;
    tick = Math.floor(now / 2400);
    for (var c = 0; c < COLS.length; c++) {
      var col = COLS[c];
      col.y += col.v * dt / 1000;
      if (col.y - TRAIL * LINE > H) col.y = -LINE;
    }
    draw(tick);
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', function () {
    resize();
    draw(0);
  });

  if (reduce) {
    draw(0);
  } else {
    requestAnimationFrame(frame);
  }
})();
