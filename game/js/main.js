/* 3:40 — collega regole, disegno, audio ed effetti. */
(function () {
  const q = new URLSearchParams(location.search);
  const DUR = +q.get('dur') > 0 ? +q.get('dur') * 1000 : Engine.DUR_MS; // solo per i test
  let S = null, sched = null, hbOn = false;
  const log = [];

  function draw() {
    Render.draw(S);
    Fx.dripsAt(Data.DRIPS[S.closeup || S.view] || null);
  }

  function begin() {
    S = Engine.create();
    Engine.start(S, Date.now(), DUR);
    sched = Scares.create();
    hbOn = false;
    Audio340.start();
    Fx.start();
    draw();
    Render.fade();
    Render.say(Data.TEXT.start);
  }

  function win() {
    Audio340.stopAll();
    Fx.stop();
    Audio340.event('door');
    Render.end('won', { ms: Date.now() - S.t0 });
  }

  // Tempo scaduto: serratura, buio, lui (400 ms), urlo, buio, frase.
  function lose() {
    Render.closePanel();
    Audio340.stopAll();
    Fx.stop();
    Audio340.lockClick();
    setTimeout(() => Fx.blackout(true), 900);
    setTimeout(() => {
      const sc = document.getElementById('scare');
      sc.querySelector('img').src = Data.IMAGES.jumpscare;
      sc.classList.add('on');
      Audio340.jumpscare();
      log.push('jumpscare');
      setTimeout(() => sc.classList.remove('on'), 400);
    }, 2200);
    setTimeout(() => { Fx.blackout(false); Render.end('lost'); }, 4000);
  }

  const handlers = {
    onHotspot(id, rect) {
      if (!S || S.phase !== 'play') return;
      const r = Engine.click(S, id);
      if (r.zoom) Render.zoomTo(rect, draw);
      else {
        draw();
        if (r.open) Render.panel(r.open);
      }
      Render.say(r.msg);
      if (r.won) win();
    },
    onItem(id) { const r = Engine.select(S, id); Render.drawInv(S); Render.say(r.msg); },
    onCombine() { const r = Engine.combine(S); draw(); Render.say(r.msg); },
    onTurn(dir) { if (S.closeup) return; Engine.turn(S, dir); draw(); Render.turn(dir); },
    onBack() { if (!S.closeup) return; Engine.back(S); draw(); Render.fade(); },
    onCode(kind, code) {
      const r = Engine.enterCode(S, kind, code);
      draw();
      Render.say(r.msg);
      if (r.won) win();
      return r;
    },
    onMute() { Audio340.setMuted(!Audio340.muted); Render.setMute(Audio340.muted); },
    onRestart() { begin(); }
  };

  function tick() {
    if (!S || S.phase !== 'play') return;
    const now = Date.now();
    Engine.update(S, now);
    if (S.phase === 'lost') { lose(); return; }
    const left = Engine.timeLeft(S, now);
    Render.setTimer(Timer.display(left));
    const bpm = Timer.bpm(left);
    Audio340.heartbeat(bpm);
    if (bpm && !hbOn) { hbOn = true; log.push('heartbeat'); }
    // in prova (?dur) la scaletta si comprime nella durata scelta
    const elapsed = (now - S.t0) * (Engine.DUR_MS / DUR);
    for (const k of Scares.due(sched, elapsed)) {
      log.push(k);
      if (Data.TIMELINE.some(e => e.kind === k)) Audio340.event(k); else Audio340.scare(k);
    }
  }

  Render.init(handlers);
  Fx.init(document.getElementById('fx'), document.getElementById('dark'));
  Fx.onDrip(() => Audio340.drip());
  Fx.onFlicker(on => Audio340.flickerBuzz(on));
  Render.intro(begin);
  addEventListener('pointerdown', () => Audio340.resume(), true);
  setInterval(tick, 250);

  // Installazione: suggerimento adatto al dispositivo, registrazione del service worker.
  (function install() {
    const box = document.getElementById('install');
    const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
    if (standalone || !box) return;
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) box.textContent = 'Per installarlo su iPhone: apri il link in Safari (se sei in WhatsApp, tocca i tre puntini e scegli Safari), poi Condividi → Aggiungi alla schermata Home.';
    else if (/Android/.test(ua)) box.textContent = 'Per installarlo: menu ⋮ del browser → Installa app (o Aggiungi a schermata Home).';
    else box.textContent = 'Puoi installarlo dal pulsante di installazione nella barra degli indirizzi del browser.';
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      const b = document.createElement('button');
      b.className = 'btn'; b.textContent = 'Installa il gioco';
      b.onclick = () => { e.prompt(); b.remove(); };
      box.textContent = ''; box.appendChild(b);
    });
  })();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});

  window.__340 = { get state() { return S; }, get busy() { return Render.busy; }, events: log, redraw() { draw(); }, audioState: () => Audio340.state() };
})();
