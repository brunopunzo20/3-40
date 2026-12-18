/* 3:40 — effetti sulla scena: gocce dal soffitto, increspature, luce che sfarfalla, buio. */
var Fx = (function () {
  let cv, g, W = 0, H = 0, drips = null, drops = [], rings = [], dripCb = () => {}, flickCb = () => {}, raf = 0, dark;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function init(canvas, darkEl) {
    cv = canvas; g = cv.getContext('2d'); dark = darkEl;
    const ro = new ResizeObserver(() => { const r = cv.getBoundingClientRect(); W = cv.width = Math.round(r.width * devicePixelRatio); H = cv.height = Math.round(r.height * devicePixelRatio); });
    ro.observe(cv);
  }
  function start() {
    stop();
    scheduleDrip();
    scheduleFlicker();
    const loop = () => { frame(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  }
  let dT = 0, fT = 0, gen = 0;
  function stop() { gen++; cancelAnimationFrame(raf); clearTimeout(dT); clearTimeout(fT); drops = []; rings = []; if (dark) dark.style.opacity = 0; }

  // ---- gocce
  function scheduleDrip() {
    dT = setTimeout(() => {
      if (drops.length < 3) drops.push({ t: performance.now() });
      scheduleDrip();
    }, rnd(1200, 3600));
  }
  const dripsAt = d => { drips = d; };
  const onDrip = cb => { dripCb = cb; };

  function frame() {
    if (!g) return;
    g.clearRect(0, 0, W, H);
    const now = performance.now(), fall = 520;
    drops = drops.filter(d => {
      const k = (now - d.t) / fall;
      if (k >= 1) { dripCb(); if (drips) rings.push({ t: now }); return false; }
      if (drips) {
        const x = drips.from[0] / 100 * W, y0 = drips.from[1] / 100 * H, y1 = drips.to[1] / 100 * H;
        const y = y0 + (y1 - y0) * k * k;
        g.fillStyle = 'rgba(70,18,10,.9)';
        g.beginPath(); g.ellipse(x, y, W * 0.0025, W * 0.006, 0, 0, Math.PI * 2); g.fill();
      }
      return true;
    });
    if (drips) {
      const x = drips.to[0] / 100 * W, y = drips.to[1] / 100 * H;
      rings = rings.filter(r => {
        const k = (now - r.t) / 1400;
        if (k >= 1) return false;
        g.strokeStyle = `rgba(160,120,100,${0.35 * (1 - k)})`;
        g.lineWidth = Math.max(1, W * 0.0012);
        g.beginPath(); g.ellipse(x, y, W * (0.004 + 0.05 * k) * drips.size, W * (0.0015 + 0.014 * k) * drips.size, 0, 0, Math.PI * 2); g.stroke();
        return true;
      });
    } else rings = [];
  }

  // ---- luce che sfarfalla
  const onFlicker = cb => { flickCb = cb; };
  function scheduleFlicker() {
    fT = setTimeout(() => {
      const steps = Math.floor(rnd(2, 7)), my = gen;
      let i = 0;
      const step = () => {
        if (my !== gen) return;
        const off = i % 2 === 0;
        if (dark) dark.style.opacity = off ? rnd(0.45, 0.8) : 0;
        flickCb(off);
        if (++i < steps * 2) setTimeout(step, rnd(40, 160));
        else { if (dark) dark.style.opacity = 0; flickCb(false); scheduleFlicker(); }
      };
      step();
    }, rnd(4000, 12000));
  }
  function blackout(on) { gen++; clearTimeout(fT); if (dark) { dark.style.transition = 'none'; dark.style.opacity = on ? 1 : 0; } }

  return { init, start, stop, dripsAt, onDrip, onFlicker, blackout };
})();
