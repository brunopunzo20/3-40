// Prova dell'interfaccia: gioca la partita intera solo con i clic, come un giocatore.
// Uso: node tests/ui.smoke.js [url]   (default: game/index.html via file://)
const { chromium } = require('playwright');
const path = require('path');

const GAME = 'file://' + path.join(__dirname, '..', 'game', 'index.html');
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };

async function idle(p) { await p.waitForFunction(() => window.__340 && !window.__340.busy, null, { timeout: 5000 }); }
async function startGame(p) {
  await p.click('#skip');
  await p.click('#start');
  await idle(p);
}
async function goto(p, w) {
  if (await p.evaluate(() => !!__340.state.closeup)) { await p.click('#back'); await idle(p); }
  for (let i = 0; i < 4 && (await p.evaluate(() => __340.state.view)) !== w; i++) { await p.click('#right'); await idle(p); }
  ok((await p.evaluate(() => __340.state.view)) === w, 'reach wall ' + w);
}
async function hs(p, id) { await p.click(`[data-h="${id}"]`); await idle(p); }
async function tap(p, w, id, inner) { await goto(p, w); await hs(p, id); if (inner) await hs(p, inner); }
async function sel(p, ...ids) { for (const i of ids) await p.click(`[data-i="${i}"]`); }
async function use(p, item, w, id, inner) { await goto(p, w); await hs(p, id); await sel(p, item); await hs(p, inner || id); }
async function combine(p, ...ids) { await sel(p, ...ids); await p.click('#combine'); }
const inv = p => p.evaluate(() => [...__340.state.inv]);

async function playSolution(p) {
  await tap(p, 'sud', 'materasso', 'molla');
  await tap(p, 'sud', 'brandina', 'sotto_branda');
  await use(p, 'moneta', 'ovest', 'orologio', 'orologio_int');
  await hs(p, 'orologio_int');
  await tap(p, 'ovest', 'bacheca', 'foto_strappata');
  await goto(p, 'ovest'); await p.click('[data-h="calendario"]'); await p.waitForSelector('.cal');
  await p.click('[data-close]');
  await tap(p, 'est', 'cassetto', 'cassetto_int');
  await hs(p, 'cassetto_int');
  await combine(p, 'batterie', 'torcia_scarica');
  await use(p, 'torcia', 'nord', 'tavolo', 'sotto_tavolo');
  await hs(p, 'sotto_tavolo');
  await use(p, 'torcia', 'nord', 'muro', 'graffi');
  await combine(p, 'foto_a', 'foto_b', 'nastro');
  await tap(p, 'sud', 'baule', 'baule_int');
  for (const [i, n] of [[0, 7], [1, 1], [2, 4], [3, 6]]) for (let k = 0; k < n; k++) await p.click(`[data-w="${i}"][data-d="1"]`);
  await p.click('#tryl'); await idle(p);
  await hs(p, 'baule_int');
  await tap(p, 'nord', 'sedia');
  await use(p, 'chiave_inglese', 'nord', 'grata', 'grata_vano');
  await hs(p, 'grata_vano');
  await combine(p, 'calamita', 'filo', 'spago');
  await use(p, 'pesca', 'est', 'lavandino', 'scarico');
  await use(p, 'chiave_porta', 'nord', 'porta', 'serratura');
  await hs(p, 'tastierino');
  for (const k of ['0', '3', '4', '0', 'OK']) await p.click(`[data-k="${k}"]`);
  await p.waitForSelector('#end.on', { timeout: 5000 });
  ok(/Sei fuori/.test(await p.textContent('#end')), 'win screen');
}

async function main(url = GAME) {
  const b = await chromium.launch();
  const errors = [];
  const watch = p => { p.on('pageerror', e => errors.push(e.message)); return p; };
  try {
    // 1. Partita completa
    let p = watch(await b.newPage({ viewport: { width: 1280, height: 720 } }));
    await p.goto(url);
    await startGame(p);
    await playSolution(p);

    // 2. Doppio clic rapido: un solo effetto
    p = watch(await b.newPage({ viewport: { width: 1280, height: 720 } }));
    await p.goto(url); await startGame(p);
    await goto(p, 'est'); await hs(p, 'cassetto');
    await p.click('[data-h="cassetto_int"]'); await p.click('[data-h="cassetto_int"]', { force: true }); await idle(p);
    ok(JSON.stringify(await p.evaluate(() => __340.state.f)) === '{"drawer":1}', 'double click opens drawer only');
    await p.dblclick('[data-h="cassetto_int"]'); await idle(p);
    ok((await inv(p)).filter(x => x === 'torcia_scarica').length === 1, 'one torch');
    // 2b. Doppio clic su uno zoom: un solo zoom
    await p.click('#back'); await idle(p); await goto(p, 'sud');
    await p.dblclick('[data-h="baule"]'); await idle(p);
    ok((await p.evaluate(() => __340.state.closeup)) === 'baule', 'zoomed once');
    ok(!(await p.isVisible('#panel.on')), 'no panel from the second click');

    // 3. Schermo piccolo
    p = watch(await b.newPage({ viewport: { width: 640, height: 360 } }));
    await p.goto(url); await startGame(p);
    for (const w of ['nord', 'est', 'sud', 'ovest']) {
      await goto(p, w);
      const boxes = await p.$$eval('[data-h]', els => els.map(e => { const r = e.getBoundingClientRect(); return [e.dataset.h, r.width, r.height]; }));
      for (const [id, wd, ht] of boxes) ok(wd >= 32 && ht >= 32, `hotspot ${id} too small on 640x360: ${wd}x${ht}`);
    }
    await p.evaluate(() => { const s = __340.state; s.inv = ['moneta', 'filo', 'batterie', 'torcia', 'foto', 'nastro', 'chiave_inglese', 'calamita', 'spago', 'chiave_porta']; __340.redraw(); });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= 640), 'no horizontal page overflow');

    // 4. Atmosfera: timer che sparisce negli ultimi 5 minuti, audio acceso
    p = watch(await b.newPage({ viewport: { width: 1280, height: 720 } }));
    const u = new URL(url); u.searchParams.set('dur', '305');
    await p.goto(u.href); await startGame(p);
    ok(await p.evaluate(() => window.__340.audioState()) === 'running', 'audio running after Inizia');
    await p.waitForTimeout(600);
    ok(/^05:0\d$/.test(await p.textContent('#timer')), 'timer shows 05:0x, got ' + await p.textContent('#timer'));
    await p.waitForTimeout(16000);
    ok((await p.textContent('#timer')) === '--:--', 'timer hidden in the last minutes');
    ok(await p.evaluate(() => window.__340.events.includes('heartbeat')), 'heartbeat started');

    // 5. Tempo scaduto: jumpscare e schermata finale
    p = watch(await b.newPage({ viewport: { width: 1280, height: 720 } }));
    u.searchParams.set('dur', '3');
    await p.goto(u.href); await startGame(p);
    await p.waitForSelector('#end.on', { timeout: 12000 });
    ok(/È tornato/.test(await p.textContent('#end')), 'lost screen');
    ok(await p.evaluate(() => window.__340.events.includes('jumpscare')), 'jumpscare shown');

    ok(errors.length === 0, 'page errors: ' + errors.join(' | '));
    console.log('OK');
  } finally { await b.close(); }
}

module.exports = { startGame, playSolution, idle, goto };
if (require.main === module) main(process.argv[2]).catch(e => { console.error(e.message); process.exit(1); });
