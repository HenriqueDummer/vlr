// Shrink the map images, in their original colors. style.css adds the light dot screen on top.
// Usage: node scripts/build_maps.js <path to the playwright package>
const { chromium } = require(process.argv[2] + '/index.js'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../data/maps'), OUT = path.join(__dirname, '../prototype/maps.js');
async function convert(src) {
  const i = new Image(); i.src = src; await i.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 720, height: 405 }), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 720, 405);
  return c.toDataURL('image/webp', .72);
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), out = {};
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.png'))) { const n = f.slice(0, -4); out[n[0].toUpperCase() + n.slice(1)] = await p.evaluate(convert, 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, f), 'base64')); }
  await b.close(); fs.writeFileSync(OUT, `// Built by scripts/build_maps.js. The images belong to Riot Games.\nconst MAP_ART = ${JSON.stringify(out, null, 1)};\n`);
  console.log(Object.keys(out).join(', '), Math.round(fs.statSync(OUT).size / 1024) + ' KB');
})();
