// Pack the player photos, and a halftone version of each, into two files the prototype loads.
// Usage: node scripts/build_photos.js <path to the playwright package>
const { chromium } = require(process.argv[2] + '/index.js'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../data/photos'), OUT = path.join(__dirname, '../prototype');
// These files on VLR show an event logo instead of the player (peri, NoMan, Demon1). Their cards use the dot pattern.
const NOT_A_PLAYER = ['11527', '26171', '4560'];
const DOTS = 104, CELL = 6;   // dots per side, pixels per dot

// Runs in the browser. White dots on a clear background; the card tints them with its rarity color.
async function convert([src, N, S]) {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const i = new Image(); i.src = src; await i.decode();
  const W = i.naturalWidth, H = i.naturalHeight, z = Math.min(1, 240 / W);
  const small = canvas(W * z, H * z), q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, small.width, small.height);

  // Find the head, so every player is centered and about the same size.
  const full = canvas(W, H).getContext('2d'); full.drawImage(i, 0, 0);
  const a = full.getImageData(0, 0, W, H).data, solid = (x, y) => a[(y * W + x) * 4 + 3] > 120;
  const rows = Array.from({ length: H }, (_, y) => { let n = 0, sum = 0; for (let x = 0; x < W; x++) if (solid(x, y)) { n++; sum += x; } return { n, mid: sum / n }; });
  const top = Math.max(0, rows.findIndex(r => r.n > W * .03)), head = rows.slice(top + Math.round(H * .06), top + Math.round(H * .2)).filter(r => r.n);
  const mid = f => head.map(f).sort((p, r) => p - r)[Math.floor(head.length / 2)], cx = mid(r => r.mid);
  const side = Math.max(W * .74, Math.min(W * 1.02, mid(r => r.n) / .36)), x0 = cx - side / 2, y0 = top - side * .02;

  const g = canvas(N, N).getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, -x0 * N / side, -y0 * N / side, W * N / side, H * N / side);
  const d = g.getImageData(0, 0, N, N).data, light = new Float32Array(N * N), alpha = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) { alpha[k] = d[k * 4 + 3] / 255; light[k] = (.3 * d[k * 4] + .59 * d[k * 4 + 1] + .11 * d[k * 4 + 2]) / 255; }
  const blur = r => light.map((_, k) => { const x = k % N, y = Math.floor(k / N); let t = 0, w = 0; for (let v = Math.max(0, y - r); v <= Math.min(N - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(N - 1, x + r); u++) { const m = alpha[v * N + u]; t += light[v * N + u] * m; w += m; } return w ? t / w : 0; });
  const fine = blur(1), wide = blur(Math.round(N / 9));
  // Set black and white from the face, not the jersey, then sharpen eyes, hair and edges.
  const face = [...light].filter((_, k) => alpha[k] > .6 && k < N * N * .55 && k % N > N * .25 && k % N < N * .75).sort((p, r) => p - r);
  const lo = face[Math.floor(face.length * .04)], hi = face[Math.floor(face.length * .97)];
  const out = canvas(N * S, N * S), c = out.getContext('2d'); c.fillStyle = '#fff';
  for (let k = 0; k < N * N; k++) {
    if (alpha[k] < .35) continue;
    const v = Math.max(0, Math.min(1, (light[k] + (light[k] - fine[k]) * 1.1 + (light[k] - wide[k]) * .35 - lo) / (hi - lo)));
    const r = Math.round(Math.sqrt((.05 + .95 * v ** .9) * alpha[k]) * 14) / 14 * S * .56;   // 14 dot sizes keep files small
    if (r) { c.beginPath(); c.arc((k % N + .5) * S, (Math.floor(k / N) + .5) * S, r, 0, 7); c.fill(); }
  }
  return [small.toDataURL('image/webp', .86), out.toDataURL('image/webp', 1)];
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage(), photos = {}, dots = {};
  for (const f of fs.readdirSync(DIR)) {
    const { name, ext } = path.parse(f); if (NOT_A_PLAYER.includes(name)) continue;
    [photos[name], dots[name]] = await p.evaluate(convert, [`data:image/${ext.slice(1)};base64,` + fs.readFileSync(path.join(DIR, f), 'base64'), DOTS, CELL]);
  }
  await b.close();
  for (const [file, name, data] of [['photos.js', 'PHOTOS', photos], ['photo-dots.js', 'DOT_PHOTOS', dots]]) {
    fs.writeFileSync(path.join(OUT, file), `// Built by scripts/build_photos.js. Photos from VLR.gg, used with permission.\nconst ${name} = ${JSON.stringify(data).replace(/","/g, '",\n"')};\n`);
    console.log(file, Object.keys(data).length, Math.round(fs.statSync(path.join(OUT, file)).size / 1024) + ' KB');
  }
})();
