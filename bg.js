/* ============================================================
   CipherLab — the background layer
   A slow drift of hex digits, barely visible, behind everything.
   No libraries, no motion sickness: it stops for reduced motion.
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
  var LINE = 18;
  var TRAIL = 11;

  function resize() {
    W = cv.width = window.innerWidth;
    H = cv.height = window.innerHeight;
    var step = 52;
    COLS = [];
    for (var x = step * 0.6; x < W; x += step) {
      COLS.push({
        x: x,
        y: Math.random() * H,
        v: 7 + Math.random() * 7,
        seed: Math.floor(Math.random() * 4096),
        phase: Math.random() * 6
      });
    }
  }

  function charAt(col, i, tick) {
    var n = (col.seed + i * 7 + tick * (1 + (col.seed % 3))) % HEX.length;
    return HEX.charAt(n);
  }

  function draw(tick) {
    ctx.clearRect(0, 0, W, H);
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    for (var c = 0; c < COLS.length; c++) {
      var col = COLS[c];
      for (var i = 0; i < TRAIL; i++) {
        var y = col.y - i * LINE;
        if (y < -LINE || y > H + LINE) continue;
        var a = 0.075 - i * 0.006;
        if (a <= 0) continue;
        ctx.fillStyle = 'rgba(139, 198, 214, ' + a.toFixed(3) + ')';
        ctx.fillText(charAt(col, i, tick + Math.floor(col.phase)), col.x, y);
      }
    }
  }

  var last = 0, tick = 0;
  function frame(now) {
    if (!last) last = now;
    var dt = Math.min(80, now - last);
    last = now;
    tick = Math.floor(now / 2600);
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
