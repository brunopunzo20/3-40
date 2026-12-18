// Crea dist/3-40.html: tutto il gioco in un solo file (stili, script e immagini dentro).
const fs = require('fs');
const path = require('path');
const G = path.join(__dirname, '..', 'game');
const Data = require(path.join(G, 'js', 'data.js'));
const MIME = { svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };

let html = fs.readFileSync(path.join(G, 'index.html'), 'utf8');
html = html.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${fs.readFileSync(path.join(G, 'css', 'style.css'), 'utf8')}</style>`);
const images = {};
for (const [k, rel] of Object.entries(Data.IMAGES)) {
  const ext = rel.split('.').pop();
  images[k] = `data:${MIME[ext]};base64,${fs.readFileSync(path.join(G, rel)).toString('base64')}`;
}
html = html.replace(/<script src="js\/([a-z0-9]+)\.js"><\/script>/g, (m, name) => {
  let js = fs.readFileSync(path.join(G, 'js', name + '.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
  if (name === 'data') js += `\nObject.assign(Data.IMAGES, ${JSON.stringify(images)});`;
  return `<script>\n${js}\n</script>`;
});
fs.mkdirSync(path.join(G, '..', 'dist'), { recursive: true });
const out = path.join(G, '..', 'dist', '3-40.html');
fs.writeFileSync(out, html);
console.log('dist/3-40.html', Math.round(html.length / 1024) + ' KB');
