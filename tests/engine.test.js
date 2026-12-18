const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../game/js/data.js');
const Engine = require('../game/js/engine.js');

const WALLS = ['nord', 'est', 'sud', 'ovest'];

function goto(s, view) { Engine.back(s); while (s.view !== view) Engine.turn(s, 1); }
// Click a wall hotspot; if it zooms, optionally click a hotspot inside the close-up.
function tap(s, view, hs, inner) {
  goto(s, view);
  const r = Engine.click(s, hs);
  return inner ? Engine.click(s, inner) : r;
}
function use(s, item, view, hs, inner) {
  goto(s, view);
  let r = Engine.click(s, hs);
  if (inner) { Engine.select(s, item); r = Engine.click(s, inner); }
  else { Engine.select(s, item); r = Engine.click(s, hs); }
  return r;
}
function combine(s, ...ids) { s.sel = []; ids.forEach(i => Engine.select(s, i)); return Engine.combine(s); }
function fresh() { const s = Engine.create(); Engine.start(s, 0); return s; }

function solve(s, { codeFirst = false } = {}) {
  tap(s, 'sud', 'materasso', 'molla');
  tap(s, 'sud', 'brandina', 'sotto_branda');
  use(s, 'moneta', 'ovest', 'orologio', 'orologio_int');
  tap(s, 'ovest', 'orologio', 'orologio_int');
  tap(s, 'ovest', 'bacheca', 'foto_strappata');
  tap(s, 'est', 'cassetto', 'cassetto_int');
  tap(s, 'est', 'cassetto', 'cassetto_int');
  combine(s, 'batterie', 'torcia_scarica');
  use(s, 'torcia', 'nord', 'tavolo', 'sotto_tavolo');
  tap(s, 'nord', 'tavolo', 'sotto_tavolo');
  use(s, 'torcia', 'nord', 'muro', 'graffi');
  combine(s, 'foto_a', 'foto_b', 'nastro');
  const r = tap(s, 'sud', 'baule', 'baule_int');
  assert.equal(r.open, 'lock');
  assert.equal(Engine.enterCode(s, 'lock', '7146').ok, true);
  tap(s, 'sud', 'baule', 'baule_int');
  tap(s, 'nord', 'sedia');
  use(s, 'chiave_inglese', 'nord', 'grata', 'grata_vano');
  tap(s, 'nord', 'grata', 'grata_vano');
  combine(s, 'calamita', 'filo', 'spago');
  use(s, 'pesca', 'est', 'lavandino', 'scarico');
  if (codeFirst) {
    const c = Engine.enterCode(s, 'keypad', '0340');
    assert.equal(c.ok, true);
    assert.match(c.msg, /serratura/);
    return use(s, 'chiave_porta', 'nord', 'porta', 'serratura');
  }
  use(s, 'chiave_porta', 'nord', 'porta', 'serratura');
  return Engine.enterCode(s, 'keypad', '0340');
}

test('full solution wins', () => {
  const s = fresh();
  const r = solve(s);
  assert.equal(r.won, true);
  assert.equal(s.phase, 'won');
  assert.deepEqual([...s.inv].sort(), ['foto', 'torcia']);
});

test('keypad before key then key wins', () => {
  const s = fresh();
  const r = solve(s, { codeFirst: true });
  assert.equal(r.won, true);
  assert.equal(s.phase, 'won');
});

test('combine order irrelevant', () => {
  const s = fresh();
  s.inv = ['foto_a', 'foto_b', 'nastro'];
  combine(s, 'nastro', 'foto_b', 'foto_a');
  assert.deepEqual(s.inv, ['foto']);
  assert.deepEqual(s.sel, []);
});

test('partial recipe message', () => {
  const s = fresh();
  s.inv = ['foto_a', 'nastro'];
  const r = combine(s, 'foto_a', 'nastro');
  assert.equal(r.msg, 'Sembrano andare insieme, ma manca ancora qualcosa.');
  assert.deepEqual(s.inv, ['foto_a', 'nastro']);
});

test('wrong combo message', () => {
  const s = fresh();
  s.inv = ['moneta', 'nastro'];
  assert.equal(combine(s, 'moneta', 'nastro').msg, 'Non ha senso combinarli.');
});

test('wrong code', () => {
  const s = fresh();
  assert.equal(Engine.enterCode(s, 'lock', '0000').ok, false);
  assert.ok(!s.f.chest);
  assert.equal(Engine.image(Object.assign(s, { closeup: 'baule' })), 'baule_chiuso');
});

test('click zoom hotspot keeps selection', () => {
  const s = fresh();
  s.inv = ['moneta'];
  goto(s, 'ovest');
  Engine.select(s, 'moneta');
  const r = Engine.click(s, 'orologio');
  assert.equal(r.zoom, 'orologio');
  assert.equal(s.closeup, 'orologio');
  assert.deepEqual(s.sel, ['moneta']);
});

