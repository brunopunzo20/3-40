/* 3:40 — quando arrivano i rumori: scaletta fissa + spaventi casuali. */
var Scares = (function () {
  const D = typeof Data !== 'undefined' ? Data : require('./data.js');
  const KINDS = ['thud', 'metal', 'birds', 'scratch', 'silence'];
  const LAST = 3540000, CLEAR = 60000;

  function nextRandom(sch, from) {
    let t = from + 90000 + Math.floor(sch.rng() * 150001);
    for (let moved = true; moved;) {
      moved = false;
      for (const ev of D.TIMELINE) if (Math.abs(t - ev.atMs) < CLEAR) { t = ev.atMs + CLEAR; moved = true; }
    }
    return t;
  }
  function create(rng) {
    const sch = { rng: rng || Math.random, last: -1, fired: new Set(), prevKind: null };
    sch.next = nextRandom(sch, 0);
    return sch;
  }
  function due(sch, t) {
    const out = [];
    if (t <= sch.last) return out;
    D.TIMELINE.forEach((ev, i) => { if (!sch.fired.has(i) && ev.atMs <= t) { sch.fired.add(i); out.push(ev.kind); } });
    while (sch.next <= t && sch.next <= LAST) {
      let k;
      do k = KINDS[Math.floor(sch.rng() * KINDS.length)]; while (k === sch.prevKind);
      sch.prevKind = k;
      out.push(k);
      sch.next = nextRandom(sch, sch.next);
    }
    sch.last = t;
    return out;
  }
  // Ritorno dopo una pausa lunga: segna come passati gli eventi persi senza suonarli.
  function skip(sch, t) {
    D.TIMELINE.forEach((ev, i) => { if (ev.atMs <= t) sch.fired.add(i); });
    if (sch.next <= t) sch.next = nextRandom(sch, t);
    sch.last = t;
  }
  const api = { create, due, skip, KINDS };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
