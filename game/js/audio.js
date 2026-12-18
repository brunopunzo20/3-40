/* 3:40 — tutto l'audio è sintetizzato qui con Web Audio. Nessun file. */
var Audio340 = (function () {
  let ctx = null, master, amb, fxBus, wet, noise, drone = [], buzz, buzzGain, muted = false;
  let hbTimer = null, hbBpm = 0;

  const now = () => ctx.currentTime;
  const live = () => ctx && ctx.state === 'running';

  function makeNoise() {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function makeVerb(sec) {
    const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const v = ctx.createConvolver(); v.buffer = b; return v;
  }
  function env(g, t, peak, a, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function osc(type, f, t, dur, peak, out, a) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    env(g, t, peak, a || 0.005, dur);
    o.connect(g).connect(out || fxBus); o.start(t); o.stop(t + (a || 0.005) + dur + 0.05);
    return o;
  }
  function noiseHit(t, dur, peak, type, freq, q, out) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    env(g, t, peak, 0.005, dur);
    s.connect(f).connect(g).connect(out || fxBus);
    s.start(t, Math.random()); s.stop(t + dur + 0.1);
    return { s, f, g };
  }

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      amb = ctx.createGain(); amb.connect(master);
      fxBus = ctx.createGain(); fxBus.connect(master);
      const verb = makeVerb(2.6); wet = ctx.createGain(); wet.gain.value = 0.35;
      fxBus.connect(verb).connect(wet).connect(master);
      noise = makeNoise();
    }
    ctx.resume();
    ambience(true);
  }
  const resume = () => (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ? ctx.resume().catch(() => {}) : Promise.resolve();
  const state = () => ctx ? ctx.state : 'none';
  function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, now(), 0.05); }

  // ---- sottofondo: drone basso + ronzio della lampadina
  function ambience(on) {
    if (!ctx) return;
    drone.forEach(n => { try { n.stop(); } catch (e) { } }); drone = [];
    if (buzz) { try { buzz.stop(); } catch (e) { } buzz = null; }
    if (!on) return;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200;
    const g = ctx.createGain(); g.gain.value = 0.16;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.07;
    lfo.connect(lg).connect(g.gain);
    [[41, 'sawtooth', 0.5], [55, 'sine', 0.9], [41.6, 'sine', 0.6]].forEach(([f, type, v]) => {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f; og.gain.value = v;
      o.connect(og).connect(lp); o.start(); drone.push(o);
    });
    lp.connect(g).connect(amb); lfo.start(); drone.push(lfo);
    buzz = ctx.createOscillator(); buzz.type = 'sawtooth'; buzz.frequency.value = 100;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 4;
    buzzGain = ctx.createGain(); buzzGain.gain.value = 0.006;
    buzz.connect(bp).connect(buzzGain).connect(amb); buzz.start();
  }
  function flickerBuzz(on) { if (ctx && buzzGain) buzzGain.gain.setTargetAtTime(on ? 0.05 : 0.006, now(), 0.01); }

  function drip() {
    if (!live()) return;
    const t = now(), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(1500 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.09);
    env(g, t, 0.22, 0.003, 0.14); o.connect(g).connect(fxBus); o.start(t); o.stop(t + 0.2);
    noiseHit(t, 0.03, 0.05, 'bandpass', 3500, 2);
  }

  // ---- suoni singoli
  function thud(t, peak) {
    osc('sine', 50, t, 0.6, peak || 0.9, fxBus, 0.005).frequency.exponentialRampToValueAtTime(32, t + 0.5);
    noiseHit(t, 0.4, (peak || 0.9) * 0.5, 'lowpass', 180, 0.7);
  }
  function metal(t) { [523, 1187, 1730, 2371].forEach((f, i) => osc('sine', f * (0.98 + Math.random() * 0.04), t + i * 0.004, 1.5, 0.12 / (i + 1))); noiseHit(t, 0.05, 0.3, 'highpass', 2000); }
  function birds(t) {
    for (let i = 0; i < 9; i++) {
      const tt = t + i * 0.12 + Math.random() * 0.1;
      const n = noiseHit(tt, 0.12, 0.25, 'bandpass', 2600 + Math.random() * 900, 3);
      const am = ctx.createOscillator(), ag = ctx.createGain(); am.frequency.value = 18 + Math.random() * 7; ag.gain.value = 0.5;
      am.connect(ag).connect(n.g.gain); am.start(tt); am.stop(tt + 0.3);
    }
    thud(t + 1.2, 0.2);
  }
  function scratch(t) {
    const n = noiseHit(t, 1.5, 0.3, 'highpass', 2500, 0.8);
    for (let i = 0; i < 20; i++) n.g.gain.setValueAtTime(0.05 + Math.random() * 0.3, t + i * 0.07);
    n.g.gain.setValueAtTime(0.0001, t + 1.45);
  }
  function silence(t) {
    const dur = 5 + Math.random() * 3;
    amb.gain.setTargetAtTime(0.0001, t, 0.01); wet.gain.setTargetAtTime(0.0001, t, 0.01);
    const ring = ctx.createOscillator(), rg = ctx.createGain(); ring.frequency.value = 9000; rg.gain.value = 0.0001;
    rg.gain.setTargetAtTime(0.025, t + 0.3, 0.8); rg.gain.setTargetAtTime(0.0001, t + dur, 0.3);
    ring.connect(rg).connect(master); ring.start(t); ring.stop(t + dur + 2);
    [18, 36].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = 0.0001;
      g.gain.setTargetAtTime(i ? 0.25 : 0.6, t + 0.5, 1); g.gain.setTargetAtTime(0.0001, t + dur, 0.3);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + 2);
    });
    amb.gain.setTargetAtTime(1, t + dur + 0.2, 0.4); wet.gain.setTargetAtTime(0.35, t + dur + 0.2, 0.4);
  }
  function pipes(t) { for (let i = 0; i < 5; i++) { const tt = t + i * (0.35 + Math.random() * 0.3); [190, 413, 677].forEach((f, j) => osc('sine', f, tt, 0.6, 0.07 / (j + 1))); } }
  function car(t) {
    const n = noiseHit(t, 6, 0.0001, 'lowpass', 300, 0.5);
    n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(0.0001, t);
    n.g.gain.exponentialRampToValueAtTime(0.35, t + 3); n.g.gain.exponentialRampToValueAtTime(0.0001, t + 6);
    const o = osc('sawtooth', 38, t, 6, 0.0001); o.frequency.linearRampToValueAtTime(30, t + 6);
  }
  function steps(t) { for (let i = 0; i < 6; i++) thud(t + i * 0.6, 0.5 - i * 0.06); }
  function door(t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(120, t + 1.2);
    env(g, t, 0.05, 0.3, 1); o.connect(g).connect(fxBus); o.start(t); o.stop(t + 1.5);
    thud(t + 1.4, 1);
  }
  function lockClick() { if (!live()) return; const t = now(); metal(t); noiseHit(t + 0.25, 0.08, 0.6, 'bandpass', 1800, 2); thud(t + 0.3, 0.4); }

  function event(kind) { if (!live()) return; ({ pipes, car, steps, door })[kind](now() + 0.05); }
  function scare(kind) { if (!live()) return; ({ thud, metal, birds, scratch, silence })[kind](now() + 0.05); }

  // ---- battito: lub-dub, si adatta al bpm corrente
  function beat() {
    if (!ctx || !hbBpm) { hbTimer = null; return; }
    hbTimer = setTimeout(beat, 60000 / hbBpm);
    if (!live()) return;
    const t = now();
    osc('sine', 45, t, 0.18, 0.7, master); osc('sine', 40, t + 0.22, 0.2, 0.5, master);
  }
  function heartbeat(bpm) { hbBpm = bpm; if (bpm && !hbTimer) beat(); }

  function jumpscare() {
    if (!live()) return;
    const t = now(), shaper = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 8); }
    shaper.curve = curve;
    const g = ctx.createGain(); env(g, t, 0.9, 0.01, 1.3);
    shaper.connect(g).connect(master);
    [400, 610, 870].forEach(f => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.6, t + 1.2);
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 28; vg.gain.value = f * 0.08;
      v.connect(vg).connect(o.frequency); o.connect(shaper); o.start(t); v.start(t); o.stop(t + 1.4); v.stop(t + 1.4);
    });
    noiseHit(t, 1.2, 0.6, 'highpass', 800, 0.5, master);
    thud(t, 1);
  }

  function stopAll() { heartbeat(0); ambience(false); }

  return { start, resume, state, setMuted, flickerBuzz, drip, event, scare, heartbeat, jumpscare, lockClick, stopAll, get muted() { return muted; } };
})();
