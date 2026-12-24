// LOCK//IN, Masters and Champions use the official logos in event-logos.js. The stages and cups use the original drawings below.
// Drawings also exist for the other three, so removing event-logos.js takes every Riot logo out of the game.
const EMBLEMS = (() => {
  const LOGOS = typeof EVENT_LOGOS === 'undefined' ? {} : EVENT_LOGOS, sharp = () => devicePixelRatio >= 1.5;
  const P = s => s.split(' ').map(p => p.split(',').map(Number));
  const flip = p => p.map(([x, y]) => [120 - x, y]).reverse();
  const pair = s => [P(s), flip(P(s))];
  // Keep the part of a polygon on one side of the line through (x, y) with direction (dx, dy).
  const side = (poly, [x, y, dx, dy], gap, sign) => {
    const n = Math.hypot(dx, dy), d = ([a, b]) => sign * ((a - x) * dy - (b - y) * dx) / n - gap / 2, out = [];
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = d(p), b = d(q); if (a >= 0) out.push(p); if (a * b < 0) out.push([0, 1].map(k => p[k] + (q[k] - p[k]) * a / (a - b))); });
    return out;
  };
  const slice = (polys, line, gap) => polys.flatMap(p => [side(p, line, gap, 1), side(p, line, gap, -1)]).filter(p => p.length > 2);
  const path = polys => polys.map(p => 'M' + p.map(q => q.map(v => +v.toFixed(1)).join(' ')).join('L') + 'Z').join('');

  // Marks, on a 120 by 120 grid.
  const base = P('22,100 98,100 106,112 14,112');
  const ray = (deg, from, to) => { const t = deg * Math.PI / 180; return [[0, to], [7, to - 10], [5, from], [-5, from], [-7, to - 10]].map(([a, r]) => [60 + a * Math.cos(t) + r * Math.sin(t), 92 + a * Math.sin(t) - r * Math.cos(t)]); };
  const MARKS = {
    // Sunrise over the starting line.
    lockin: [...slice([P('30,92 30,72 45,55 75,55 90,72 90,92')], [60, 74, 5, -8], 6), ray(0, 46, 84), ray(-43, 46, 78), ray(43, 46, 78), ray(-79, 42, 58), ray(79, 42, 58), base],
    // One pillar, then two.
    stage1: [...slice([P('44,28 76,8 76,92 44,92')], [60, 56, 5, -8], 6), base],
    stage2: [...slice([P('26,46 55,28 55,92 26,92'), P('65,24 94,6 94,92 65,92')], [60, 56, 5, -8], 6), base],
    // An M cut like a crown, with a jewel in the middle.
    masters: [...slice([P('10,112 10,12 60,64 110,12 110,112 85,112 85,68 60,94 35,68 35,112')], [60, 78, 5, -8], 6), P('60,12 74,29 60,46 46,29')],
    // The trophy, with blades for handles.
    champions: [...slice([P('34,18 86,18 82,54 66,74 66,88 54,88 54,74 38,54')], [60, 48, 5, -8], 6), ...pair('4,10 27,24 31,54 44,72 22,60'), P('44,93 76,93 86,112 34,112'), P('60,0 67,7 60,14 53,7')],
    // The smaller cup for teams that miss the top 4.
    cup: [...slice([P('24,12 96,12 88,56 69,74 69,91 51,91 51,74 32,56')], [60, 46, 5, -8], 6), P('36,97 84,97 92,112 28,112')],
  };

  // Letters, 100 tall. Each is [width, outline, hole].
  const L = {
    A: [58, '18,0 40,0 58,100 40,100 37,80 21,80 18,100 0,100', '29,24 34,63 24,63'], C: [54, '10,0 44,0 54,10 54,35 36,35 36,18 18,18 18,82 36,82 36,65 54,65 54,90 44,100 10,100 0,90 0,10'],
    E: [47, '0,0 47,0 47,18 18,18 18,41 42,41 42,59 18,59 18,82 47,82 47,100 0,100'], F: [47, '0,0 47,0 47,18 18,18 18,42 42,42 42,60 18,60 18,100 0,100'],
    G: [54, '10,0 44,0 54,10 54,30 36,30 36,18 18,18 18,82 36,82 36,66 28,66 28,50 54,50 54,90 44,100 10,100 0,90 0,10'], H: [54, '0,0 18,0 18,41 36,41 36,0 54,0 54,100 36,100 36,59 18,59 18,100 0,100'],
    I: [18, '0,0 18,0 18,100 0,100'], K: [56, '0,0 18,0 18,38 36,0 56,0 33,48 56,100 36,100 18,60 18,100 0,100'], L: [46, '0,0 18,0 18,82 46,82 46,100 0,100'],
    M: [72, '0,0 20,0 36,46 52,0 72,0 72,100 54,100 54,46 41,82 31,82 18,46 18,100 0,100'], N: [56, '0,0 18,0 38,54 38,0 56,0 56,100 38,100 18,46 18,100 0,100'],
    O: [54, '10,0 44,0 54,10 54,90 44,100 10,100 0,90 0,10', '18,18 36,18 36,82 18,82'], P: [54, '0,0 44,0 54,10 54,50 44,60 18,60 18,100 0,100', '18,18 36,18 36,42 18,42'],
    R: [54, '0,0 44,0 54,10 54,45 47,53 54,61 54,100 36,100 36,62 18,62 18,100 0,100', '18,18 36,18 36,44 18,44'], S: [54, '10,0 44,0 54,10 54,32 36,32 36,18 18,18 18,35 54,53 54,90 44,100 10,100 0,90 0,68 18,68 18,82 36,82 36,64 0,46 0,10'],
    T: [50, '0,0 50,0 50,18 34,18 34,100 16,100 16,18 0,18'], U: [54, '0,0 18,0 18,82 36,82 36,0 54,0 54,90 44,100 10,100 0,90'],
    '/': [38, '22,0 38,0 16,100 0,100'], 1: [30, '0,16 16,0 30,0 30,100 12,100 12,26 0,26'], 2: [54, '10,0 44,0 54,10 54,46 22,82 54,82 54,100 0,100 0,76 36,38 36,18 18,18 18,32 0,32 0,10'],
  };
  // Large lettering gets one cut, through a letter that stays readable. Small lettering stays whole.
  function word(text, cut) {
    let x = 0, at = 0; const polys = [], up = text.toUpperCase(), through = up.lastIndexOf([...'TKMU'].find(c => up.includes(c)));
    for (const [i, ch] of [...up].entries()) {
      if (ch === ' ') { x += 20; continue; }
      const [w, ...shapes] = L[ch]; if (i === through) at = x + w / 2; for (const s of shapes) polys.push(P(s).map(([a, b]) => [a + x, b])); x += w + 7;
    }
    const w = x - 7; return { w, d: path(cut ? slice(polys, [at, 50, 5, -8], 6) : polys) };
  }

  const kind = name => name === 'LOCK//IN' ? 'lockin' : name === 'Champions' ? 'champions' : name.startsWith('Masters') ? 'masters' : name === 'Stage 1' ? 'stage1' : name === 'Stage 2' ? 'stage2' : 'cup';
  const isStage = name => kind(name).startsWith('stage'), tone = name => isStage(name) ? ' red' : '';   // the two stages are red
  const cache = {}, words = {};
  const mark = name => cache[kind(name)] ??= path(MARKS[kind(name)]);
  const letters = (name, cut) => words[name + !!cut] ??= word(name, cut);
  const img = (src, cls, w, h) => `<img class="${cls}" src="${src}" width="${w}" height="${h}" alt="">`;
  return {
    mark, isStage,
    logo: name => LOGOS[kind(name)],
    // The star alone, in dots. Only the official logos have one.
    star(name) { const l = LOGOS[kind(name)]; return l ? img(sharp() ? l.star : l.starCoarse, 'org-dots', 120, 120) : ''; },
    // The emblem alone. Decorative: the event name is always written next to it.
    icon: name => LOGOS[kind(name)] ? img(LOGOS[kind(name)].mark, 'emblem', 24, 24) : `<svg class="emblem${tone(name)}" viewBox="0 0 120 120" aria-hidden="true"><path fill-rule="evenodd" d="${mark(name)}"/></svg>`,
    // Emblem and lettering together, read out as the event name.
    lockup: (name, big) => { const l = LOGOS[kind(name)]; if (l) return big ? `<span class="official">${img(sharp() ? l.full : l.fullCoarse, 'event-dots', 240, l.h)}<span${/\d/.test(name) ? '' : ' class="sr"'}>${name}</span></span>` : `<span class="official">${name}</span>`; const { w, d } = letters(name, big); return `<span class="lockup"><svg class="emblem${tone(name)}" viewBox="0 0 120 120" aria-hidden="true"><path fill-rule="evenodd" d="${mark(name)}"/></svg><svg class="letters" viewBox="0 0 ${w} 100" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg><span class="sr">${name}</span></span>`; },
  };
})();
