// Disegna i 13 oggetti in 3D (tools/items3d/scene.html, Three.js) e li salva in game/img/oggetto_<nome>.webp.
// Uso: node tools/items3d.js [nome...]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const ITEMS = { moneta: 'moneta', filo: 'filo', batterie: 'batterie', torcia: 'torcia', foto_a: 'foto_a', foto_b: 'foto_b', foto: 'foto', nastro: 'nastro', chiave_inglese: 'chiave_inglese', calamita: 'calamita', spago: 'spago', pesca: 'pesca', chiave: 'chiave' };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };

(async () => {
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ITEMS);
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 640 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[err]', e.message));
  page.on('requestfailed', r => console.log('[fail]', r.url()));
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'items3d-'));
  for (const name of want) {
    await page.goto(`http://localhost:${port}/tools/items3d/scene.html?item=${name}`);
    await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 30000 });
    const err = await page.evaluate(() => window.__error);
    if (err) throw new Error(name + ': ' + err);
    const data = await page.evaluate(() => window.__done);
    const png = path.join(tmp, name + '.png');
    fs.writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
    const out = path.join(ROOT, 'game', 'img', 'oggetto_' + ITEMS[name] + '.webp');
    execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGBA").resize((320,320),Image.LANCZOS).save(sys.argv[2],"WEBP",quality=82,alpha_quality=90,method=6)', png, out]);
    console.log('ok', name);
  }
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
