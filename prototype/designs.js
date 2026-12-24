// Card designs being compared. Each one returns the inside of a card; designs.css holds their styles.
for (const c of CARDS) c.photo = PHOTOS[c.pid];
const DESIGNS = (() => {
  const top = c => `<span class="card-top"><span class="card-ovr">${c.overall}</span><span class="card-role">${cap1(c.role)}</span></span>`;
  const who = (c, U) => `<span class="card-name">${U.esc(c.name)}</span><span class="card-meta">${U.esc(c.tag)} ${c.year}</span><span class="card-meta card-event">${U.esc(c.event)}</span>`;
  const foot = (c, U) => `<span class="card-foot">${U.rarity(c.rarity)}<span>${c.salary} cap</span></span>`;
  const key = '<span class="card-key" aria-hidden="true"><span>Fir</span><span>Ent</span><span>Sup</span><span>Con</span><span>Clu</span></span>';
  const img = (c, cls, U) => c.photo ? `<img class="${cls}" src="${c.photo}" alt="" decoding="async">` : `<span class="${cls} no-photo">${U.print(c.attributes)}</span>`;
  const lines = c => `<span class="peek" aria-hidden="true">${ATTRS.map(a => `<span><i>${cap1(a)}</i><b>${c.attributes[a]}</b><u style="--v:${c.attributes[a]}"></u></span>`).join('')}</span>`;
  return {
    dots: { name: 'Dots', note: 'The photo stands behind the stat dots.', html: (c, U) => `${top(c)}${c.photo ? img(c, 'card-photo', U) : ''}<span class="card-print">${U.print(c.attributes, c.photo ? 5 : 10)}${key}</span>${who(c, U)}${foot(c, U)}` },
    portrait: { name: 'Portrait', note: 'The player fills the card. Stats move to the detail view.', html: (c, U) => `${img(c, 'pic', U)}${top(c)}<span class="gap"></span>${who(c, U)}${foot(c, U)}` },
    halftone: { name: 'Halftone', note: 'The photo is printed in dots, in the rarity color. Hover a card for its stats.', html: (c, U) => `${c.photo ? `<img class="pic" src="${DOT_PHOTOS[c.pid]}" alt="" decoding="async">` : img(c, 'pic', U)}${top(c)}<span class="gap">${lines(c)}</span>${who(c, U)}${foot(c, U)}` },
    sheet: { name: 'Stat sheet', note: 'All five stats as numbers, for players who compare.', html: (c, U) => `${top(c)}${img(c, 'pic', U)}${who(c, U)}<span class="nums">${ATTRS.map(a => `<span><b>${c.attributes[a]}</b><i>${cap1(a).slice(0, 3)}</i></span>`).join('')}</span>${foot(c, U)}` },
    poster: { name: 'Poster', note: 'The name runs up the side, like a match poster.', html: (c, U) => `<span class="side" style="--n:${Math.max(4, c.name.length)}">${U.esc(c.name)}</span>${img(c, 'pic', U)}<span class="card-role">${cap1(c.role)}</span><span class="gap"></span><span class="card-ovr">${c.overall}</span><span class="card-meta">${U.esc(c.tag)} ${c.year}</span>${foot(c, U)}` },
    window: { name: 'Color window', note: 'Rarity fills the background, so the best cards stand out most.', html: (c, U) => `<span class="win-box">${img(c, 'pic', U)}${top(c)}</span>${who(c, U)}${foot(c, U)}` },
  };
})();
