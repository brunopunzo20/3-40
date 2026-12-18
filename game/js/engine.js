/* 3:40 — regole del gioco. Nessun DOM: solo stato e logica. */
var Engine = (function () {
  const D = typeof Data !== 'undefined' ? Data : require('./data.js');
  const DUR_MS = 3600000;

  const create = () => ({ view: 'nord', closeup: null, inv: [], sel: [], f: {}, t0: 0, phase: 'intro', dur: DUR_MS });
  function start(s, now, dur) { s.phase = 'play'; s.t0 = now; if (dur) s.dur = dur; }

  function turn(s, dir) {
    if (s.closeup) return;
    const i = D.WALLS.indexOf(s.view);
    s.view = D.WALLS[(i + (dir > 0 ? 1 : 3)) % 4];
  }
  function back(s) { s.closeup = null; }

  const take = (s, id) => { if (!s.inv.includes(id)) s.inv.push(id); };
  const drop = (s, id) => { s.inv = s.inv.filter(x => x !== id); s.sel = s.sel.filter(x => x !== id); };

  function select(s, id) {
    if (!s.inv.includes(id)) return { msg: '' };
    if (s.sel.includes(id)) { s.sel = s.sel.filter(x => x !== id); return { msg: '' }; }
    s.sel.push(id);
    return { msg: D.ITEMS[id].desc };
  }

  function no(s, it) {
    const n = D.TEXT.no;
    return D.ITEMS[it].name + ': ' + n[(it.length + s.inv.length) % n.length];
  }

  // Ogni regola: (s, it) → risultato. it = oggetto selezionato o null.
  const RULES = {
    // ---- parete nord
    sedia(s, it) {
      if (it) return { msg: no(s, it) };
      if (!s.f.chair) { s.f.chair = 1; return { msg: 'Trascini la sedia sotto la grata. Lo stridio rimbomba nel cemento. Trattieni il fiato e ascolti. Niente.' }; }
      return { msg: 'La sedia è sotto la grata. Ci puoi salire.' };
    },
    serratura(s, it) {
      if (it === 'chiave_porta') {
        drop(s, it); s.f.unlocked = 1;
        if (s.f.code) return win(s);
        return { msg: 'La chiave gira con uno scatto pesante. La serratura è aperta. Resta il tastierino.' };
      }
      if (it) return { msg: no(s, it) };
      return { msg: s.f.unlocked ? 'La serratura è aperta.' : 'Una serratura blindata. Serve la chiave.' };
    },
    tastierino(s, it) { if (it) return { msg: no(s, it) }; return { open: 'keypad' }; },
    biglietto(s, it) {
      if (it) return { msg: no(s, it) };
      return { msg: '«Torno tra un\'ora. Non andare da nessuna parte.» La calligrafia è ordinata. Quasi gentile.' };
    },
    grata_vano(s, it) {
      if (!s.f.grata) {
        if (it === 'chiave_inglese') { drop(s, it); s.f.grata = 1; return { msg: 'In piedi sulla sedia sviti i quattro bulloni. La grata cade con un clangore. Dentro c\'è qualcosa.' }; }
        if (it) return { msg: no(s, it) };
        return { msg: 'Quattro bulloni arrugginiti. A mani nude non girano.' };
      }
      if (it) return { msg: no(s, it) };
      if (!s.f.spago) { s.f.spago = 1; take(s, 'spago'); return { msg: 'Tra le piume e la polvere trovi un gomitolo di spago.' }; }
      return { msg: 'Il condotto è troppo stretto per passarci. Da lì dentro arriva un odore dolciastro.' };
    },
    graffi(s, it) {
      if (it === 'torcia') { s.f.writing = 1; return { msg: 'Alla luce della torcia i graffi diventano lettere.' }; }
      if (it) return { msg: no(s, it) };
      return { msg: s.f.writing ? '«L\'ora in cui si sono fermati tutti». Graffiato con le unghie. Qualcuno prima di te.' : 'Graffi profondi nel cemento. È troppo buio per capire cosa siano.' };
    },
    sotto_tavolo(s, it) {
      if (!s.f.lit) {
        if (it === 'torcia') { s.f.lit = 1; return { msg: 'Punti la torcia sotto il tavolo: c\'è qualcosa attaccato col nastro sotto il piano.' }; }
        if (it) return { msg: no(s, it) };
        return { msg: 'Sotto il tavolo è buio pesto. Non ci metteresti la mano alla cieca.' };
      }
      if (it) return { msg: no(s, it) };
      if (!s.f.halfA) { s.f.halfA = 1; take(s, 'foto_a'); take(s, 'nastro'); return { msg: 'Stacchi una mezza fotografia e il rotolo di nastro adesivo che la teneva.' }; }
      return { msg: 'Sotto il tavolo non c\'è altro. Solo macchie scure nel legno.' };
    },
    liquido(s, it) {
      if (it) return { msg: 'Non vuoi immergere niente lì dentro.' };
      return { msg: 'Denso. Scuro. Tiepido. Cade dal soffitto, goccia dopo goccia. Non vuoi sapere cosa c\'è sopra.' };
    },
    // ---- parete est
    attrezzi(s, it) { if (it) return { msg: no(s, it) }; return { msg: 'Le sagome degli attrezzi disegnate col pennarello. Martello, seghetto, coltelli. Li ha portati via tutti.' }; },
    rubinetto(s, it) { if (it) return { msg: no(s, it) }; return { msg: 'Il rubinetto gocciola. Ogni goccia sembra un secondo che se ne va.' }; },
    cassetto_int(s, it) {
      if (it) return { msg: no(s, it) };
      if (!s.f.drawer) { s.f.drawer = 1; return { msg: 'Il cassetto si apre con uno scricchiolio. Dentro c\'è una torcia.' }; }
      if (!s.f.drawerTaken) { s.f.drawerTaken = 1; take(s, 'torcia_scarica'); return { msg: 'Prendi la torcia. Premi il pulsante: niente. Le batterie sono state tolte.' }; }
      return { msg: 'Il cassetto è vuoto.' };
    },
    scarico(s, it) {
      if (s.f.key) return { msg: it ? no(s, it) : 'Lo scarico ora è vuoto. Ne sale un odore marcio.' };
      if (it === 'pesca') { drop(s, it); s.f.key = 1; take(s, 'chiave_porta'); return { msg: 'Cali la calamita nello scarico… clic. Tiri su piano piano: una chiave!' }; }
      if (it === 'filo') return { msg: 'Il filo è troppo morbido: la chiave scivola via. Ti servirebbe qualcosa che la attiri.' };
      if (it === 'calamita') return { msg: 'La calamita la attirerebbe, ma da sola non arriva così in fondo.' };
      if (it === 'spago') return { msg: 'Lo spago da solo non tira su niente.' };
      if (it) return { msg: no(s, it) };
      return { msg: 'Qualcosa luccica in fondo allo scarico. Una chiave? Le dita non ci arrivano.' };
    },
    // ---- parete sud
    catena(s, it) { if (it) return { msg: no(s, it) }; return { msg: 'La catena fissata al muro. La caviglia ti fa ancora male. Stavolta non ti ha legato bene.' }; },
    molla(s, it) {
      if (it) return { msg: no(s, it) };
      if (!s.f.filo) { s.f.filo = 1; take(s, 'filo'); return { msg: 'Una molla rotta spunta dal materasso. La stacchi: un pezzo di filo di ferro.' }; }
      return { msg: 'Il materasso dove ti sei svegliato. È ancora caldo. Odora di umido e di paura.' };
    },
    sotto_branda(s, it) {
      if (it) return { msg: no(s, it) };
      if (!s.f.coin) { s.f.coin = 1; take(s, 'moneta'); return { msg: 'Tastando sotto la brandina trovi una moneta. E dei capelli. Tanti capelli.' }; }
      return { msg: 'Solo polvere e capelli.' };
    },
    baule_int(s, it) {
      if (!s.f.chest) { if (it) return { msg: no(s, it) }; return { open: 'lock' }; }
      if (it) return { msg: no(s, it) };
      if (!s.f.chestTaken) { s.f.chestTaken = 1; take(s, 'chiave_inglese'); take(s, 'calamita'); return { msg: 'Tra corde e sacchi trovi una chiave inglese e una calamita.' }; }
      return { msg: 'Corde, sacchi, fascette. Meglio non chiedersi a cosa servano.' };
    },
    // ---- parete ovest
    foto_strappata(s, it) {
      if (it) return { msg: 'Non è il momento di rimettere a posto le cose.' };
      if (!s.f.halfB) { s.f.halfB = 1; take(s, 'foto_b'); return { msg: 'Una delle foto è strappata a metà. Stacchi la metà rimasta.' }; }
      return { msg: 'Dodici foto. Dodici persone. Nessuna è tornata a casa.' };
    },
    orologio_int(s, it) {
      if (!s.f.clock) {
        if (it === 'moneta') { drop(s, it); s.f.clock = 1; return { msg: 'Stacchi l\'orologio e usi la moneta come cacciavite. Il retro si apre: dentro ci sono due batterie.' }; }
        if (it) return { msg: no(s, it) };
        return { msg: 'Un orologio fermo alle 3:40. Sul retro, una vite a taglio.' };
      }
      if (it) return { msg: no(s, it) };
      if (!s.f.batt) { s.f.batt = 1; take(s, 'batterie'); return { msg: 'Prendi le batterie.' }; }
      return { msg: 'Fermo alle 3:40. Ora non ha più nemmeno le batterie.' };
    },
    calendario(s, it) { if (it) return { msg: no(s, it) }; return { open: 'calendar' }; }
  };

  function win(s) { s.phase = 'won'; return { won: true, msg: 'La porta si apre.' }; }

  function click(s, id) {
    if (s.phase !== 'play') return {};
    if (!s.closeup) {
      const h = D.VIEWS[s.view].hotspots.find(x => x.id === id);
      if (!h) return {};
      if (h.zoom) {
        if (h.id === 'grata' && !s.f.chair) return { msg: 'Una grata di ventilazione avvitata in alto. Troppo in alto per arrivarci.' };
        s.closeup = h.zoom;
        return { zoom: h.zoom };
      }
    } else if (!D.CLOSEUPS[s.closeup].hotspots.some(x => x.id === id)) return {};
    if (s.sel.length > 1) return { msg: D.TEXT.tooMany };
    const it = s.sel[0] || null;
    const r = RULES[id](s, it);
    if (it) s.sel = [];
    return r;
  }

  function combine(s) {
    const sel = s.sel.slice().sort();
    const r = D.RECIPES.find(r => r.in.length === sel.length && r.in.every((x, i) => x === sel[i]));
    if (r) { r.in.forEach(i => drop(s, i)); take(s, r.out); s.sel = []; return { msg: r.msg, made: r.out }; }
    const part = D.RECIPES.some(r => sel.every(x => r.in.includes(x)));
    return { msg: part ? D.TEXT.partial : D.TEXT.noCombo };
  }

  function enterCode(s, kind, code) {
    if (kind === 'lock') {
      if (code === '7146') { s.f.chest = 1; return { ok: true, msg: 'Clac. Il lucchetto si apre e il coperchio del baule si solleva.' }; }
      return { ok: false, msg: 'Il lucchetto non si muove.' };
    }
    if (code === '0340' || code === '1540') {
      s.f.code = 1;
      if (s.f.unlocked) return Object.assign(win(s), { ok: true });
      return { ok: true, msg: 'Luce verde. Ma la serratura a chiave è ancora chiusa.' };
    }
    return { ok: false, msg: 'Bip. Luce rossa.' };
  }

  const timeLeft = (s, now) => Math.max(0, s.dur - (now - s.t0));
  function update(s, now) { if (s.phase === 'play' && timeLeft(s, now) <= 0) s.phase = 'lost'; }

  const image = s => s.closeup ? D.CLOSEUPS[s.closeup].image(s.f) : 'parete_' + s.view;

  function overlays(s) {
    const o = { items: [] };
    if (s.closeup) {
      const c = D.CLOSEUPS[s.closeup];
      (c.items || []).forEach(x => { if (x.when(s.f)) o.items.push({ item: x.item, img: D.ITEMS[x.item].img, at: x.at, glint: !!x.glint }); });
      if (s.closeup === 'orologio' && !s.f.clock) o.clock = D.CLOCK.orologio;
      if (s.closeup === 'muro' && s.f.writing) { o.writing = true; o.beam = true; }
      if (s.closeup === 'tavolo' && s.f.lit) o.beam = true;
      if (s.closeup === 'calendario') o.calendar = true;
    } else if (s.view === 'ovest') o.clock = D.CLOCK.ovest;
    return o;
  }

  const api = { DUR_MS, create, start, turn, back, select, click, combine, enterCode, timeLeft, update, image, overlays };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
