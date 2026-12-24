// Turn the org logos and the spy into white marks: halftone dots for large sizes, solid shapes for small ones.
// Usage: node scripts/build_logos.js <path to the playwright package>
const { chromium } = require(process.argv[2] + '/index.js'), fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, '../data'), OUT = path.join(__dirname, '../prototype/orgs.js');
const TONES = ['G2', 'TH', 'TL', 'CR', 'EDG', 'TYL', 'WBG'];   // keep their light and dark areas; the rest become one flat shape
const CUTOUT = ['SEN'];                                         // the mark is the hole in a filled square
const DOTS = 60, COARSE = 40, CELL = 6, SMALL = 96;   // coarse is 120px wide with 2px dots on a 3px grid, so standard screens show it unscaled

async function convert([src, mode, N, N1, S, M]) {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const i = new Image(); i.src = src; await i.decode();
  const W = i.naturalWidth, H = i.naturalHeight, c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const px = g.getImageData(0, 0, W, H), d = px.data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  // Redraw in white, with the tone kept in the transparency. Black areas disappear into the page.
  for (let k = 0; k < W * H; k++) {
    const [r, b, l] = [d[k * 4], d[k * 4 + 1], d[k * 4 + 2]].map(v => v / 255), lum = .3 * r + .59 * b + .11 * l, tone = (Math.max(r, b, l) + lum) / 2;
    let a = d[k * 4 + 3] / 255;
    if (mode === 'ink') a *= 1 - lum;   // black ink on white paper: print the ink
    else if (mode === 'cutout') { const x = k % W, y = Math.floor(k / W), rim = W * .08; a = x < rim || y < rim || x > W - rim || y > H - rim ? 0 : 1 - a; } else if (mode === 'tones') a *= tone < .3 ? 0 : tone;
    d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = 255; d[k * 4 + 3] = a * 255;
    if (a > .2) { const x = k % W, y = Math.floor(k / W); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  }
  g.putImageData(px, 0, 0);
  const w = x1 - x0, h = y1 - y0, fit = n => { const o = canvas(n, n), q = o.getContext('2d', { willReadFrequently: true }), z = n / Math.max(w, h); q.imageSmoothingQuality = 'high'; q.drawImage(c, x0, y0, w, h, (n - w * z) / 2, (n - h * z) / 2, w * z, h * z); return [o, q]; };
  const print = (N, S) => {
  const cells = fit(N)[1].getImageData(0, 0, N, N).data, out = canvas(N * S, N * S), o = out.getContext('2d'); o.fillStyle = '#fff';
  const top = (N - N * h / Math.max(w, h)) / 2, tall = N - 2 * top;
  for (let k = 0; k < N * N; k++) {
    const y = Math.floor(k / N), fade = 1 - .62 * Math.max(0, Math.min(1, (y - top) / tall)) ** 1.5;   // dots shrink toward the bottom, like the portraits
    const r = Math.round(Math.sqrt(cells[k * 4 + 3] / 255 * fade) * 12) / 12 * S * .5;
    if (S === 3) { o.globalAlpha = (cells[k * 4 + 3] / 255) ** 1.8 * Math.sqrt(fade); o.fillRect(k % N * S, y * S, 2, 2); }
    else if (r > S * .12) { o.beginPath(); o.arc((k % N + .5) * S, (y + .5) * S, r, 0, 7); o.fill(); }
  }
  return out.toDataURL('image/webp', 1); };
  return [print(N, S), print(N1, 3), fit(M)[0].toDataURL('image/webp', 1)];
}

(async () => {
  const orgs = JSON.parse(fs.readFileSync(path.join(DATA, 'orgs.json'))), b = await chromium.launch(), p = await b.newPage();
  for (const o of orgs) [o.dots, o.coarse, o.mark] = await p.evaluate(convert, ['data:image/png;base64,' + fs.readFileSync(path.join(DATA, 'logos', o.id + '.png'), 'base64'), TONES.includes(o.tag) ? 'tones' : CUTOUT.includes(o.tag) ? 'cutout' : 'flat', DOTS, COARSE, CELL, SMALL]);
  const [dots, coarse] = await p.evaluate(convert, ['data:image/png;base64,' + fs.readFileSync(path.join(DATA, 'art/spy.png'), 'base64'), 'ink', DOTS, COARSE, CELL, SMALL]);
  await b.close();
  fs.writeFileSync(OUT, `// Built by scripts/build_logos.js. The logos belong to the orgs.\nconst ORGS = ${JSON.stringify(orgs).replace(/\},\{/g, '},\n{')};\nconst SPY_ART = ${JSON.stringify({ dots, coarse })};\n`);
  console.log(orgs.length, 'orgs', Math.round(fs.statSync(OUT).size / 1024) + ' KB');
})();
