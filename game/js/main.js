/* 3:40 — collega regole, disegno, audio ed effetti. */
(function () {
  const q = new URLSearchParams(location.search);
  const DUR = +q.get('dur') > 0 ? +q.get('dur') * 1000 : Engine.DUR_MS; // solo per i test
  let S = null;
  const log = [];

  function begin() {
    S = Engine.create();
    Engine.start(S, Date.now(), DUR);
    Render.draw(S);
    Render.fade();
    Render.say(Data.TEXT.start);
  }

  function win() { Render.end('won', { ms: Date.now() - S.t0 }); }
  function lose() { log.push('lost'); Render.end('lost'); }

  const handlers = {
    onHotspot(id, rect) {
      if (!S || S.phase !== 'play') return;
      const r = Engine.click(S, id);
      if (r.zoom) Render.zoomTo(rect, () => Render.draw(S));
      else {
        Render.draw(S);
        if (r.open) Render.panel(r.open);
      }
      Render.say(r.msg);
      if (r.won) win();
    },
    onItem(id) { const r = Engine.select(S, id); Render.drawInv(S); Render.say(r.msg); },
    onCombine() { const r = Engine.combine(S); Render.draw(S); Render.say(r.msg); },
    onTurn(dir) { if (S.closeup) return; Engine.turn(S, dir); Render.draw(S); Render.turn(dir); },
    onBack() { if (!S.closeup) return; Engine.back(S); Render.draw(S); Render.fade(); },
    onCode(kind, code) {
      const r = Engine.enterCode(S, kind, code);
      Render.draw(S);
      Render.say(r.msg);
      if (r.won) win();
      return r;
    },
    onRestart() { begin(); }
  };

  function tick() {
    if (!S || S.phase !== 'play') return;
    const now = Date.now();
    Engine.update(S, now);
    if (S.phase === 'lost') { lose(); return; }
    Render.setTimer(Timer.display(Engine.timeLeft(S, now)));
  }

  Render.init(handlers);
  Render.intro(begin);
  setInterval(tick, 250);

  window.__340 = { get state() { return S; }, get busy() { return Render.busy; }, events: log, redraw() { Render.draw(S); } };
})();
