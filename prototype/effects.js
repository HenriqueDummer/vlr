// The light behind a card as you reveal it: a halftone screen over the whole page whose dots swell as waves pass through.
// Rarer cards get bigger waves, sparks and, for a legendary, a darkened page. No game rules here.
const EFFECTS = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2;
  // reach: how far the waves travel, as a share of the way to the farthest corner. veil: how dark the page gets.
  const SHOWS = {
    common: { ms: 450, waves: [0], reach: .3, size: .5, sparks: 0, veil: 0, rays: 0 },
    rare: { ms: 900, waves: [0], reach: .6, size: .8, sparks: 14, veil: 0, rays: 0 },
    epic: { ms: 1500, waves: [0, .16], reach: 1, size: 1, sparks: 46, veil: .45, rays: 0 },
    legendary: { ms: 3400, waves: [0, .09, .18], reach: 1.25, size: 1.15, sparks: 130, veil: .82, rays: 1 },
  };
  let canvas, x, card, color, show = null, charge = null, lean = 0, frame = 0, sparks = [];
  const clamp = n => Math.max(0, Math.min(1, n)), soft = n => { n = clamp(n); return n * n * (3 - 2 * n); };

  function paint(now) {
    frame = 0;
    if (!card?.isConnected) return stop();
    const W = innerWidth, H = innerHeight, sharp = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * sharp) || canvas.height !== Math.round(H * sharp)) { canvas.width = Math.round(W * sharp); canvas.height = Math.round(H * sharp); }
    x.setTransform(sharp, 0, 0, sharp, 0, 0); x.clearRect(0, 0, W, H);
    const box = card.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2, far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    const c = charge && clamp((now - charge.at) / charge.ms), s = show && SHOWS[show.tier], t = show && (now - show.at) / s.ms;
    if (t >= 1) show = null;
    const veil = charge ? SHOWS[charge.tier].veil * soft(c * 1.6) : show ? s.veil * (1 - soft((t - .55) / .45)) : 0;
    if (veil) { x.fillStyle = `rgba(0,0,0,${veil})`; x.fillRect(0, 0, W, H); }

    // How big the dot at this distance and angle should be, from 0 to 1.
    const edge = Math.min(box.width, box.height) / 2, light = (d, a, gap) => {
      let n = lean ? lean * clamp(1 - gap / (30 + 90 * lean)) : 0;
      if (charge) { const r = edge + (1 - (c * 2.2 % 1)) * edge * 2.2; n = Math.max(n, c * clamp(1 - Math.abs(d - r) / 46), c * .8 * clamp(1 - gap / (20 + 70 * c))); }
      if (show) {
        for (const w of s.waves) { const k = (t - w) / (1 - w) * (s.rays ? 2.2 : 1); if (k > 0 && k < 1) { const r = edge * .6 + (1 - (1 - k) ** 2.4) * far * s.reach; n = Math.max(n, s.size * (1 - k) ** .8 * clamp(1 - Math.abs(d - r) / (50 + 90 * k))); } }
        if (s.rays) n = Math.max(n, soft(t * 6) * (1 - soft((t - .4) / .6)) * soft((Math.cos(a * 9 + t * 2.4) - .1) / .9) * clamp(1.05 - d / (far * .95)) * .85);
      }
      return n;
    };
    const step = Math.max(10, Math.sqrt(W * H / 9000)); x.fillStyle = color; x.beginPath();
    for (let py = step / 2; py < H; py += step) for (let px = step / 2; px < W; px += step) {
      const dx = px - cx, dy = py - cy, gap = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2)), r = light(Math.hypot(dx, dy), Math.atan2(dy, dx), gap) * step * .46;
      if (r > .5) { x.moveTo(px + r, py); x.arc(px, py, r, 0, TAU); }
    }
    x.fill();
    if (show && sparks.length) {
      const age = (now - show.at) / 1000; x.beginPath();
      for (const p of sparks) { const k = age - p.wait, r = p.r * clamp(1 - k / p.life); if (k < 0 || r < .4) continue; const slow = (1 - Math.exp(-2.6 * k)) / 2.6, px = cx + p.vx * slow, py = cy + p.vy * slow + 130 * k * k; x.moveTo(px + r, py); x.arc(px, py, r, 0, TAU); }
      x.fill();
    }
    if (show || charge || lean) frame = requestAnimationFrame(paint);
  }
  function wake(el, tier) {
    if (!canvas) { canvas = Object.assign(document.createElement('canvas'), { className: 'effects' }); canvas.setAttribute('aria-hidden', 'true'); document.body.append(canvas); x = canvas.getContext('2d'); }
    card = el; color = getComputedStyle(document.documentElement).getPropertyValue('--' + tier).trim(); frame ||= requestAnimationFrame(paint);
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; show = charge = null; lean = 0; if (canvas) x.clearRect(0, 0, canvas.width, canvas.height); }
  return {
    stop,
    // Light leaking around a card as it turns, from 0 to 1.
    lean(el, tier, n) { if (calm.matches) return; lean = n; wake(el, tier); },
    // Dots drawn in toward the card just before a big reveal.
    charge(el, tier, ms) { if (calm.matches) return; lean = 0; show = null; charge = { tier, ms, at: performance.now() }; wake(el, tier); },
    burst(el, tier) {
      if (calm.matches) return; lean = 0; charge = null; show = { tier, at: performance.now() };
      sparks = Array.from({ length: SHOWS[tier].sparks }, () => { const a = Math.random() * TAU, v = 350 + Math.random() * (tier === 'legendary' ? 1500 : 900); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, r: 2 + Math.random() * 4, life: .7 + Math.random() * (tier === 'legendary' ? 1.9 : .7), wait: tier === 'legendary' ? Math.random() * .5 : 0 }; });
      wake(el, tier);
      if (tier !== 'common') try { navigator.vibrate?.({ rare: 15, epic: [20, 40, 30], legendary: [30, 50, 30, 50, 90] }[tier]); } catch {}
    },
  };
})();
