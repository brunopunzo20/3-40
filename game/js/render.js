/* 3:40 — disegno: pareti, primi piani, zoom, punti cliccabili, inventario, pannelli, intro e finali. */
var Render = (function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = k => Data.IMAGES[k];
  let H = {}, busyUntil = 0, busyFlag = false, msgT;
  const api = {};
  Object.defineProperty(api, 'busy', { get: () => busyFlag || Date.now() < busyUntil });
  const hold = ms => { busyUntil = Math.max(busyUntil, Date.now() + ms); };

  const SPEAKER = on => `<svg viewBox="0 0 24 24" fill="none" stroke="#e6ded2" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#e6ded2"/>${on ? '<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>' : '<path d="M16 9l5 6M21 9l-5 6"/>'}</svg>`;

  function init(handlers) {
    H = handlers;
    $('mute').innerHTML = SPEAKER(true);
    $('hs').addEventListener('click', e => {
      const b = e.target.closest('[data-h]');
      if (!b || api.busy) return;
      hold(300);
      H.onHotspot(b.dataset.h, JSON.parse(b.dataset.r));
    });
    $('hs').addEventListener('pointerover', e => { const b = e.target.closest('[data-h]'); const t = $('tag'); if (b) { t.textContent = b.dataset.n; t.classList.add('on'); } else t.classList.remove('on'); });
    $('hs').addEventListener('pointerleave', () => $('tag').classList.remove('on'));
    $('inv').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) H.onItem(b.dataset.i); });
    $('combine').onclick = () => H.onCombine();
    $('left').onclick = () => { if (!api.busy) H.onTurn(-1); };
    $('right').onclick = () => { if (!api.busy) H.onTurn(1); };
    $('back').onclick = () => { if (!api.busy) H.onBack(); };
    $('mute').onclick = () => H.onMute && H.onMute();
    addEventListener('keydown', e => {
      if ($('panel').classList.contains('on') || $('end').classList.contains('on')) return;
      if (e.key === 'ArrowLeft') $('left').click();
      if (e.key === 'ArrowRight') $('right').click();
      if (e.key === 'Escape' || e.key === 'Backspace') $('back').click();
    });
    $('panel').addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === $('panel')) closePanel(); });
    $('end').addEventListener('click', e => { if (e.target.closest('[data-restart]')) { $('end').classList.remove('on', 'won'); $('end').style.backgroundImage = ''; H.onRestart(); } });
  }

  // ---------- scena ----------
  const handsSvg = (c, r) => {
    const pt = (deg, len) => { const a = (deg - 90) * Math.PI / 180; return [c[0] * 16 + Math.cos(a) * len * 9, c[1] * 9 + Math.sin(a) * len * 9]; };
    const [hx, hy] = pt(110, r * 0.55), [mx, my] = pt(240, r * 0.82), w = r * 9;
    return `<line x1="${c[0] * 16}" y1="${c[1] * 9}" x2="${hx}" y2="${hy}" stroke="#151210" stroke-width="${w * 0.09}" stroke-linecap="round"/>
<line x1="${c[0] * 16}" y1="${c[1] * 9}" x2="${mx}" y2="${my}" stroke="#151210" stroke-width="${w * 0.05}" stroke-linecap="round"/>
<circle cx="${c[0] * 16}" cy="${c[1] * 9}" r="${w * 0.06}" fill="#151210"/>`;
  };
  const WRITING = `<defs><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></defs>
<g transform="rotate(-4 800 450)" filter="url(#rough)" font-family="Special Elite, monospace" font-size="84" fill="#6e1510" fill-opacity=".85" text-anchor="middle">
<text x="800" y="400">L'ORA IN CUI</text><text x="800" y="520">SI SONO FERMATI TUTTI</text></g>`;

  function draw(s) {
    const cu = s.closeup && Data.CLOSEUPS[s.closeup];
    const src = img(Engine.image(s));
    if ($('bg').getAttribute('src') !== src) $('bg').setAttribute('src', src);
    $('wallname').textContent = cu ? cu.name : Data.VIEWS[s.view].name;
    $('stage').classList.toggle('closeup', !!cu);
    const spots = cu ? cu.hotspots : Data.VIEWS[s.view].hotspots;
    $('hs').innerHTML = spots.map(h => {
      const [x, y, w, hh] = h.rect;
      return `<button data-h="${h.id}" data-n="${esc(h.name)}" data-r="${JSON.stringify(h.rect)}" aria-label="${esc(h.name)}" style="left:${x + w / 2}%;top:${y + hh / 2}%;width:max(${w}%,34px);height:max(${hh}%,34px)"></button>`;
    }).join('');
    const o = Engine.overlays(s);
    let svg = '';
    if (o.clock) svg += handsSvg(o.clock.c, o.clock.r);
    if (o.writing) svg += WRITING;
    $('ov').innerHTML = (o.beam ? '<div class="beam"></div>' : '') +
      o.items.map(i => `<img src="${img(i.img)}" alt="" class="${i.glint ? 'glint' : ''}" style="left:${i.at[0]}%;top:${i.at[1]}%;width:${i.at[2]}%">`).join('') +
      (svg ? `<svg viewBox="0 0 1600 900" preserveAspectRatio="none">${svg}</svg>` : '');
    drawInv(s);
  }

  function drawInv(s) {
    $('inv').innerHTML = s.inv.map(id => `<button class="slot${s.sel.includes(id) ? ' sel' : ''}${id === 'torcia' ? ' lit' : ''}" data-i="${id}" title="${esc(Data.ITEMS[id].name)}" aria-label="${esc(Data.ITEMS[id].name)}"><img src="${img(Data.ITEMS[id].img)}" alt=""></button>`).join('');
    $('empty').style.display = s.inv.length ? 'none' : '';
    $('combine').disabled = s.sel.length < 2;
  }

  // ---------- movimenti di camera ----------
  function anim(cls, ms) {
    const c = $('cam');
    c.classList.remove('turnL', 'turnR', 'fadein');
    void c.offsetWidth;
    c.classList.add(cls);
    hold(ms);
    setTimeout(() => c.classList.remove(cls), ms);
  }
  function zoomTo(rect, then) {
    const [x, y, w, h] = rect, c = $('cam');
    const k = Math.min(3.2, Math.max(1.6, 0.75 * Math.min(100 / w, 100 / h)));
    const cx = x + w / 2, cy = y + h / 2;
    busyFlag = true;
    c.classList.add('zoom');
    c.style.transform = `translate(${50 - cx * k}%,${50 - cy * k}%) scale(${k})`;
    c.style.filter = 'brightness(.25) blur(2px)';
    setTimeout(() => {
      c.classList.remove('zoom');
      c.style.transform = ''; c.style.filter = '';
      then();
      anim('fadein', 360);
      busyFlag = false;
    }, 460);
  }
  const turn = dir => anim(dir > 0 ? 'turnR' : 'turnL', 320);
  const fade = () => anim('fadein', 360);

  // ---------- messaggi ----------
  function say(t) {
    if (!t) return;
    const m = $('msg');
    m.textContent = t; m.classList.add('on');
    clearTimeout(msgT);
    msgT = setTimeout(() => m.classList.remove('on'), Math.max(3500, t.length * 65));
  }
  const setTimer = d => { const t = $('timer'); t.textContent = d.text; t.className = d.mode; };
  const setMute = m => { $('mute').innerHTML = SPEAKER(!m); $('mute').setAttribute('aria-label', m ? 'Audio spento' : 'Audio acceso'); };

  // ---------- pannelli ----------
  function openPanel(html) { $('card').innerHTML = html + '<div><button class="btn" data-close>Chiudi</button></div>'; $('panel').classList.add('on'); }
  function closePanel() { $('panel').classList.remove('on'); $('card').onclick = null; }

  function panel(kind) {
    if (kind === 'lock') {
      const v = [0, 0, 0, 0];
      openPanel(`<h2>Lucchetto</h2><p class="note">Quattro rotelle d'ottone, fredde e unte.</p><div class="wheels">${v.map((_, i) => `<div class="wheel"><button class="btn" data-w="${i}" data-d="1" aria-label="Su">▲</button><b id="w${i}">0</b><button class="btn" data-w="${i}" data-d="-1" aria-label="Giù">▼</button></div>`).join('')}</div><button class="btn red" id="tryl">Apri</button>`);
      $('card').onclick = e => {
        const b = e.target.closest('[data-w]');
        if (b) { const i = +b.dataset.w; v[i] = (v[i] + +b.dataset.d + 10) % 10; $('w' + i).textContent = v[i]; return; }
        if (e.target.id === 'tryl') {
          const r = H.onCode('lock', v.join(''));
          if (r.ok) closePanel();
        }
      };
    } else if (kind === 'keypad') {
      let code = '';
      openPanel(`<h2>Tastierino</h2><div id="kpd">____</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`);
      const show = () => { $('kpd').textContent = (code + '____').slice(0, 4); };
      $('card').onclick = e => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        const k = b.dataset.k;
        $('kpd').classList.remove('red');
        if (k === 'C') code = '';
        else if (k === 'OK') {
          const r = H.onCode('keypad', code);
          if (r.ok) { closePanel(); return; }
          code = ''; $('kpd').classList.add('red');
        } else if (code.length < 4) code += k;
        show();
      };
    } else if (kind === 'calendar') {
      const marks = { 3: '2231', 12: '0907', 17: '7146', 25: '5512' };
      const cells = Array.from({ length: 35 }, (_, i) => { const d = i - 1; return d < 1 || d > 31 ? '<div></div>' : `<div class="${marks[d] ? 'c' : ''}">${d}${marks[d] ? `<i>${marks[d]}</i>` : ''}</div>`; }).join('');
      openPanel(`<div class="calwrap" style="background-image:url('${img('calendario')}')"><div class="calhead">OTTOBRE</div><div class="cal">${cells}</div></div><p class="note">Quattro giorni cerchiati, ognuno con un numero scritto a matita.</p>`);
    }
  }

  // ---------- intro e finali ----------
  function intro(onStart) {
    $('crawl').innerHTML = Data.TEXT.intro.map(p => `<p>${esc(p)}</p>`).join('');
    const show = () => { $('crawl').style.display = 'none'; $('skip').style.display = 'none'; $('startbox').style.display = 'block'; };
    $('crawl').addEventListener('animationend', show);
    $('skip').onclick = show;
    $('start').onclick = () => { $('intro').style.display = 'none'; onStart(); };
  }

  function end(kind, info) {
    closePanel();
    const e = $('end');
    if (kind === 'won') {
      const m = Math.floor(info.ms / 60000), sec = Math.floor(info.ms / 1000) % 60;
      e.style.backgroundImage = `url('${img('porta_aperta')}')`;
      e.classList.add('won');
      $('endcard').innerHTML = `<h2>Sei fuori</h2><p>La porta si apre su una scala buia. In cima, l'aria fredda della notte.<br>Corri. Non ti volti.</p><p>Ce l'hai fatta in ${m} minuti e ${sec} secondi.</p><button class="btn red" data-restart>Gioca di nuovo</button>`;
    } else {
      e.classList.remove('won');
      $('endcard').innerHTML = `<h2>È tornato</h2><p>${esc(Data.TEXT.lostLine)}</p><button class="btn red" data-restart>Ricomincia</button>`;
    }
    e.classList.add('on');
  }

  Object.assign(api, { init, draw, drawInv, zoomTo, turn, fade, say, setTimer, setMute, panel, closePanel, intro, end });
  return api;
})();
