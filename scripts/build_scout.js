// Turn the role icons and region logos into halftone for scouting reports. Roles are white, regions keep their colors.
// Usage: node scripts/build_scout.js <path to the playwright package>
const { chromium } = require(process.argv[2] + '/index.js'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../data/scout'), OUT = path.join(__dirname, '../prototype/scout-art.js');
const FLEX = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path fill="#fff" fill-rule="evenodd" d="M200 0a200 200 0 1 0 0 400a200 200 0 1 0 0-400zM200 50L350 200L200 350L50 200zM200 118L118 200L200 282L282 200z"/></svg>';   // our own: Riot has no flex icon
// Also ours, for a report on anyone: a scope, cut open on four sides.
const ANYONE = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><mask id="m"><path fill="#fff" d="M0 0h400v400H0z"/><path stroke="#000" stroke-width="44" d="M200 0V400M0 200H400"/><circle cx="200" cy="200" r="112"/></mask><circle cx="200" cy="200" r="200" fill="#fff" mask="url(#m)"/><circle cx="200" cy="200" r="62" fill="#fff"/></svg>';
const ICONS = {   // file, the square that holds the icon in a picture of several, and how far down the symbol goes before the lettering
  duelist: ['roles.png', [107, 286, 100, 100]], initiator: ['roles.png', [240, 286, 100, 100]], controller: ['roles.png', [107, 157, 100, 100]], sentinel: ['roles.png', [240, 157, 100, 100]], flex: [FLEX], all: [ANYONE],
  Americas: ['americas.webp', null, .53], EMEA: ['emea.png', null, .5], Pacific: ['pacific.webp', null, .39], China: ['china.png', null, .633],
};

async function convert([src, crop, end]) {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = c => c.getContext('2d', { willReadFrequently: true });
  const i = new Image(); i.src = src; await i.decode();
  const [cx, cy, W, H] = crop || [0, 0, i.naturalWidth, i.naturalHeight], c = canvas(W, H), g = ctx(c); g.drawImage(i, cx, cy, W, H, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H), d = px.data;
  if (crop) for (let k = 0; k < d.length; k += 4) { const lum = (.3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]) / 255; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.max(0, Math.min(1, (lum - .4) / .4)) * 255; }
  g.putImageData(px, 0, 0);
  const filled = y => { for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 50) return true; return false; };
  let y0 = 0; while (!filled(y0)) y0++; let y1 = Math.floor(H * (end || 1)); while (!filled(y1 - 1)) y1--;
  let x0 = W, x1 = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 50) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); }
  const w = x1 - x0, h = y1 - y0;
  const print = (N, S) => {
    const f = canvas(N, N), q = ctx(f), z = N / Math.max(w, h); q.imageSmoothingQuality = 'high'; q.drawImage(c, x0, y0, w, h, (N - w * z) / 2, (N - h * z) / 2, w * z, h * z);
    const p = q.getImageData(0, 0, N, N).data, out = canvas(N * S, N * S), o = out.getContext('2d');
    for (let k = 0; k < N * N; k++) {
      const a = p[k * 4 + 3] / 255, x = k % N * S, y = Math.floor(k / N) * S; if (a < .05) continue;
      o.fillStyle = `rgb(${p[k * 4]},${p[k * 4 + 1]},${p[k * 4 + 2]})`;
      if (S === 3) { o.globalAlpha = a ** 1.8; o.fillRect(x, y, 2, 2); } else { o.beginPath(); o.arc(x + S / 2, y + S / 2, Math.sqrt(a) * S * .46, 0, 7); o.fill(); }
    }
    return out.toDataURL('image/webp', 1);
  };
  // Solid, for the small buttons, where dots would blur.
  const m = canvas(64, 64), mz = 64 / Math.max(w, h), mg = m.getContext('2d'); mg.imageSmoothingQuality = 'high'; mg.drawImage(c, x0, y0, w, h, (64 - w * mz) / 2, (64 - h * mz) / 2, w * mz, h * mz);
  return { dots: print(60, 6), coarse: print(40, 3), mark: m.toDataURL('image/webp', 1) };
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage(), out = {};
  for (const [k, [file, crop, end]] of Object.entries(ICONS)) out[k] = await p.evaluate(convert, [!file.startsWith('<') ? `data:image/${path.extname(file).slice(1)};base64,` + fs.readFileSync(path.join(DIR, file), 'base64') : 'data:image/svg+xml,' + encodeURIComponent(file), crop, end]);
  await b.close();
  fs.writeFileSync(OUT, `// Built by scripts/build_scout.js. The role icons and region logos belong to Riot Games.\nconst SCOUT_ART = ${JSON.stringify(out, null, 1)};\n`);
  console.log(Object.keys(out).join(', '), Math.round(fs.statSync(OUT).size / 1024) + ' KB');
})();
