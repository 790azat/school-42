/* Winter theme: light falling-snow overlay.
   A single fixed <canvas> above the page; pointer-events: none, so it never blocks clicks.
   Off for prefers-reduced-motion, paused when the tab is hidden, fewer flakes on small screens. */
(function () {
  "use strict";
  if (!window.requestAnimationFrame || !document.createElement("canvas").getContext) return;
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  if (mq && mq.matches) return;

  var canvas = document.createElement("canvas");
  canvas.className = "snow-overlay";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, flakes = [], running = false, last = 0, raf = 0;

  // Pre-rendered sprites: soft round flakes and a few six-armed crystals.
  // White with a pale-blue rim so they read on both the cream background and dark photos.
  function makeDot(r) {
    var s = Math.ceil(r * 2 + 4), c = document.createElement("canvas");
    c.width = c.height = s * dpr;
    var g = c.getContext("2d"); g.scale(dpr, dpr);
    var grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r + 1);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.6, "rgba(255,255,255,.95)");
    grd.addColorStop(0.85, "rgba(170,198,225,.75)");
    grd.addColorStop(1, "rgba(170,198,225,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(s / 2, s / 2, r + 1, 0, Math.PI * 2); g.fill();
    return { img: c, size: s };
  }
  function makeCrystal(r) {
    var s = Math.ceil(r * 2 + 6), c = document.createElement("canvas");
    c.width = c.height = s * dpr;
    var g = c.getContext("2d"); g.scale(dpr, dpr);
    g.translate(s / 2, s / 2); g.lineCap = "round";
    function arms(color, w) {
      g.strokeStyle = color; g.lineWidth = w;
      for (var i = 0; i < 6; i++) {
        g.save(); g.rotate(i * Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, -r);
        g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.25, -r * 0.8);
        g.moveTo(0, -r * 0.55); g.lineTo(r * 0.25, -r * 0.8);
        g.stroke(); g.restore();
      }
    }
    arms("rgba(150,182,214,.85)", 2.6);
    arms("rgba(255,255,255,1)", 1.3);
    return { img: c, size: s };
  }
  var sprites = [makeDot(1.6), makeDot(2.4), makeDot(3.2), makeCrystal(6), makeCrystal(8)];

  function rand(a, b) { return a + Math.random() * (b - a); }
  function spawn(f, top) {
    var crystal = Math.random() < 0.18;
    f.sp = crystal ? sprites[3 + (Math.random() < 0.5 ? 0 : 1)] : sprites[Math.floor(Math.random() * 3)];
    f.x = rand(0, W);
    f.y = top ? -f.sp.size : rand(-H, H);
    f.vy = rand(18, 45) * (crystal ? 0.8 : 1);   // px per second
    f.amp = rand(10, 30); f.freq = rand(0.4, 1.1); f.ph = rand(0, Math.PI * 2);
    f.rot = rand(0, Math.PI * 2); f.vr = crystal ? rand(-0.6, 0.6) : 0;
    f.a = rand(0.55, 0.95);
    return f;
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // ~1 flake per 11,000 px², capped: about 30 on a phone, up to 110 on a big screen.
    var want = Math.max(20, Math.min(W < 700 ? 40 : 110, Math.round(W * H / 11000)));
    while (flakes.length < want) flakes.push(spawn({}, false));
    flakes.length = want;
  }

  function frame(t) {
    var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt; f.ph += f.freq * dt; f.rot += f.vr * dt;
      if (f.y > H + f.sp.size) spawn(f, true);
      var x = f.x + Math.sin(f.ph) * f.amp, h = f.sp.size / 2;
      ctx.globalAlpha = f.a;
      if (f.vr) {
        ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.rot);
        ctx.drawImage(f.sp.img, -h, -h, f.sp.size, f.sp.size); ctx.restore();
      } else {
        ctx.drawImage(f.sp.img, x - h, f.y - h, f.sp.size, f.sp.size);
      }
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }

  function start() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  if (mq) {
    var onMq = function (e) { if (e.matches) { stop(); ctx.clearRect(0, 0, W, H); canvas.style.display = "none"; } else { canvas.style.display = ""; start(); } };
    mq.addEventListener ? mq.addEventListener("change", onMq) : mq.addListener && mq.addListener(onMq);
  }
  resize();
  if (!document.hidden) start();
})();
