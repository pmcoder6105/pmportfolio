/* Interactive math pieces for animations.html.
   Each <section class="piece" data-piece="name"> has a .stage > canvas and
   a .controls block whose inputs carry data-param. Pieces run only while
   on screen and recolour themselves when the theme changes. */
(function () {
  var TAU = Math.PI * 2;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function cssColors() {
    var cs = getComputedStyle(document.documentElement);
    var get = function (n) { return cs.getPropertyValue(n).trim(); };
    return { ink: get("--ink"), soft: get("--figure-ink"), accent: get("--accent"), muted: get("--muted"), bg: get("--bg-raised"), rule: get("--rule") };
  }
  function toRGB(color) {
    var c = document.createElement("canvas"); c.width = c.height = 1;
    var x = c.getContext("2d"); x.fillStyle = color; x.fillRect(0, 0, 1, 1);
    var d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]];
  }
  function fmt(n, d) { return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); }

  var PIECES = {};

  /* ---------- 1. Fourier epicycles ---------- */
  PIECES.fourier = {
    params: { terms: 5, wave: "square", speed: 1 },
    init: function (s) { s.t = 0; s.trace = []; },
    coeffs: function (p) {
      var out = [];
      for (var n = 1, k = 1; k <= p.terms; n++) {
        if (p.wave === "square") { if (n % 2) { out.push([n, 4 / (n * Math.PI)]); k++; } }
        else if (p.wave === "sawtooth") { out.push([n, 2 / (n * Math.PI) * (n % 2 ? 1 : -1)]); k++; }
        else { if (n % 2) { out.push([n, 8 / (Math.PI * Math.PI * n * n) * (((n - 1) / 2) % 2 ? -1 : 1)]); k++; } }
      }
      return out;
    },
    frame: function (s, dt) {
      var ctx = s.ctx, w = s.w, h = s.h, p = s.p, c = s.c;
      s.t += dt * 1.2 * p.speed;
      var cx = w * 0.26, cy = h / 2, R = h * 0.28, x = cx, y = cy;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      this.coeffs(p).forEach(function (term) {
        var n = term[0], r = R * term[1], px = x, py = y;
        x += r * Math.cos(n * s.t); y += r * Math.sin(n * s.t);
        ctx.strokeStyle = c.soft; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(px, py, Math.abs(r), 0, TAU); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      s.trace.unshift(y); if (s.trace.length > w) s.trace.length = w;
      var x0 = w * 0.52;
      ctx.strokeStyle = c.rule; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x0, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = c.ink; ctx.lineWidth = 1.4; ctx.beginPath();
      for (var i = 0; i < s.trace.length && x0 + i < w - 12; i++) i ? ctx.lineTo(x0 + i, s.trace[i]) : ctx.moveTo(x0, s.trace[0]);
      ctx.stroke();
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x0, y, 3, 0, TAU); ctx.fill();
      s.readout.textContent = (p.wave === "square" ? "f(t) = (4/π) Σ sin(nt)/n, n odd" : p.wave === "sawtooth" ? "f(t) = (2/π) Σ (−1)ⁿ⁺¹ sin(nt)/n" : "f(t) = (8/π²) Σ (−1)ᵏ sin(nt)/n², n = 2k+1") + "\n" + p.terms + " term" + (p.terms === 1 ? "" : "s");
    }
  };

  /* ---------- 2. Lorenz system ---------- */
  PIECES.lorenz = {
    params: { sigma: 10, rho: 28, beta: 2.667, speed: 1 },
    init: function (s) { s.x = 0.1; s.y = 0; s.z = 0; s.pts = []; },
    action: function (s, name) { if (name === "restart") this.init(s); },
    frame: function (s, dt) {
      var p = s.p, ctx = s.ctx, w = s.w, h = s.h, c = s.c;
      var steps = Math.round(8 * p.speed), hdt = 0.004;
      for (var i = 0; i < steps; i++) {
        var dx = p.sigma * (s.y - s.x), dy = s.x * (p.rho - s.z) - s.y, dz = s.x * s.y - p.beta * s.z;
        s.x += dx * hdt; s.y += dy * hdt; s.z += dz * hdt;
        s.pts.push(s.x, s.z);
      }
      if (s.pts.length > 14000) s.pts.splice(0, s.pts.length - 14000);
      var k = h / 58, ox = w / 2, oy = h - 18;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 0.8; ctx.strokeStyle = c.soft; ctx.beginPath();
      for (var j = 0; j < s.pts.length; j += 2) { var px = ox + s.pts[j] * k, py = oy - s.pts[j + 1] * k; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(ox + s.x * k, oy - s.z * k, 3, 0, TAU); ctx.fill();
      s.readout.textContent = "x = " + fmt(s.x, 2) + "\ny = " + fmt(s.y, 2) + "\nz = " + fmt(s.z, 2);
    }
  };

  /* ---------- 3. Double pendulum ---------- */
  PIECES.pendulum = {
    params: { g: 9.8, trail: 1 },
    init: function (s) { s.th1 = 2.1; s.th2 = 2.6; s.w1 = 0; s.w2 = 0; s.trail = []; s.drag = 0; },
    action: function (s, name) {
      if (name === "reset") this.init(s);
      if (name === "trail") { s.p.trail = s.p.trail ? 0 : 1; s.trail = []; return s.p.trail; }
    },
    deriv: function (st, g) {
      var m1 = 1, m2 = 1, l1 = 1, l2 = 1, th1 = st[0], th2 = st[1], w1 = st[2], w2 = st[3];
      var d = th1 - th2, den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
      var a1 = (-g * (2 * m1 + m2) * Math.sin(th1) - m2 * g * Math.sin(th1 - 2 * th2) - 2 * Math.sin(d) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(d))) / (l1 * den);
      var a2 = (2 * Math.sin(d) * (w1 * w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(th1) + w2 * w2 * l2 * m2 * Math.cos(d))) / (l2 * den);
      return [w1, w2, a1, a2];
    },
    rk4: function (s, h) {
      var st = [s.th1, s.th2, s.w1, s.w2], g = s.p.g, f = this.deriv;
      var k1 = f(st, g), k2 = f(st.map(function (v, i) { return v + h / 2 * k1[i]; }), g);
      var k3 = f(st.map(function (v, i) { return v + h / 2 * k2[i]; }), g), k4 = f(st.map(function (v, i) { return v + h * k3[i]; }), g);
      s.th1 += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); s.th2 += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      s.w1 += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); s.w2 += h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    },
    geom: function (s) {
      var L = s.h * 0.23, ox = s.w / 2, oy = s.h * 0.42;
      var x1 = ox + L * Math.sin(s.th1), y1 = oy + L * Math.cos(s.th1);
      return { L: L, ox: ox, oy: oy, x1: x1, y1: y1, x2: x1 + L * Math.sin(s.th2), y2: y1 + L * Math.cos(s.th2) };
    },
    pointer: function (s, type, x, y) {
      var g = this.geom(s);
      if (type === "down") {
        if (Math.hypot(x - g.x2, y - g.y2) < 22) s.drag = 2; else if (Math.hypot(x - g.x1, y - g.y1) < 22) s.drag = 1; else s.drag = 0;
        if (s.drag) { s.w1 = s.w2 = 0; s.trail = []; }
      } else if (type === "move" && s.drag) {
        if (s.drag === 1) { s.th1 = Math.atan2(x - g.ox, y - g.oy); }
        else { s.th2 = Math.atan2(x - g.x1, y - g.y1); }
        s.w1 = s.w2 = 0;
      } else if (type === "up") s.drag = 0;
    },
    frame: function (s, dt) {
      var ctx = s.ctx, c = s.c;
      if (!s.drag) { var n = Math.max(1, Math.round(dt * 240)); for (var i = 0; i < n; i++) this.rk4(s, Math.min(dt, 0.05) / n); }
      var g = this.geom(s);
      if (s.p.trail && !s.drag) { s.trail.push(g.x2, g.y2); if (s.trail.length > 2400) s.trail.splice(0, 2); }
      ctx.clearRect(0, 0, s.w, s.h);
      if (s.trail.length > 2) {
        ctx.lineWidth = 1; ctx.strokeStyle = c.accent; ctx.beginPath();
        for (var j = 0; j < s.trail.length; j += 2) j ? ctx.lineTo(s.trail[j], s.trail[j + 1]) : ctx.moveTo(s.trail[0], s.trail[1]);
        ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = c.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(g.ox, g.oy); ctx.lineTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2); ctx.stroke();
      ctx.fillStyle = c.soft; ctx.beginPath(); ctx.arc(g.ox, g.oy, 2.5, 0, TAU); ctx.fill();
      ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(g.x1, g.y1, 6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(g.x2, g.y2, 6, 0, TAU); ctx.fill();
      var E = -s.p.g * (2 * Math.cos(s.th1) + Math.cos(s.th2)) + 0.5 * (2 * s.w1 * s.w1 + s.w2 * s.w2 + 2 * s.w1 * s.w2 * Math.cos(s.th1 - s.th2));
      s.readout.textContent = "θ₁ = " + fmt(s.th1 % TAU, 2) + "\nθ₂ = " + fmt(s.th2 % TAU, 2) + "\nE = " + fmt(E, 2) + (s.drag ? "\n(held)" : "");
    }
  };

  /* ---------- 4. Chaos game ---------- */
  PIECES.chaos = {
    params: { sides: 3, ratio: 0.5, rule: "any" },
    N: 70000,
    init: function (s) {
      s.i = 0; s.seed = (s.seed || 0) + 1; var seed = s.seed * 7919;
      s.rand = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      var n = s.p.sides, r = Math.min(s.w, s.h) * 0.44, cx = s.w / 2, cy = s.h / 2 + (n === 3 ? r * 0.15 : 0);
      s.v = []; for (var k = 0; k < n; k++) { var a = -Math.PI / 2 + k * TAU / n; s.v.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      s.x = cx; s.y = cy; s.last = -1; s.ctx.clearRect(0, 0, s.w, s.h);
      s.ctx.fillStyle = s.c.accent; s.v.forEach(function (v) { s.ctx.beginPath(); s.ctx.arc(v[0], v[1], 2.5, 0, TAU); s.ctx.fill(); });
    },
    onChange: function (s) { this.init(s); },
    pointer: function (s, type) { if (type === "down") this.init(s); },
    frame: function (s) {
      if (s.i >= this.N) return;
      var ctx = s.ctx, n = s.v.length, r = s.p.ratio;
      ctx.fillStyle = s.c.ink; ctx.globalAlpha = 0.6;
      for (var k = 0; k < 600 && s.i < this.N; k++, s.i++) {
        var j = (s.rand() * n) | 0;
        if (s.p.rule === "noprev") { while (j === s.last) j = (s.rand() * n) | 0; }
        else if (s.p.rule === "noadj") { while (s.last >= 0 && (j === (s.last + 1) % n || j === (s.last + n - 1) % n)) j = (s.rand() * n) | 0; }
        s.x += (s.v[j][0] - s.x) * r; s.y += (s.v[j][1] - s.y) * r; s.last = j;
        if (s.i > 20) ctx.fillRect(s.x, s.y, 1, 1);
      }
      ctx.globalAlpha = 1;
      s.readout.textContent = s.i.toLocaleString() + " points\nr = " + fmt(s.p.ratio, 2) + (s.p.sides === 3 && Math.abs(s.p.ratio - 0.5) < 0.01 && s.p.rule === "any" ? "\nSierpiński triangle" : "");
    }
  };

  /* ---------- 5. Julia set ---------- */
  PIECES.julia = {
    params: { iter: 90 },
    init: function (s) {
      s.cre = -0.745; s.cim = 0.186; s.locked = true; s.dirty = true;
      s.rw = 320; s.rh = 200; s.off = document.createElement("canvas"); s.off.width = s.rw; s.off.height = s.rh;
      s.octx = s.off.getContext("2d"); s.img = s.octx.createImageData(s.rw, s.rh); s.inkRGB = toRGB(s.c.ink); s.accRGB = toRGB(s.c.accent);
    },
    onChange: function (s) { s.dirty = true; },
    onTheme: function (s) { s.inkRGB = toRGB(s.c.ink); s.accRGB = toRGB(s.c.accent); s.dirty = true; },
    pointer: function (s, type, x, y) {
      if (type === "down") { s.locked = !s.locked; if (!s.locked) { s.cre = (x / s.w) * 3.2 - 1.6; s.cim = (y / s.h) * 2 - 1; s.dirty = true; } }
      else if (type === "move" && !s.locked) { s.cre = (x / s.w) * 3.2 - 1.6; s.cim = (y / s.h) * 2 - 1; s.dirty = true; }
    },
    render: function (s) {
      var d = s.img.data, rw = s.rw, rh = s.rh, maxI = s.p.iter, cr = s.cre, ci = s.cim, ink = s.inkRGB, acc = s.accRGB, k = 0;
      for (var py = 0; py < rh; py++) {
        var y0 = (py / rh) * 2 - 1;
        for (var px = 0; px < rw; px++) {
          var x = (px / rw) * 3.2 - 1.6, y = y0, n = 0, xx = x * x, yy = y * y;
          while (n < maxI && xx + yy < 4) { y = 2 * x * y + ci; x = xx - yy + cr; xx = x * x; yy = y * y; n++; }
          var a, col;
          if (n === maxI) { a = 235; col = acc; }
          else { var sm = n + 1 - Math.log(Math.log(xx + yy) / 2) / Math.LN2; a = Math.pow(Math.max(0, sm) / maxI, 0.5) * 210; col = ink; }
          d[k++] = col[0]; d[k++] = col[1]; d[k++] = col[2]; d[k++] = a;
        }
      }
      s.octx.putImageData(s.img, 0, 0); s.dirty = false;
    },
    frame: function (s) {
      if (s.dirty) this.render(s);
      s.ctx.clearRect(0, 0, s.w, s.h); s.ctx.imageSmoothingEnabled = true; s.ctx.drawImage(s.off, 0, 0, s.w, s.h);
      s.readout.textContent = "c = " + fmt(s.cre, 3) + (s.cim < 0 ? " − " : " + ") + fmt(Math.abs(s.cim), 3) + "i\n" + s.p.iter + " iterations\n" + (s.locked ? "locked · click to steer" : "steering · click to lock");
      s.hint.textContent = s.locked ? "click, then move to change c" : "move to change c · click to lock";
    }
  };

  /* ---------- 6. Game of Life ---------- */
  PIECES.life = {
    params: { speed: 12, playing: 1 },
    cols: 72, rows: 45,
    gun: [[0,4],[0,5],[1,4],[1,5],[10,4],[10,5],[10,6],[11,3],[11,7],[12,2],[12,8],[13,2],[13,8],[14,5],[15,3],[15,7],[16,4],[16,5],[16,6],[17,5],[20,2],[20,3],[20,4],[21,2],[21,3],[21,4],[22,1],[22,5],[24,0],[24,1],[24,5],[24,6],[34,2],[34,3],[35,2],[35,3]],
    init: function (s) {
      s.g = new Uint8Array(this.cols * this.rows); s.n = new Uint8Array(this.cols * this.rows); s.gen = 0; s.acc = 0; s.paint = -1;
      var self = this; this.gun.forEach(function (c) { s.g[(c[1] + 6) * self.cols + c[0] + 4] = 1; });
    },
    action: function (s, name) {
      if (name === "play") { s.p.playing = s.p.playing ? 0 : 1; return s.p.playing; }
      if (name === "step") { this.tick(s); }
      if (name === "random") { for (var i = 0; i < s.g.length; i++) s.g[i] = Math.random() < 0.3 ? 1 : 0; s.gen = 0; }
      if (name === "clear") { s.g.fill(0); s.gen = 0; }
      if (name === "gun") { this.init(s); }
    },
    tick: function (s) {
      var c = this.cols, r = this.rows, g = s.g, n = s.n;
      for (var y = 0; y < r; y++) for (var x = 0; x < c; x++) {
        var sum = 0;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; var yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < r && xx >= 0 && xx < c) sum += g[yy * c + xx];
        }
        var a = g[y * c + x]; n[y * c + x] = (a && (sum === 2 || sum === 3)) || (!a && sum === 3) ? 1 : 0;
      }
      s.n = g; s.g = n; s.gen++;
    },
    pointer: function (s, type, x, y) {
      var cw = s.w / this.cols, ch = s.h / this.rows, cx = Math.floor(x / cw), cy = Math.floor(y / ch);
      if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) { if (type === "up") s.paint = -1; return; }
      var i = cy * this.cols + cx;
      if (type === "down") { s.paint = s.g[i] ? 0 : 1; s.g[i] = s.paint; }
      else if (type === "move" && s.paint >= 0) s.g[i] = s.paint;
      else if (type === "up") s.paint = -1;
    },
    frame: function (s, dt) {
      if (s.p.playing) { s.acc += dt * s.p.speed; while (s.acc >= 1) { this.tick(s); s.acc -= 1; } }
      var ctx = s.ctx, cw = s.w / this.cols, ch = s.h / this.rows;
      ctx.clearRect(0, 0, s.w, s.h); ctx.fillStyle = s.c.ink;
      for (var y = 0; y < this.rows; y++) for (var x = 0; x < this.cols; x++) if (s.g[y * this.cols + x]) ctx.fillRect(x * cw + 0.8, y * ch + 0.8, cw - 1.6, ch - 1.6);
      var alive = 0; for (var i = 0; i < s.g.length; i++) alive += s.g[i];
      s.readout.textContent = "generation " + s.gen + "\n" + alive + " alive" + (s.p.playing ? "" : "\npaused");
    }
  };

  /* ---------- runner ---------- */
  function mount(sec) {
    var def = PIECES[sec.getAttribute("data-piece")], stage = sec.querySelector(".stage"), canvas = stage && stage.querySelector("canvas");
    if (!def || !canvas) return;
    var s = { ctx: canvas.getContext("2d"), p: JSON.parse(JSON.stringify(def.params)), c: cssColors(), running: false, raf: 0, last: 0,
      readout: sec.querySelector(".readout") || document.createElement("div"), hint: stage.querySelector(".hint") || document.createElement("div") };

    function size() {
      var w = stage.clientWidth || 640, h = stage.clientHeight || Math.round(w * 0.625), dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); s.w = w; s.h = h; s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size(); def.init(s);

    // controls
    sec.querySelectorAll("[data-param]").forEach(function (inp) {
      var name = inp.getAttribute("data-param"), out = sec.querySelector('output[for="' + inp.id + '"]');
      var show = function () { if (out) out.textContent = inp.type === "range" ? fmt(parseFloat(inp.value), parseInt(inp.getAttribute("data-dp") || "0", 10)) : inp.value; };
      inp.value = s.p[name]; show();
      inp.addEventListener("input", function () {
        s.p[name] = inp.type === "range" ? parseFloat(inp.value) : inp.value; show();
        if (def.onChange) def.onChange(s);
      });
    });
    sec.querySelectorAll("[data-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var r = def.action && def.action(s, btn.getAttribute("data-action"));
        if (btn.hasAttribute("aria-pressed")) btn.setAttribute("aria-pressed", r ? "true" : "false");
        if (reduce) def.frame(s, 0);
      });
    });

    // pointer
    if (def.pointer) {
      var pos = function (e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * s.w / r.width, (e.clientY - r.top) * s.h / r.height]; };
      canvas.addEventListener("pointerdown", function (e) { canvas.setPointerCapture(e.pointerId); var q = pos(e); def.pointer(s, "down", q[0], q[1]); if (reduce) def.frame(s, 0); });
      canvas.addEventListener("pointermove", function (e) { var q = pos(e); def.pointer(s, "move", q[0], q[1]); if (reduce) def.frame(s, 0); });
      canvas.addEventListener("pointerup", function (e) { var q = pos(e); def.pointer(s, "up", q[0], q[1]); });
      canvas.addEventListener("pointercancel", function () { def.pointer(s, "up", -1, -1); });
    }

    function loop(now) {
      if (!s.running) return;
      var dt = Math.min(0.05, (now - s.last) / 1000 || 0.016); s.last = now;
      def.frame(s, dt); s.raf = requestAnimationFrame(loop);
    }
    function play() { if (s.running) return; s.running = true; s.last = performance.now(); s.raf = requestAnimationFrame(loop); }
    function pause() { s.running = false; cancelAnimationFrame(s.raf); }

    if (reduce) { def.frame(s, 0); }
    new IntersectionObserver(function (en) { en.forEach(function (e) { if (reduce) return; e.isIntersecting ? play() : pause(); }); }, { rootMargin: "60px" }).observe(sec);

    window.addEventListener("themechange", function () { s.c = cssColors(); if (def.onTheme) def.onTheme(s); if (def.onChange && !def.onTheme) def.onChange(s); if (reduce) def.frame(s, 0); });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { var was = s.p; size(); def.init(s); s.p = was; if (reduce) def.frame(s, 0); }, 150); });
  }

  document.addEventListener("DOMContentLoaded", function () { document.querySelectorAll(".piece[data-piece]").forEach(mount); });
})();
