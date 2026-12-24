// Turn the official event logos into halftone, keeping their colors. Black lettering is recolored so it reads on a dark page.
// Usage: node scripts/build_events.js <path to the playwright package>
const { chromium } = require(process.argv[2] + '/index.js'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../data/events'), OUT = path.join(__dirname, '../prototype/event-logos.js');
const LOGOS = { lockin: ['lockin.png', '#f0ea9c'], masters: ['masters.webp', '#6f4acc'], champions: ['champions.png', null] };   // file, color for black areas

async function convert([src, ink]) {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = c => c.getContext('2d', { willReadFrequently: true });
  const i = new Image(); i.src = src; await i.decode();
  const W = i.naturalWidth, H = i.naturalHeight, c = canvas(W, H), g = ctx(c); g.drawImage(i, 0, 0);
  const px = g.getImageData(0, 0, W, H), d = px.data, rgb = ink && [1, 3, 5].map(k => parseInt(ink.slice(k, k + 2), 16));
  if (rgb) for (let k = 0; k < d.length; k += 4) if (Math.max(d[k], d[k + 1], d[k + 2]) < 60) [d[k], d[k + 1], d[k + 2]] = rgb;
  g.putImageData(px, 0, 0);
  // The bounds of everything drawn between two rows.
  const box = (from, to) => { let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = from; y < to; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 50) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } return [x0, y0, x1 - x0, y1 - y0]; };
  const all = box(0, H), clear = y => { for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 50) return false; return true; };
  let end = all[1]; while (!clear(end)) end++;   // the star stops at the first empty row
  const star = box(0, end), url = o => o.toDataURL('image/webp', 1);
  const fit = ([x, y, w, h], cols, rows) => { const o = canvas(cols, rows), q = ctx(o), z = Math.min(cols / w, rows / h); q.imageSmoothingQuality = 'high'; q.drawImage(c, x, y, w, h, (cols - w * z) / 2, (rows - h * z) / 2, w * z, h * z); return o; };
  function print(b, cols, rows, S, solid = rows) {   // rows from `solid` on are drawn whole, not as dots
    const p = ctx(fit(b, cols, rows)).getImageData(0, 0, cols, rows).data, out = canvas(cols * S, rows * S), o = out.getContext('2d');
    for (let k = 0; k < cols * rows; k++) {
      const a = p[k * 4 + 3] / 255, x = k % cols * S, y = Math.floor(k / cols) * S; if (a < .05 || y >= solid * S) continue;
      o.fillStyle = `rgb(${p[k * 4]},${p[k * 4 + 1]},${p[k * 4 + 2]})`;
      if (S === 3) { o.globalAlpha = a ** 1.8; o.fillRect(x, y, 2, 2); o.globalAlpha *= .3; o.fillRect(x, y, 3, 3); }   // pixel-sharp dots for standard screens, with a faint fill to keep the color
      else { o.beginPath(); o.arc(x + S / 2, y + S / 2, Math.sqrt(a) * S * .5, 0, 7); o.fill(); }
    }
    if (solid < rows) { const y = solid * S; o.globalAlpha = 1; o.drawImage(fit(b, cols * S, rows * S), 0, y, cols * S, rows * S - y, 0, y, cols * S, rows * S - y); }
    return url(out);
  }
  const rows = n => Math.round(n * all[3] / all[2]);
  return { h: rows(80) * 3, mark: url(fit(star, 144, 144)), star: print(star, 60, 60, 6), starCoarse: print(star, 40, 40, 3), full: print(all, 120, Math.round(rows(80) * 1.5), 6), fullCoarse: print(all, 80, rows(80), 3, Math.ceil((star[1] + star[3] - all[1]) / all[2] * 80) + 1) };
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage(), out = {};
  for (const [k, [file, ink]] of Object.entries(LOGOS)) out[k] = await p.evaluate(convert, [`data:image/${path.extname(file).slice(1)};base64,` + fs.readFileSync(path.join(DIR, file), 'base64'), ink]);
  await b.close();
  fs.writeFileSync(OUT, `// Built by scripts/build_events.js. The logos belong to Riot Games. Without this file the game falls back to the drawings in emblems.js.\nconst EVENT_LOGOS = ${JSON.stringify(out, null, 1)};\n`);
  console.log(Object.entries(out).map(([k, v]) => `${k} 240x${v.h}`).join(', '), Math.round(fs.statSync(OUT).size / 1024) + ' KB');
})();
