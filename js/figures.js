/* Small generative figures, one per page.
   Markup: <div class="figure" data-figure="phyllotaxis" data-ratio="1.6"><canvas></canvas></div>
   Each figure draws itself slowly while on screen, pauses off screen,
   redraws on theme change, and draws its final state at once when the
   visitor prefers reduced motion. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2;

  function colors() {
    var cs = getComputedStyle(document.documentElement);
    return {
      ink: cs.getPropertyValue("--figure-ink").trim() || "rgba(0,0,0,.5)",
      accent: cs.getPropertyValue("--figure-accent").trim() || "#2f5d46"
    };
  }

  // Deterministic PRNG so a figure looks the same on every reload.
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var FIGS = {};

  /* 1. Phyllotaxis: Vogel's sunflower model, golden angle. */
  FIGS.phyllotaxis = {
    N: 720,
    init: function (s) { s.i = 0; s.scale = Math.min(s.w, s.h) * 0.47 / Math.sqrt(this.N); },
    dot: function (s, i) {
      var a = i * 2.39996323, r = s.scale * Math.sqrt(i);
      var x = s.w / 2 + r * Math.cos(a), y = s.h / 2 + r * Math.sin(a);
      var fib = (i === 1 || i === 2 || i === 3 || i === 5 || i === 8 || i === 13 || i === 21 || i === 34 || i === 55 || i === 89 || i === 144 || i === 233 || i === 377 || i === 610);
      s.ctx.fillStyle = fib ? s.c.accent : s.c.ink;
      s.ctx.beginPath();
      s.ctx.arc(x, y, 0.9 + 1.6 * i / this.N, 0, TAU);
      s.ctx.fill();
    },
    step: function (s) {
      for (var k = 0; k < 6 && s.i < this.N; k++) this.dot(s, s.i++);
      return s.i >= this.N;
    },
    still: function (s) { for (var i = 0; i < this.N; i++) this.dot(s, i); }
  };

  /* 2. Chaos game: Sierpinski triangle from random halfway jumps. */
  FIGS.chaos = {
    N: 26000,
    init: function (s) {
      var r = Math.min(s.w, s.h) * 0.46, cx = s.w / 2, cy = s.h / 2 + r * 0.18;
      s.v = [0, 1, 2].map(function (k) { var a = -Math.PI / 2 + k * TAU / 3; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
      s.p = [cx, cy]; s.i = 0; s.rand = rng(11);
      s.ctx.fillStyle = s.c.accent;
      s.v.forEach(function (v) { s.ctx.beginPath(); s.ctx.arc(v[0], v[1], 2.2, 0, TAU); s.ctx.fill(); });
    },
    plot: function (s, n) {
      s.ctx.fillStyle = s.c.ink;
      for (var k = 0; k < n && s.i < this.N; k++, s.i++) {
        var v = s.v[(s.rand() * 3) | 0];
        s.p = [(s.p[0] + v[0]) / 2, (s.p[1] + v[1]) / 2];
        if (s.i > 10) s.ctx.fillRect(s.p[0], s.p[1], 0.9, 0.9);
      }
    },
    step: function (s) { this.plot(s, 220); return s.i >= this.N; },
    still: function (s) { this.plot(s, this.N); }
  };

  /* 3. Hilbert curve, order 6, drawn as one continuous line. */
  FIGS.hilbert = {
    order: 6,
    d2xy: function (n, d) {
      var x = 0, y = 0, t = d, sdx;
      for (var s = 1; s < n; s *= 2) {
        var rx = 1 & (t / 2), ry = 1 & (t ^ rx);
        if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } sdx = x; x = y; y = sdx; }
        x += s * rx; y += s * ry; t = Math.floor(t / 4);
      }
      return [x, y];
    },
    init: function (s) {
      var n = 1 << this.order, side = Math.min(s.w, s.h) * 0.86, cell = side / n;
      var ox = (s.w - side) / 2 + cell / 2, oy = (s.h - side) / 2 + cell / 2;
      s.pts = []; for (var d = 0; d < n * n; d++) { var p = this.d2xy(n, d); s.pts.push([ox + p[0] * cell, oy + p[1] * cell]); }
      s.i = 1; s.ctx.lineWidth = 1; s.ctx.lineCap = "round"; s.ctx.lineJoin = "round";
    },
    seg: function (s, n) {
      s.ctx.strokeStyle = s.c.ink; s.ctx.beginPath();
      s.ctx.moveTo(s.pts[s.i - 1][0], s.pts[s.i - 1][1]);
      for (var k = 0; k < n && s.i < s.pts.length; k++, s.i++) s.ctx.lineTo(s.pts[s.i][0], s.pts[s.i][1]);
      s.ctx.stroke();
    },
    step: function (s) {
      // erase previous head
      this.seg(s, 18);
      var done = s.i >= s.pts.length;
      if (!done) { s.ctx.fillStyle = s.c.accent; var h = s.pts[s.i - 1]; s.ctx.beginPath(); s.ctx.arc(h[0], h[1], 2, 0, TAU); s.ctx.fill(); }
      return done;
    },
    still: function (s) { this.seg(s, s.pts.length); }
  };

  /* 4. Harmonograph: two damped pendulums per axis. */
  FIGS.harmonograph = {
    T: 2600,
    init: function (s) {
      s.i = 0; s.A = Math.min(s.w, s.h) * 0.42;
      s.prm = { f1: 3.001, f2: 2.0, f3: 3.0, f4: 2.003, p1: Math.PI / 2, p2: 0, p3: 0, p4: Math.PI / 3, d: 0.0009 };
      s.last = null; s.ctx.lineWidth = 0.8;
    },
    pt: function (s, t) {
      var p = s.prm, e = Math.exp(-p.d * t);
      var x = s.A * 0.5 * (Math.sin(p.f1 * t * 0.02 + p.p1) + Math.sin(p.f2 * t * 0.02 + p.p2)) * e;
      var y = s.A * 0.5 * (Math.sin(p.f3 * t * 0.02 + p.p3) + Math.sin(p.f4 * t * 0.02 + p.p4)) * e;
      return [s.w / 2 + x, s.h / 2 + y];
    },
    draw: function (s, n) {
      s.ctx.strokeStyle = s.c.ink; s.ctx.beginPath();
      var p0 = s.last || this.pt(s, s.i); s.ctx.moveTo(p0[0], p0[1]);
      for (var k = 0; k < n && s.i < this.T; k++) { s.i++; var p = this.pt(s, s.i); s.ctx.lineTo(p[0], p[1]); s.last = p; }
      s.ctx.stroke();
    },
    step: function (s) { this.draw(s, 10); return s.i >= this.T; },
    still: function (s) { this.draw(s, this.T); }
  };

  /* 5. Conway's Life, running quietly forever. */
  FIGS.life = {
    init: function (s) {
      s.cell = 9; s.cols = Math.floor(s.w / s.cell); s.rows = Math.floor(s.h / s.cell);
      var rand = rng(3); s.g = new Uint8Array(s.cols * s.rows); s.next = new Uint8Array(s.cols * s.rows);
      for (var i = 0; i < s.g.length; i++) s.g[i] = rand() < 0.28 ? 1 : 0;
      s.gen = 0; s.frame = 0;
    },
    tick: function (s) {
      var c = s.cols, r = s.rows, g = s.g, n = s.next;
      for (var y = 0; y < r; y++) for (var x = 0; x < c; x++) {
        var sum = 0;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          sum += g[((y + dy + r) % r) * c + ((x + dx + c) % c)];
        }
        var a = g[y * c + x];
        n[y * c + x] = (a && (sum === 2 || sum === 3)) || (!a && sum === 3) ? 1 : 0;
      }
      s.next = g; s.g = n; s.gen++;
    },
    paint: function (s) {
      s.ctx.clearRect(0, 0, s.w, s.h);
      var ox = (s.w - s.cols * s.cell) / 2, oy = (s.h - s.rows * s.cell) / 2;
      s.ctx.fillStyle = s.c.ink;
      for (var y = 0; y < s.rows; y++) for (var x = 0; x < s.cols; x++)
        if (s.g[y * s.cols + x]) s.ctx.fillRect(ox + x * s.cell + 1.5, oy + y * s.cell + 1.5, s.cell - 3, s.cell - 3);
    },
    step: function (s) { if (s.frame++ % 9 === 0) { this.tick(s); this.paint(s); } return false; },
    still: function (s) { for (var i = 0; i < 40; i++) this.tick(s); this.paint(s); }
  };

  /* 6. Peter de Jong attractor. */
  FIGS.dejong = {
    N: 140000,
    init: function (s) {
      s.a = 1.4; s.b = -2.3; s.cc = 2.4; s.d = -2.1; s.x = 0.1; s.y = 0.1; s.i = 0;
      s.k = Math.min(s.w, s.h) * 0.22;
    },
    plot: function (s, n) {
      var ctx = s.ctx; ctx.fillStyle = s.c.ink; ctx.globalAlpha = 0.22;
      for (var j = 0; j < n && s.i < this.N; j++, s.i++) {
        var nx = Math.sin(s.a * s.y) - Math.cos(s.b * s.x);
        var ny = Math.sin(s.cc * s.x) - Math.cos(s.d * s.y);
        s.x = nx; s.y = ny;
        ctx.fillRect(s.w / 2 + nx * s.k, s.h / 2 + ny * s.k, 0.7, 0.7);
      }
      ctx.globalAlpha = 1;
    },
    step: function (s) { this.plot(s, 1400); return s.i >= this.N; },
    still: function (s) { this.plot(s, this.N); }
  };

  /* 7. Koch snowflake, one order at a time. */
  FIGS.koch = {
    init: function (s) { s.order = 0; s.hold = 0; s.ctx.lineWidth = 1; s.ctx.lineJoin = "round"; this.draw(s); },
    curve: function (pts, order) {
      for (var o = 0; o < order; o++) {
        var out = [];
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i], b = pts[(i + 1) % pts.length];
          var dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3;
          var p1 = [a[0] + dx, a[1] + dy], p3 = [a[0] + 2 * dx, a[1] + 2 * dy];
          var ang = Math.atan2(dy, dx) - Math.PI / 3, len = Math.hypot(dx, dy);
          var p2 = [p1[0] + len * Math.cos(ang), p1[1] + len * Math.sin(ang)];
          out.push(a, p1, p2, p3);
        }
        pts = out;
      }
      return pts;
    },
    draw: function (s) {
      s.ctx.clearRect(0, 0, s.w, s.h);
      var r = Math.min(s.w, s.h) * 0.42, cx = s.w / 2, cy = s.h / 2 + r * 0.12;
      var tri = [0, 1, 2].map(function (k) { var a = -Math.PI / 2 + k * TAU / 3; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
      var pts = this.curve(tri, s.order);
      s.ctx.strokeStyle = s.c.ink; s.ctx.beginPath();
      pts.forEach(function (p, i) { i ? s.ctx.lineTo(p[0], p[1]) : s.ctx.moveTo(p[0], p[1]); });
      s.ctx.closePath(); s.ctx.stroke();
      s.ctx.fillStyle = s.c.accent; s.ctx.font = "11px " + (getComputedStyle(document.body).getPropertyValue("--mono") || "monospace");
      s.ctx.textAlign = "right"; s.ctx.fillText("n = " + s.order, s.w - 4, s.h - 6);
    },
    step: function (s) {
      if (++s.hold < 70) return false;
      s.hold = 0;
      if (s.order >= 5) return true;
      s.order++; this.draw(s); return false;
    },
    still: function (s) { s.order = 4; this.draw(s); }
  };

  /* ---- runner ---- */
  function setup(el) {
    var fig = FIGS[el.getAttribute("data-figure")], canvas = el.querySelector("canvas");
    if (!fig || !canvas) return;
    var ratio = parseFloat(el.getAttribute("data-ratio") || "1.6");
    var s = { el: el, canvas: canvas, ctx: canvas.getContext("2d"), running: false, started: false, done: false, raf: 0, visible: false, lastW: 0 };

    function size() {
      var w = el.clientWidth || 600, h = Math.round(w / ratio), dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.height = h + "px";
      s.w = w; s.h = h; s.lastW = w; s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function loop() {
      if (!s.running) return;
      if (fig.step(s)) { s.running = false; s.done = true; return; }
      s.raf = requestAnimationFrame(loop);
    }
    function start() {
      cancelAnimationFrame(s.raf); s.running = false; s.done = false; s.started = true;
      size(); s.c = colors(); s.ctx.clearRect(0, 0, s.w, s.h);
      fig.init(s);
      if (reduce) { fig.still(s); s.done = true; return; }
      s.running = true; loop();
    }
    function pause() { s.running = false; cancelAnimationFrame(s.raf); }
    function resume() { if (s.started && !s.done && !s.running && !reduce) { s.running = true; loop(); } }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        s.visible = en.isIntersecting;
        if (en.isIntersecting) { s.started ? resume() : start(); } else pause();
      });
    }, { rootMargin: "80px" });
    io.observe(el);

    // Replay control, on its own line under the caption.
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "replay"; btn.textContent = "\u21bb replay"; btn.setAttribute("aria-label", "Replay this figure");
    el.appendChild(btn);
    btn.addEventListener("click", function () { start(); if (!s.visible) pause(); btn.blur(); });

    window.addEventListener("themechange", function () { if (s.started) { start(); if (!s.visible) pause(); } });
    var rt; window.addEventListener("resize", function () {
      clearTimeout(rt); rt = setTimeout(function () { if (s.started && Math.abs(el.clientWidth - s.lastW) > 8) { start(); if (!s.visible) pause(); } }, 180);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".figure[data-figure]").forEach(setup);
  });
})();