test('more than one selected item on a hotspot asks to combine', () => {
  const s = fresh();
  s.inv = ['moneta', 'nastro'];
  goto(s, 'nord');
  Engine.select(s, 'moneta'); Engine.select(s, 'nastro');
  assert.equal(Engine.click(s, 'sedia').msg, 'Usa un oggetto alla volta. Per unirli premi Combina.');
});

test('grata needs chair', () => {
  const s = fresh();
  goto(s, 'nord');
  const r = Engine.click(s, 'grata');
  assert.equal(r.zoom, undefined);
  assert.equal(s.closeup, null);
  assert.equal(r.msg, 'Una grata di ventilazione avvitata in alto. Troppo in alto per arrivarci.');
});

test('turn goes clockwise and wraps', () => {
  const s = fresh();
  Engine.turn(s, 1); assert.equal(s.view, 'est');
  Engine.turn(s, -1); Engine.turn(s, -1); assert.equal(s.view, 'ovest');
});

test('update past deadline → lost', () => {
  const s = Engine.create();
  Engine.start(s, 0);
  Engine.update(s, 3600000);
  assert.equal(s.phase, 'lost');
  assert.equal(Engine.timeLeft(s, 3600000), 0);
  assert.equal(Engine.timeLeft(s, 9999999), 0);
});

// ---------- exhaustive reachability ----------
const clone = s => JSON.parse(JSON.stringify(s));
const key = s => JSON.stringify({ f: Object.keys(s.f).sort().map(k => [k, s.f[k]]), inv: [...s.inv].sort(), won: s.phase === 'won' });

function successors(s0) {
  const out = [];
  const tryAct = fn => { const s = clone(s0); s.sel = []; fn(s); s.sel = []; Engine.back(s); s.view = 'nord'; out.push(s); };
  for (const w of WALLS) {
    for (const h of Data.VIEWS[w].hotspots) {
      const items = [null, ...s0.inv];
      for (const it of items) {
        tryAct(s => {
          goto(s, w);
          if (h.zoom) {
            const r = Engine.click(s, h.id);
            if (!r.zoom) return;
            for (const _ of [0]) { /* inner handled below */ }
          } else {
            if (it) Engine.select(s, it);
            Engine.click(s, h.id);
          }
        });
        if (h.zoom) {
          for (const inner of Data.CLOSEUPS[h.zoom].hotspots) {
            tryAct(s => {
              goto(s, w);
              const r = Engine.click(s, h.id);
              if (!r.zoom) return;
              if (it) Engine.select(s, it);
              Engine.click(s, inner.id);
            });
          }
        }
      }
    }
  }
  for (const r of Data.RECIPES) {
    if (r.in.every(i => s0.inv.includes(i))) tryAct(s => { r.in.forEach(i => Engine.select(s, i)); Engine.combine(s); });
  }
  tryAct(s => Engine.enterCode(s, 'lock', '7146'));
  tryAct(s => Engine.enterCode(s, 'keypad', '0340'));
  return out;
}

function explore() {
  const start = fresh();
  const nodes = new Map([[key(start), start]]);
  const edges = new Map();
  const queue = [start];
  while (queue.length) {
    const s = queue.shift();
    const k = key(s);
    const next = new Set();
    if (s.phase !== 'won') {
      for (const n of successors(s)) {
        const nk = key(n);
        next.add(nk);
        if (!nodes.has(nk)) {
          nodes.set(nk, n);
          queue.push(n);
          if (nodes.size > 20000) throw new Error('state space too large');
        }
      }
    }
    edges.set(k, next);
  }
  return { nodes, edges };
}

test('no soft-lock: win reachable from every reachable state', () => {
  const { nodes, edges } = explore();
  const rev = new Map([...nodes.keys()].map(k => [k, []]));
  for (const [k, ns] of edges) for (const n of ns) rev.get(n).push(k);
  const good = new Set([...nodes].filter(([, s]) => s.phase === 'won').map(([k]) => k));
  assert.ok(good.size > 0, 'win must be reachable');
  const q = [...good];
  while (q.length) { const k = q.shift(); for (const p of rev.get(k)) if (!good.has(p)) { good.add(p); q.push(p); } }
  const stuck = [...nodes.keys()].filter(k => !good.has(k));
  assert.equal(stuck.length, 0, 'stuck states: ' + stuck.slice(0, 3).join('\n'));
});

module.exports = { explore, solve, fresh };

test('every image key used by Engine.image exists in Data.IMAGES', () => {
  const { nodes } = explore();
  const used = new Set(['jumpscare', 'porta_aperta', 'calendario']);
  for (const [, s0] of nodes) {
    for (const w of WALLS) {
      const s = clone(s0); s.closeup = null; s.view = w; used.add(Engine.image(s));
      for (const id of Object.keys(Data.CLOSEUPS)) {
        s.closeup = id; used.add(Engine.image(s));
        Engine.overlays(s).items.forEach(o => used.add(o.img));
      }
    }
  }
  Object.values(Data.ITEMS).forEach(i => used.add(i.img));
  const missing = [...used].filter(k => !(k in Data.IMAGES));
  assert.deepEqual(missing, []);
  assert.equal(Object.keys(Data.IMAGES).length, 39);
});
