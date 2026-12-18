// Scrive in game/img/ un'immagine provvisoria SVG per ogni chiave di Data.IMAGES.
const fs = require('fs');
const path = require('path');
const Data = require('../game/js/data.js');
const out = path.join(__dirname, '..', 'game', 'img');
fs.mkdirSync(out, { recursive: true });

const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rectsFor = name => {
  const v = name.startsWith('parete_') && Data.VIEWS[name.slice(7)];
  if (v) return v.hotspots;
  const c = Object.entries(Data.CLOSEUPS).find(([, c]) => {
    for (const f of [{}, { grata: 1, writing: 1, lit: 1, drawer: 1, chest: 1, halfB: 1, clock: 1 }]) if (c.image(f) === name) return true;
    return false;
  });
  return c ? c[1].hotspots : [];
};

for (const [name, file] of Object.entries(Data.IMAGES)) {
  let svg;
  if (name.startsWith('oggetto_')) {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="#000"/>
<circle cx="150" cy="130" r="70" fill="none" stroke="#5a5048" stroke-width="6"/>
<text x="150" y="250" fill="#8d847a" font-family="sans-serif" font-size="26" text-anchor="middle">${esc(name.slice(8).replace(/_/g, ' '))}</text></svg>`;
  } else {
    const rects = rectsFor(name).map(h => `<rect x="${h.rect[0] * 16}" y="${h.rect[1] * 9}" width="${h.rect[2] * 16}" height="${h.rect[3] * 9}" fill="#ffffff" fill-opacity=".03" stroke="#6e6257" stroke-width="3" stroke-dasharray="14 10"/>
<text x="${h.rect[0] * 16 + 12}" y="${h.rect[1] * 9 + 34}" fill="#7d7166" font-family="sans-serif" font-size="26">${esc(h.name)}</text>`).join('');
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
<defs><radialGradient id="g" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#4a443c"/><stop offset=".6" stop-color="#1f1c19"/><stop offset="1" stop-color="#0b0a09"/></radialGradient></defs>
<rect width="1600" height="900" fill="url(#g)"/>${rects}
<text x="800" y="470" fill="#3d3732" font-family="sans-serif" font-size="64" text-anchor="middle">${esc(name)}</text>
<text x="800" y="530" fill="#3d3732" font-family="sans-serif" font-size="28" text-anchor="middle">immagine provvisoria</text></svg>`;
  }
  fs.writeFileSync(path.join(out, path.basename(file)), svg);
}
console.log(Object.keys(Data.IMAGES).length + ' placeholders');
