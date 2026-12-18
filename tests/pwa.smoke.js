// Prova installazione: service worker, funzionamento offline e file unico di riserva.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { startGame, playSolution } = require('./ui.smoke.js');

const ROOT = path.join(__dirname, '..');
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8340', '--bind', '127.0.0.1'], { cwd: path.join(ROOT, 'game'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch();
  try {
    const errors = [];
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://127.0.0.1:8340/');
    ok(await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 5000))])), 'service worker ready');
    await p.reload();
    ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');
    const man = await p.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json());
    ok(man.name === '3:40' && man.display === 'fullscreen' && man.orientation === 'landscape', 'manifest');
    ok(man.icons.some(i => i.sizes === '512x512'), 'icon 512');

    await ctx.setOffline(true);
    await p.reload();
    ok(await p.isVisible('#skip'), 'intro offline');
    await startGame(p);
    ok(await p.evaluate(() => document.getElementById('bg').naturalWidth > 0), 'images offline');
    await ctx.setOffline(false);
    ok(errors.length === 0, 'page errors: ' + errors.join(' | '));

    execFileSync('node', [path.join(ROOT, 'tools', 'build-single.js')], { stdio: 'inherit' });
    const single = path.join(ROOT, 'dist', '3-40.html');
    ok(fs.existsSync(single), 'single file built');
    const html = fs.readFileSync(single, 'utf8');
    ok(!/src="js\/|href="css\/|"img\//.test(html.replace(/IMAGES\[[^\]]+\]/g, '')), 'no relative file references left');
    const q = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const e2 = [];
    q.on('pageerror', e => e2.push(e.message));
    await q.goto('file://' + single);
    await startGame(q);
    await playSolution(q);
    ok(e2.length === 0, 'single-file errors: ' + e2.join(' | '));
    console.log('OK');
  } finally { await b.close(); srv.kill(); }
})().catch(e => { console.error(e.message); process.exit(1); });
