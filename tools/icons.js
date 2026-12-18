// Disegna le icone dell'app (3:40 rosso su nero) con Playwright.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  for (const size of [512, 192, 180]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Special+Elite&display=block" rel="stylesheet"></head>
<body style="margin:0;width:${size}px;height:${size}px;background:radial-gradient(circle at 50% 35%,#2a0a08,#000 70%);display:grid;place-items:center">
<div style="font:${size * 0.3}px 'Special Elite',monospace;color:#c0261e;letter-spacing:${size * 0.01}px">3:40</div></body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`;
    await p.screenshot({ path: path.join(__dirname, '..', 'game', name) });
  }
  await b.close();
  console.log('icons ok');
})();
