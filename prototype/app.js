// Screens. Each one is a function that returns HTML; clicks go through ACTS.
{
const $ = id => document.getElementById(id), app = $('app'), sheet = $('sheet'), ask = $('ask');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'vcg-demo-3', LOOK = 'vcg-card-design-2';
let design = 'halftone', sample = 'aspas-2283';
try { design = DESIGNS[localStorage.getItem(LOOK)] ? localStorage.getItem(LOOK) : design; } catch {}
let S, view = 'home', ui = { slot: null, role: 'all', q: '', sort: 'overall', mine: false, msg: '', focus: '', org: null }, test = null, match = null, timer = 0, saver = null;

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// A series in progress is saved too, so closing the page doesn't lose it.
const save = () => { S.live = match && match.state !== 'done' ? match : null; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const valid = s => s && 'org' in s && (!s.org || s.event) && Array.isArray(s.moves) && s.owned.every(i => byId[i]) ? s : null;
const load = () => { try { return valid(JSON.parse(localStorage.getItem(KEY)?.replaceAll('"Kickoff"', '"LOCK//IN"'))); } catch { return null; } };
const say = t => { $('say').textContent = t; };
// A short message that leaves by itself. Problems that need fixing stay on the page instead.
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function toast(title, text = '') {
  const t = document.createElement('li'), list = $('toasts'); let wait = 0, at = null;
  t.className = 'toast'; t.innerHTML = `<div><p><b>${esc(title)}</b></p>${text ? `<p class="muted">${esc(text)}</p>` : ''}</div><button class="btn btn-ghost" aria-label="Dismiss" type="button">${CROSS}</button>`;
  const leave = () => { clearTimeout(wait); t.dataset.out = ''; setTimeout(() => t.remove(), calm.matches ? 0 : 200); }, start = () => { clearTimeout(wait); wait = setTimeout(leave, 5000); }, hold = () => clearTimeout(wait);
  t.lastElementChild.onclick = leave;
  t.onpointerenter = t.onfocus = hold; t.onpointerleave = start; t.addEventListener('focusin', hold); t.addEventListener('focusout', start);
  // Swipe it sideways to dismiss it.
  t.onpointerdown = e => { at = e.clientX; };
  t.onpointermove = e => { if (at === null) return; const dx = e.clientX - at; if (Math.abs(dx) < 6 && !t.style.translate) return; t.setPointerCapture(e.pointerId); t.style.translate = `${dx}px`; t.style.opacity = 1 - Math.min(.8, Math.abs(dx) / 260); };
  t.onpointerup = t.onpointercancel = e => { const far = at !== null && Math.abs(e.clientX - at) > 70 && e.type === 'pointerup'; at = null; if (far) leave(); else t.style.translate = t.style.opacity = ''; };
  list.append(t); while (list.children.length > 3) list.firstElementChild.remove(); start();
}
const num = n => n.toLocaleString('en-US');

// --- Orgs ---
const byName = Object.fromEntries(ORGS.map(o => [o.name, o]));
// Decorative on purpose: the org's name is always written next to its logo.
const mark = tag => `<img class="mark" src="${orgOf(tag).mark}" alt="">`;
const dots = (tag, big) => `<img class="org-dots" src="${orgOf(tag)[big || devicePixelRatio >= 1.5 ? 'dots' : 'coarse']}" alt="">`;
// The demo starts on day 9, once you have picked an org.
const demo = () => ({ ...midSeason('LOUD'), org: null, demo: true });

// --- Dots ---
const dot = (c, r) => `M${c * 10 + 5} ${r * 10 + 5}h0`;
const level = v => 1 + Math.round((Math.max(40, Math.min(99, v)) - 40) / 59 * 9);
function print(attrs, rows = 10) {
  let on = '', off = '';
  ATTRS.forEach((a, g) => { for (let c = 0; c < 3; c++) for (let r = 0; r < rows; r++) rows - r <= Math.ceil(level(attrs[a]) * rows / 10) ? on += dot(g * 4 + c, r) : off += dot(g * 4 + c, r); });
  return `<svg viewBox="0 0 190 ${rows * 10}" aria-hidden="true"><path class="unlit" d="${off}"/><path class="lit" d="${on}"/></svg>`;
}
// Two teams side by side: your numbers on the left, theirs on the right, and the side that leads is brighter.
function duel(t, o, big) {
  const us = orgOf(S.org).name, plus = Math.round(t.chem / 12), side = (a, b) => a > b ? 'you' : b > a ? 'them' : 'even';
  const rows = ATTRS.map(a => ({ a, y: t.attrs[a] || 0, t: o.attrs[a] })), ahead = rows.filter(r => r.y > r.t).length;
  const team = (tag, name, n, note) => `<div class="duel-team">${big ? dots(tag) : ''}<div><p class="duel-name">${big ? '' : mark(tag)}<span>${esc(name)}</span></p><p class="duel-n">${n}</p><p class="mono muted">${note}</p></div></div>`;
  return `<section class="duel${big ? ' big' : ''}" aria-label="Team comparison"><div class="duel-top" data-lead="${side(t.rating + plus, o.power)}">${team(S.org, us, t.n ? t.rating : '–', plus ? `+${plus} chemistry` : 'No chemistry')}<p class="mono muted">Rating</p>${team(o.tag, o.name, o.power, '&nbsp;')}</div>
    <ul>${rows.map(r => `<li data-lead="${side(r.y, r.t)}"><span class="sr">${cap1(r.a)}: ${esc(us)} ${r.y}, ${esc(o.name)} ${r.t}.</span><div aria-hidden="true"><b>${r.y || '–'}</b><span>${cap1(r.a)}</span><b>${r.t}</b></div><div class="duel-bar" aria-hidden="true"><i><i style="width:${r.y}%"></i></i><i><i style="width:${r.t}%"></i></i></div></li>`).join('')}</ul>
    ${t.n ? `<p class="muted duel-sum">${ahead ? `You lead ${ahead} of 5 stats.` : 'They lead every stat.'} Bright means ahead.</p>` : ''}</section>`;
}
const BACKS = { starter: (x, y) => x === y || x + y === 8 };
function backArt(kind) { let on = '', off = ''; for (let x = 0; x < 9; x++) for (let y = 0; y < 9; y++) BACKS[kind](x, y) ? on += dot(x, y) : off += dot(x, y); return `<svg viewBox="0 0 90 90" aria-hidden="true"><path class="unlit" d="${off}"/><path class="lit" d="${on}"/></svg>`; }

// --- Pieces ---
const pips = r => `<span class="pips" aria-hidden="true">${TIERS.map((t, i) => `<i class="${i <= TIERS.indexOf(r) ? 'on' : ''}"></i>`).join('')}</span>`;
const rarity = r => `<span class="rarity" data-rarity="${r}">${pips(r)}<span class="rarity-word">${cap1(r)}</span></span>`;
const label = c => `${c.name}, ${c.role}, ${c.overall} overall, ${c.rarity}, ${c.team}, ${c.event}, salary ${c.salary}`;
const UI = { esc, rarity, print };
function card(id, act, tag = act ? 'button' : 'article', style = design) {
  const c = byId[id];
  return `<${tag} class="card d-${style}${c.photo ? ' has-photo' : ''}" data-rarity="${c.rarity}" aria-label="${esc(label(c))}"${act ? ` type="button" data-act="${act}" data-id="${id}"` : ''}><span class="card-in">${DESIGNS[style].html(c, UI)}</span></${tag}>`;
}
function stats(t) {
  const over = t.salary > CAP;
  return `<div class="stats${over ? ' over' : ''}"><div><p class="mono muted">Salary</p><p class="stat">${t.salary} <small>of ${CAP}</small></p><div class="meter"><div class="meter-fill" style="transform:scaleX(${Math.min(1, t.salary / CAP)})"></div></div><p class="mono ${over ? 'loss' : 'muted'}" style="margin-top:8px">${over ? `${t.salary - CAP} over the cap` : `${CAP - t.salary} left`}</p></div>
  <div><p class="mono muted">Rating</p><p class="stat">${t.n ? t.rating : '–'}</p></div><div><p class="mono muted">Chemistry</p><p class="stat">${t.chem}</p><p class="mono muted" style="margin-top:8px">${t.why.length ? esc(t.why.slice(0, 2).join(', ')) : 'No links yet'}</p></div></div>`;
}
function track() {
  const at = eventAt(S.day);
  return `<ol class="track" aria-label="Season circuit">${EVENTS.map((e, i) => { const p = S.places[i], now = !S.over && i === at.i; return `<li class="${p ? 'done' : now ? 'now' : ''}"${now ? ' aria-current="step"' : ''}${Math.abs(i - Math.max(1, Math.min(4, at.i))) > 1 ? ' data-far' : ''}>${EMBLEMS.icon(p ? p.event : now ? S.event.name : e.name)}<span>${esc(p ? p.event : now ? S.event.name : e.name)}</span><span>${p ? ord(p.place) : now ? `Day ${at.day} of ${e.days}` : i === at.i + 1 ? 'Next' : 'Later'}</span></li>`; }).join('')}</ol>`;
}
function problem() {
  const t = totals(S.squad);
  if (t.n < 5) return `Your five needs ${5 - t.n} more ${t.n === 4 ? 'player' : 'players'}.`;
  if (t.salary > CAP) return `You're ${t.salary - CAP} over the salary cap. Swap in someone cheaper.`;
  return '';
}
const report = () => test || S.report;
// A focused report shows its role icon or region logo in dots, and any other a scope. All but the regions take the glow color.
function focusArt(focus) {
  const src = SCOUT_ART[focus || 'all'][devicePixelRatio >= 1.5 ? 'dots' : 'coarse'];
  return !REGIONS.includes(focus) ? `<span class="scout-art role" style="--art:url(${src})"></span>` : `<img class="scout-art" src="${src}" alt="">`;
}
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const focusIcon = v => REGIONS.includes(v) ? `<img src="${SCOUT_ART[v].mark}" alt="">` : `<i style="--art:url(${SCOUT_ART[v || 'all'].mark})"></i>`;
const coins = n => `${num(n)} ${n === 1 ? 'coin' : 'coins'}`;
// What it takes to sign someone, shown wherever a player is on offer.
function offer(id, button = 'btn', withShortlist = false) {
  const c = byId[id], ok = canSign(S, id), gap = fee(id) - S.coins, stuck = !ok && !makesRoom(S, id).length;
  return `<div class="offer"><button class="${button}" data-act="sign" data-id="${id}" data-k="sign-${id}" aria-label="Sign ${esc(c.name)} for ${coins(fee(id))}"${stuck ? ' disabled' : ''} type="button">Sign for ${num(fee(id))}</button>${ok ? '' : `<p class="under">${gap > 0 ? `${coins(gap)} short` : 'No free spot'}</p>`}${withShortlist ? `<button class="btn btn-ghost" data-act="shortlist" data-id="${id}" aria-label="Shortlist ${esc(c.name)}" type="button">Shortlist</button>` : ''}</div>`;
}
const until = () => lastChance(S) ? 'Last chance: the shortlist clears when you play your next match.' : S.short.i === EVENTS.length - 1 ? 'Stays here until the season ends.' : `Stays here until you play your first match after ${S.event.name}.`;
const head = (t, p) => `<div class="head"><h1>${t}</h1><p class="muted">${p}</p></div>`;

// --- Screens ---
const SAMPLES = ['aspas-2283', 'saadhak-1015', 'jinggg-1657', 'boaster-2097'].filter(i => byId[i]);
const SCREENS = {
  org() {
    const o = orgOf(ui.org || S.org || ORGS[0].tag), wore = [...new Set(CARDS.filter(c => c.tag === o.tag).map(c => c.name))];
    return `${head('Choose your org', 'You represent them all season. Their region decides who you face in LOCK//IN and both stages.')}
      <div class="pickbar regions" role="group" aria-label="Region">${REGIONS.map(r => `<button class="btn" data-act="org-region" data-id="${r}" data-k="region-${r}" aria-pressed="${o.region === r}" type="button">${r}</button>`).join('')}</div>
      <div class="org-pick"><div class="org-grid" role="group" aria-label="${o.region} orgs">${ORGS.filter(x => x.region === o.region).map(x => `<button class="org-tile" data-act="org-look" data-id="${x.tag}" data-k="org-${x.tag}" aria-pressed="${x === o}" type="button">${dots(x.tag)}${mark(x.tag)}<span>${esc(x.name)}</span></button>`).join('')}</div>
      <section class="panel org-card" aria-live="polite">${dots(o.tag, true)}<div class="stack"><div><h2 class="title">${esc(o.name)}</h2><p class="muted">${o.region}</p></div>
      <div><p class="mono muted">Your regional rivals</p><ul class="rivals">${rivals(o.tag).map(x => `<li>${mark(x.tag)}<span>${x.tag}</span></li>`).join('')}</ul></div>
      ${wore.length ? `<p class="muted">Cards from their history: <span style="color:var(--ink)">${wore.slice(0, 6).map(esc).join(', ')}</span>${wore.length > 6 ? ` and ${wore.length - 6} more` : ''}.</p>` : ''}
      <button class="btn btn-primary btn-lg" data-act="org-join" data-id="${o.tag}" data-k="org-join" type="button">Represent ${esc(o.name)}</button></div></section></div>`;
  },
  designs() {
    const rest = SAMPLES.filter(i => i !== sample);
    return `${head('Card designs', 'Pick one and the whole game uses it. You can switch as often as you like.')}
      <div class="pickbar" role="group" aria-label="Player shown large">${SAMPLES.map(i => `<button class="btn" data-act="sample" data-id="${i}" data-k="sample-${i}" aria-pressed="${sample === i}" type="button">${esc(byId[i].name)}, ${byId[i].rarity}</button>`).join('')}</div>
      <div class="lab">${Object.entries(DESIGNS).map(([k, d]) => `<section class="panel option" data-on="${design === k}"><div><h2 class="section">${d.name}</h2><p class="muted">${d.note}</p></div><div class="big">${card(sample, '', 'article', k)}</div><div class="small">${rest.slice(0, 2).map(i => card(i, '', 'article', k)).join('')}</div><button class="btn" data-act="design" data-id="${k}" data-k="design-${k}" aria-pressed="${design === k}" type="button">${design === k ? 'In use' : `Use ${d.name.toLowerCase()}`}</button></section>`).join('')}</div>
      <div class="row" style="margin-top:24px"><button class="btn btn-lg" data-act="test-report" type="button">Open a test report</button><button class="btn btn-ghost btn-lg" data-go="squad" type="button">See it in your squad</button></div><p class="muted" style="margin-top:8px">Test reports are free and don’t affect your season.</p>`;
  },
  home() {
    const t = totals(S.squad), at = eventAt(S.day), bad = problem(), n = S.reports, me = place(S.event);
    let next;
    if (S.over) next = `<div><p class="mono muted">Season ${S.season} is over</p><h1>${esc(headline(S))}</h1></div><button class="btn btn-primary btn-lg" data-go="recap" type="button">See your season</button>`;
    else if (S.starter || S.report?.kind === 'starter') next = `<div><p class="mono muted">Season ${S.season}, day 1</p><h1>Meet your first five</h1><p class="muted" style="margin-top:8px">One player for each role, for free, and at least one epic. After that, you scout and sign your own.</p>${S.starter ? `<p class="org-line">${mark(S.org)}<span>You represent ${esc(orgOf(S.org).name)}.</span><button class="btn btn-ghost" data-go="org" type="button">Change</button></p>` : ''}</div><div class="pack-art">${backArt('starter')}</div><button class="btn btn-primary btn-lg" data-act="open-starter" type="button">Meet them</button>`;
    else {
      const o = opponent(S);
      next = `<div class="versus"><div><p class="mono muted event-line">${EMBLEMS.icon(S.event.name)}${esc(S.event.name)}, day ${at.day} of ${EVENTS[at.i].days}</p><h1>${esc(o.name)}</h1><p class="muted" style="margin-top:4px">${knows(S, o.tag) ? likes(o) : 'You don’t know how they play yet.'}</p></div>${dots(o.tag)}</div>${duel(t, o)}
      ${bad && !match ? `<div><p style="margin-bottom:12px">${bad}</p><button class="btn btn-primary btn-lg btn-block" data-go="squad" type="button">Fix your five</button></div>` : `<button class="btn btn-primary btn-lg btn-block" data-go="match" type="button">${match ? 'Continue match' : 'Prepare match'}</button>`}`;
    }
    const last = S.results[S.results.length - 1];
    return `<div class="hero"><section class="panel next">${next}</section><div class="stack">
      <section class="panel"><div class="between"><div><h2 class="section">${S.over ? 'Transfers are closed' : S.report?.kind === 'report' ? 'A report is waiting' : n ? `${n} ${n === 1 ? 'report' : 'reports'} ready` : 'No reports waiting'}</h2><p class="muted">${S.over ? 'They open again next season' : S.report?.kind === 'report' ? 'Sign, shortlist or pass' : n ? 'Five players in each one' : 'Win a match to earn one'}</p></div>${S.over || S.starter ? '' : `<button class="btn" data-go="scouting" type="button">${S.report ? 'Continue' : 'Scouting'}</button>`}</div>${S.short && !S.over ? `<p class="muted" style="margin-top:12px">On your shortlist: <span style="color:var(--ink)">${esc(byId[S.short.id].name)}</span>, ${S.coins >= fee(S.short.id) ? 'and you can afford them' : `${coins(fee(S.short.id) - S.coins)} short`}.${lastChance(S) ? ' Last chance before your next match.' : ''}</p>` : ''}</section>
      <section class="panel event-now">${EMBLEMS.star(S.event.name)}<div class="between"><h2 class="section">${EMBLEMS.lockup(S.event.name)}</h2><p class="mono muted">${S.over ? 'Final' : `Day ${at.day} of ${EVENTS[at.i].days}`}</p></div><p class="stat" style="margin-top:12px">${S.event.table.some(r => r.w + r.l) ? `${ord(me)} <small>of 8</small>` : 'Not started'}</p><p class="muted">${EVENTS[at.i + 1]?.cup ? `Top 4 reach ${EVENTS[at.i + 1].name}.` : 'The best team takes the title.'}</p><button class="btn btn-ghost" style="padding:0;margin-top:8px" data-go="season" type="button">See the table</button></section>
      ${last ? `<section class="panel"><p class="muted">Last match</p><p style="margin-top:4px"><span class="${last.us > last.them ? 'win' : 'loss'}">${last.us > last.them ? 'Win' : 'Loss'}</span> <span class="mono" style="font-size:14px">${last.us} : ${last.them}</span> against ${esc(last.opp)}</p>${mapLine(last)}</section>` : ''}</div></div>
      ${t.n ? `<section class="sec"><div class="between"><h2 class="section">Your five</h2><button class="btn btn-ghost" style="padding-right:0" data-go="squad" type="button">Edit squad</button></div><div class="fives strip" role="group" tabindex="0" aria-label="Your five players">${ROLES.map(r => S.squad[r] ? card(S.squad[r], 'detail') : '').join('')}</div></section>` : ''}
      <section class="sec">${track()}</section>`;
  },
  squad() {
    const t = totals(S.squad), slot = ui.slot, used = Object.values(S.squad), pids = ROLES.filter(r => r !== slot && S.squad[r]).map(r => byId[S.squad[r]].pid);
    const list = S.owned.map(i => byId[i]).filter(c => !used.includes(c.id) && (!slot || fits(c, slot) && !pids.includes(c.pid))).sort((a, b) => b.overall - a.overall);
    return `<div class="between head"><div><h1>Squad</h1><p class="muted">Five roles, one salary cap.</p></div><button class="btn" data-act="auto" type="button">Fill best five</button></div>${stats(t)}
      <div class="fives strip" style="margin-top:16px">${ROLES.map(r => `<div class="slotwrap" data-on="${slot === r}">${S.squad[r] ? card(S.squad[r], 'detail') : `<button class="slot" data-act="slot" data-slot="${r}" type="button"><b aria-hidden="true">+</b>${cap1(r)}</button>`}<button class="btn swap" data-act="slot" data-slot="${r}" data-k="slot-${r}" aria-pressed="${slot === r}" aria-label="${S.squad[r] ? 'Swap' : 'Add'} ${r}" type="button">${slot === r ? 'Cancel' : `${S.squad[r] ? 'Swap' : 'Add'}<span class="long">${r}</span>`}</button></div>`).join('')}</div>
      <p id="msg" class="${ui.bad ? 'error' : 'muted'}" style="margin-top:12px;min-height:20px">${esc(ui.msg || problem() || (slot ? '' : 'Your five is ready. Swap a role to try someone else.'))}</p>
      <section class="sec" id="bench" style="margin-top:24px"><div class="between"><h2 class="section">${slot ? `Choose your ${slot}` : 'Bench'}</h2><p class="mono muted">${slot ? `${list.length} ${list.length === 1 ? 'player' : 'players'}` : `${S.owned.length} of ${ROSTER} players`}</p></div><p class="muted" style="margin-bottom:12px">${!slot ? 'Benched players don’t use your salary cap. Open one to play or sell them.' : slot === 'flex' ? 'Any role can play flex.' : `Flex players can also play ${slot}.`}</p>
      ${list.length ? `<div class="bench">${list.map(c => `<div>${card(c.id, slot ? 'place' : 'detail')}<p class="under">${slot ? delta(c, slot) : `Sells for ${num(worth(c.id))}`}</p></div>`).join('')}</div>` : `<div class="panel"><p>${slot ? `Nobody on your bench can play ${slot}.` : 'Your bench is empty.'}</p><button class="btn" style="margin-top:12px" data-go="scouting" type="button">Scout players</button></div>`}</section>`;
  },
  scouting() {
    if (report()) return stage();
    const n = S.reports, free = ROSTER - S.owned.length, aim = ui.focus, broke = aim && S.coins < FOCUS_FEE, opt = v => `<li role="option" id="focus-${v || 'all'}" data-act="focus-pick" data-id="${v}" aria-selected="${v === aim}">${focusIcon(v)}<span>${v ? cap1(v) : 'Anyone'}</span>${v === aim ? TICK : ''}</li>`;
    const main = S.over ? `<div><h2 class="title">Transfers are closed</h2><p class="muted">Your roster is final. Scouting opens again next season.</p></div><button class="btn btn-primary btn-lg" data-go="recap" type="button">See your season</button>`
      : S.starter ? `<div><h2 class="title">Meet your first five</h2><p class="muted">One player for each role, for free.</p></div><button class="btn btn-primary btn-lg" data-act="open-starter" type="button">Meet them</button>`
      : `<div><h2 class="title">${n ? `${n} ${n === 1 ? 'report' : 'reports'} ready` : 'No reports waiting'}</h2><p class="muted">You get one for every win, and one when an event starts.</p></div>${n ? `<div class="field"><span class="mono muted" id="focus-label">Focus</span><div class="select"><button class="select-btn" id="focus" data-act="focus-open" data-k="focus" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="focus-list" aria-labelledby="focus-label focus-now" type="button">${focusIcon(aim)}<span id="focus-now">${aim ? `${cap1(aim)}, ${FOCUS_FEE} coins` : 'Anyone, free'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      <ul class="select-list" id="focus-list" role="listbox" aria-labelledby="focus-label" hidden>${opt('')}${[['Role', ROLES], ['Region', REGIONS]].map(([t, all]) => `<li role="group" aria-labelledby="focus-${t}"><p class="mono muted" id="focus-${t}">${t}, ${FOCUS_FEE} coins</p><ul role="presentation">${all.map(opt).join('')}</ul></li>`).join('')}</ul></div></div><button class="btn btn-primary btn-lg" data-act="scout" data-k="scout" type="button"${broke ? ' disabled' : ''}>${aim ? `Open for ${FOCUS_FEE} coins` : 'Open report'}</button>${broke ? `<p class="muted">You need ${coins(FOCUS_FEE - S.coins)} more to choose a focus.</p>` : ''}` : '<button class="btn btn-primary btn-lg" data-go="home" type="button">Go to your next match</button>'}`;
    const c = S.short && byId[S.short.id];
    return `${head('Scouting', 'Each report finds five players you don’t have. Sign one, shortlist one or pass.')}
      <div class="hero"><section class="panel next scout"><div class="pack-art">${focusArt(aim)}</div><div class="stack">${main}</div></section>
      <div class="stack"><section class="panel"><h2 class="section">Shortlist</h2>${c && !S.over ? `<div class="short-row">${card(c.id, 'detail')}<div><p class="muted">${until()}</p>${offer(c.id)}</div></div>` : '<p class="muted">Found someone you can’t afford? Shortlist them, and they wait while you save.</p>'}</section>
      <section class="panel between"><div><h2 class="section">${S.owned.length} of ${ROSTER} players</h2><p class="muted">${free ? `${free} free ${free === 1 ? 'spot' : 'spots'}` : 'Sell someone before you sign'}</p></div><button class="btn" data-go="squad" type="button">Squad</button></section></div></div>
      <section class="sec"><h2 class="section" style="margin-bottom:12px">Chances and fees</h2><div class="panel odds">${TIERS.map(k => `<div>${rarity(k)}<p class="stat" style="margin-top:4px">${ODDS[k]}%</p><p class="mono muted">Sign ${num(FEE[k])}</p><p class="mono muted">Sell ${num(FEE[k] / 2)}</p></div>`).join('')}</div>
      <p class="muted" style="margin-top:12px">The chances above are for four of the five players. The other is always rare or better: 67.5% rare, 25% epic and 7.5% legendary. They come out in random order. You’re guaranteed to find a legendary within ${PITY - S.pity} ${PITY - S.pity === 1 ? 'report' : 'reports'}, unless your focus has none left. Coins can never be bought with real money.</p></section>
      ${S.moves.length ? `<section class="sec"><h2 class="section">Your transfers</h2><ol class="list" style="margin-top:12px">${[...S.moves].reverse().slice(0, 8).map(m => `<li><span>${m.way === 'in' ? 'Signed' : 'Sold'} ${esc(byId[m.id].name)} <span class="muted">${esc(m.event)}</span></span><span class="mono" style="line-height:20px;white-space:nowrap">${m.way === 'in' ? '−' : '+'}${num(m.coins)}</span></li>`).join('')}</ol></section>` : ''}`;
  },
  players() {
    const q = ui.q.trim().toLowerCase(), set = CARDS.filter(c => (!ui.mine || S.owned.includes(c.id)) && (ui.role === 'all' || c.role === ui.role) && (!q || `${c.name} ${c.team} ${c.tag} ${c.event} ${c.region}`.toLowerCase().includes(q)));
    set.sort((a, b) => ui.sort === 'name' ? a.name.localeCompare(b.name) : ui.sort === 'salary' ? a.salary - b.salary : ui.sort === 'year' ? b.year - a.year || b.overall - a.overall : b.overall - a.overall);
    const opt = (v, l, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`;
    return `<div class="between head"><div><h1>Players</h1><p class="muted">Everyone your scouts can find. ${S.owned.length} of the ${CARDS.length} play for you.</p></div><button class="btn" data-act="mine" data-k="mine" aria-pressed="${ui.mine}" type="button">${ui.mine ? 'Show everyone' : 'Show yours'}</button></div>
      <div class="tools"><label class="field"><span class="mono muted">Search</span><input id="q" type="search" placeholder="Player, team or event" value="${esc(ui.q)}" autocomplete="off"></label><label class="field"><span class="mono muted">Role</span><select id="role">${opt('all', 'All roles', ui.role)}${ROLES.map(r => opt(r, cap1(r), ui.role)).join('')}</select></label><label class="field"><span class="mono muted">Sort by</span><select id="sort">${opt('overall', 'Rating', ui.sort)}${opt('salary', 'Lowest salary', ui.sort)}${opt('year', 'Newest', ui.sort)}${opt('name', 'Name', ui.sort)}</select></label></div>
      ${set.length ? `<div class="bench">${set.map(c => `<div>${card(c.id, 'detail')}<p class="under"${S.owned.includes(c.id) ? ' style="color:var(--ink)"' : ''}>${S.owned.includes(c.id) ? 'Yours' : S.short?.id === c.id ? 'Shortlisted' : `Fee ${num(fee(c.id))}`}</p></div>`).join('')}</div>` : `<div class="panel"><p>No players match. Try another name or role${ui.mine ? ', or show everyone' : ''}.</p></div>`}`;
  },
  season() {
    const rows = ranked(S.event), cut = !!EVENTS[eventAt(S.day).i + 1]?.cup, w = S.results.filter(r => r.us > r.them).length;
    return `<div class="between head"><div><h1>Season ${S.season}</h1><p class="muted">${esc(orgOf(S.org).name)}. ${S.over ? 'Finished' : `Day ${S.day} of ${DAYS}`}, ${w} ${w === 1 ? 'win' : 'wins'} and ${S.results.length - w} ${S.results.length - w === 1 ? 'loss' : 'losses'}.</p></div><button class="btn${S.over ? ' btn-primary' : ''}" data-go="recap" type="button">${S.over ? 'See your season' : 'Preview recap'}</button></div>${track()}
      <div class="two sec"><section class="panel"><h2 class="section big-event">${EMBLEMS.lockup(S.event.name, true)}</h2><p class="muted" style="margin-top:12px">${cut ? `The top 4 qualify for ${EVENTS[eventAt(S.day).i + 1].name}.` : 'Rounds won and lost break ties.'}</p><table class="standings" style="margin-top:12px"><thead><tr><th><span class="sr">Place</span></th><th>Team</th><th>W</th><th>L</th><th>Rounds</th></tr></thead><tbody>${rows.map((t, i) => `<tr class="${t.you ? 'you' : ''}${cut && i === 3 ? ' cut' : ''}"><td>${i + 1}</td><td><span class="team">${mark(t.tag)}${esc(t.name)}</span></td><td>${t.w}</td><td>${t.l}</td><td>${t.d > 0 ? '+' : ''}${t.d}</td></tr>`).join('')}</tbody></table></section>
      <section class="panel"><h2 class="section">Your matches</h2>${S.results.length ? `<ol class="list" style="margin-top:12px">${[...S.results].reverse().slice(0, 8).map(r => `<li><span><span class="${r.us > r.them ? 'win' : 'loss'}">${r.us > r.them ? 'Win' : 'Loss'}</span><span class="team">${mark(byName[r.opp].tag)}${esc(r.opp)}</span>${mapLine(r)}</span><span class="mono" style="line-height:20px;white-space:nowrap">${r.us} : ${r.them}</span></li>`).join('')}</ol>` : '<p class="muted" style="margin-top:8px">Your first match is waiting on the home screen.</p>'}</section></div>
      ${S.trophies.length ? `<section class="sec"><h2 class="section">Past seasons</h2><ol class="list" style="margin-top:8px">${S.trophies.map(t => `<li><span class="team">${t.org ? mark(t.org) : ''}${esc(t.line)}</span><span class="mono muted" style="line-height:20px;white-space:nowrap">Season ${t.season}</span></li>`).join('')}</ol></section>` : ''}`;
  },
  match() {
    if (match) return { veto: vetoView, plans: plansView, live: liveView, half: liveView, done: resultView }[match.state]();
    if (S.over) return SCREENS.home();
    const bad = problem(), t = totals(S.squad), o = opponent(S), at = eventAt(S.day);
    return `<div class="live" style="max-width:860px"><div class="head"><p class="mono muted event-line">${EMBLEMS.icon(S.event.name)}${esc(S.event.name)}, day ${at.day}</p><h1>${esc(orgOf(S.org).name)} vs ${esc(o.name)}</h1><p class="muted">Best of three maps.${knows(S, o.tag) ? ` ${likes(o)}` : ''}</p></div>
      <div class="stack" style="gap:32px">${duel(t, o, true)}
      <div>${lastChance(S) ? `<p class="muted">Playing this match clears ${esc(byId[S.short.id].name)} from your shortlist.</p>` : ''}<p class="muted">Your five is locked in once the veto starts.</p><p id="msg" class="error" style="min-height:20px;margin-bottom:8px">${esc(ui.msg || bad)}</p><div class="row"><button class="btn btn-primary btn-lg" data-act="start-veto" data-k="start-veto" type="button">Start the map veto</button><button class="btn btn-ghost btn-lg" data-go="squad" type="button">Edit squad</button></div></div></div></div>`;
  },
  recap() {
    const w = S.results.filter(r => r.us > r.them).length;
    return `<div class="recap-view"><canvas id="recap" width="1080" height="1920" role="img" aria-label="${esc(`${orgOf(S.org).name}. ${headline(S)}. ${w} wins and ${S.results.length - w} losses. ${S.places.map(p => `${p.event} ${ord(p.place)}`).join(', ')}. ${recapLines().join('. ')}.`)}"></canvas>
      <div><h1>${S.over ? 'Your season, ready to share' : 'Your season so far'}</h1><p class="muted" style="margin-top:8px;max-width:44ch">${S.over ? `${saver ? 'Save the image and send it to your friends.' : 'Take a screenshot to share it with your friends.'} Your five retires with it, and the next season starts with a new one.` : 'This image fills in as you play and is finished after Champions.'}</p><div class="row" style="margin-top:24px">${saver ? '<button class="btn btn-primary btn-lg" data-act="image" data-k="image" type="button">Save image</button>' : ''}${S.over ? `<button class="btn btn-lg${saver ? '' : ' btn-primary'}" data-act="next-season" type="button">Start season ${S.season + 1}</button>` : '<button class="btn btn-lg" data-go="season" type="button">Back to season</button>'}</div><p id="msg" class="muted" style="margin-top:12px;min-height:20px"></p></div></div>`;
  },
};
function delta(c, slot) {
  const now = totals(S.squad), then = totals({ ...S.squad, [slot]: c.id }), s = n => (n > 0 ? '+' : '') + n, over = then.salary - CAP;
  return over > 0 ? `<span class="loss">${over} over the cap</span>` : now.n === then.n ? `Rating ${s(then.rating - now.rating)}, chem ${s(then.chem - now.chem)}` : `Salary ${then.salary} of ${CAP}`;
}
function planPicker(side) {
  const m = match, theirs = m.o.plans[flipSide(side)];
  return `<fieldset class="choices"><legend>Your plan on ${side}</legend>${knows(S, m.o.tag) ? `<p class="help">They like ${PLANS[theirs].as} on ${flipSide(side)}.</p>` : ''}${plansFor(side).map(k => { const p = PLANS[k]; return `<button class="choice" data-act="plan" data-side="${side}" data-id="${k}" data-k="plan-${k}" aria-pressed="${m.plans[side] === k}" type="button"><b>${p.name}</b><span class="muted">${p.note} Beats ${PLANS[p.beats].as}, loses to ${PLANS[counterTo(k)].as}.</span><span class="state">${p.uses.map(a => `${cap1(a)} ${m.t.attrs[a]}`).join(', ')}</span></button>`; }).join('')}</fieldset>`;
}

// --- Opening a report ---
const reportName = o => o.kind === 'starter' ? 'Your first five' : o.kind === 'test' ? 'Test report' : o.focus ? `${cap1(o.focus)} report` : 'Scouting report';
function stage() {
  const o = report(), n = o.ids.length;
  if (o.i >= n) return decide(o);
  const c = byId[o.ids[o.i]], big = TIERS.indexOf(c.rarity) > 1, art = o.kind === 'starter' ? backArt('starter') : focusArt(o.focus), best = TIERS[Math.max(...o.ids.map(id => TIERS.indexOf(byId[id].rarity)))];
  // Sealed until you tear the strip. The light in the cut hints at the best card inside.
  if (!o.torn && !o.i) return `<div class="stage"><h1 class="title">${esc(reportName(o))}</h1>
    <button class="seal" id="seal" data-act="tear" data-k="seal" style="--leak:var(--${TIERS.indexOf(best) > 1 ? best : 'ink'})" aria-label="Open the report" type="button"><span class="seal-body">${art}<span class="mono muted">${n} players</span></span><span class="seal-cut"></span><span class="seal-strip"><span class="mono">Tear here</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span></button>
    <p class="muted">Drag across the strip, or press it.</p><button class="btn" data-act="reveal-all" type="button">Reveal all</button></div>`;
  return `<div class="stage"><h1 style="font-size:24px;line-height:32px;letter-spacing:-.96px">${esc(reportName(o))}</h1><div class="tray" aria-hidden="true">${o.ids.map((id, k) => k < o.i ? `<span class="seen" data-rarity="${byId[id].rarity}">${byId[id].overall}${pips(byId[id].rarity)}</span>` : `<span class="${k === o.i ? 'on' : ''}">${k + 1}</span>`).join('')}</div>
    <button class="flip" id="flip" data-act="flip" data-open="false" data-k="flip" aria-label="Reveal player ${o.i + 1} of ${n}" type="button"><span class="flip-in"><span class="back"${big ? ` data-glow style="--glow:var(--${c.rarity})"` : ''}>${art}</span><span class="flip-front" aria-hidden="true">${card(c.id, '', 'span')}</span></span></button>
    <div id="cap"><p class="muted">Player ${o.i + 1} of ${n}. ${big ? 'This one glows.' : 'Drag the card to turn it, or press it.'}</p></div><button class="btn" data-act="reveal-all" type="button">Reveal all</button></div>`;
}
function decide(o) {
  const five = under => `<div class="fives sum">${o.ids.map(id => `<div>${card(id, 'detail')}${under(id)}</div>`).join('')}</div>`, free = ROSTER - S.owned.length;
  if (o.kind === 'starter') return `${head('Your first five', 'They’re yours for the season, until you sell them.')}${five(() => '')}<div class="row" style="margin-top:24px"><button class="btn btn-primary btn-lg" data-act="auto-start" type="button">Use these five</button></div>`;
  if (o.kind === 'test') return `${head('Test report', 'In a real report, you could sign one of these players.')}${five(id => `<p class="under">Fee ${num(fee(id))}</p>`)}<div class="row" style="margin-top:24px"><button class="btn btn-primary btn-lg" data-act="end-test" type="button">Back to card designs</button><button class="btn btn-lg" data-act="test-report" type="button">Open another</button></div>`;
  return `${head('Sign one, or keep looking', `You have ${coins(S.coins)} and ${free ? `${free} free ${free === 1 ? 'spot' : 'spots'}` : 'no free spots'}. Under each player, you see what they’d change in your five.${S.short ? ` Shortlisting someone replaces ${esc(byId[S.short.id].name)}.` : ''}`)}${five(id => `<p class="under effect">${delta(byId[id], byId[id].role)}</p>${offer(id, 'btn', true)}`)}
    <div class="row" style="margin-top:24px"><button class="btn btn-lg" data-act="pass" type="button">Pass on all five</button><button class="btn btn-ghost btn-lg" data-go="squad" type="button">Check your squad first</button></div>`;
}
function reveal() { ui.msg = ''; save(); go('scouting', true); ($('seal') || $('flip'))?.focus({ preventScroll: true }); }
// Turn the card over. Epic and legendary cards build up first; pressing again skips the wait.
const BUILD = { epic: 650, legendary: 1500 };
let building = 0;
function turnCard(b, way = 1) {
  const o = report(), n = o.ids.length, c = byId[o.ids[o.i]], last = o.i === n - 1, wait = calm.matches || b.dataset.building ? 0 : BUILD[c.rarity];
  clearTimeout(building);
  if (wait) { b.dataset.building = c.rarity; EFFECTS.charge(b, c.rarity, wait); building = setTimeout(() => { if (b.isConnected) turnCard(b, way); }, wait); return; }
  const t = `${c.name}, ${c.rarity} ${c.role}.`, next = last ? 'to see all five' : 'for the next one';
  delete b.dataset.building; Object.assign(b.dataset, { open: 'true', quiet: '', won: c.rarity }); b.firstElementChild.style.transform = way < 0 ? 'rotateY(-180deg)' : '';
  EFFECTS.burst(b, c.rarity);
  b.setAttribute('aria-label', `${t} ${last ? 'See all five' : 'Next player'}`); say(t);
  $('cap').innerHTML = `<p class="won" data-rarity="${c.rarity}">${cap1(c.rarity)}</p><p class="muted">${esc(c.name)}, ${c.role}. Press again ${next}.</p>`;
}
// Dragging: across the strip to tear the report open, or across a card to turn it.
let drag = null, dragged = false;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('#seal, #flip'); dragged = false;
  if (b && e.button === 0 && !b.dataset.building && !b.dataset.torn && b.dataset.open !== 'true') drag = { b, x: e.clientX, w: b.offsetWidth, id: e.pointerId, n: 0 };
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.b.isConnected) return drag = null;
  const { b, w } = drag, dx = e.clientX - drag.x; if (!dragged && Math.abs(dx) < 6) return;
  if (!dragged) { dragged = true; b.dataset.drag = ''; try { b.setPointerCapture(e.pointerId); } catch {} }
  if (b.id === 'seal') { drag.n = Math.max(0, Math.min(1, dx / (w * .8))); b.style.setProperty('--cut', drag.n); }
  else { drag.n = Math.max(-1, Math.min(1, dx / (w * 1.1))); b.firstElementChild.style.transform = `rotateY(${drag.n * 85}deg)`; EFFECTS.lean(b, byId[report().ids[report().i]].rarity, Math.abs(drag.n)); }
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { b, n } = drag, done = e.type === 'pointerup' && Math.abs(n) > .45; drag = null; if (!dragged || !b.isConnected) return;
  delete b.dataset.drag;
  if (b.id === 'seal') return done ? ACTS.tear(b) : b.style.setProperty('--cut', 0);
  if (!done) { b.firstElementChild.style.transform = ''; EFFECTS.stop(); } else turnCard(b, n);
}
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
// The click that ends a drag is not a press.
document.addEventListener('click', e => { if (dragged && e.detail && e.target.closest?.('#seal, #flip')) { e.stopImmediatePropagation(); e.preventDefault(); } dragged = false; }, true);

// --- Match: veto, plans, rounds ---
const likes = o => `They like ${PLANS[o.plans.attack].as} on attack and ${PLANS[o.plans.defense].as} on defense.`;
// The spy: pay to learn how they play, before a map or at halftime.
function spy() {
  const o = match.o, known = knows(S, o.tag), broke = S.coins < TIP_FEE;
  return `<section class="panel spy" aria-labelledby="spy-title"><img class="org-dots" src="${SPY_ART[devicePixelRatio >= 1.5 ? 'dots' : 'coarse']}" alt=""><div><h2 class="section" id="spy-title" tabindex="-1">The spy</h2>${known ? `<p>${likes(o)}</p><p class="muted">“You didn’t hear it from me.”</p>`
    : `<p>“I hear things. For a price, I’ll tell you how they play.”</p><p class="muted">${broke ? `A tip costs ${coins(TIP_FEE)}, and you have ${num(S.coins)}.` : `Covers attack and defense, and stays true all season.`}</p>`}</div>${known ? '' : `<button class="btn" data-act="tip" data-k="tip" type="button"${broke ? ' disabled' : ''}>Buy tip, ${coins(TIP_FEE)}</button>`}</section>`;
}
const mapLine = r => r.maps ? `<span class="map-line">${r.maps.map(g => `${g.map} ${g.us}:${g.them}`).join(', ')}</span>` : '';
const art = map => `<span class="art"><img src="${MAP_ART[map]}" alt=""></span>`;
const picked = g => g.by === 'you' ? 'Your pick' : g.by === 'them' ? 'Their pick' : 'Last map';
const feed = s => { const g = match.maps[match.cur]; match.feed.unshift([`${g.us} : ${g.them}`, s]); };
function star(a) { return match.five.map(id => byId[id]).sort((x, y) => y.attributes[a] - x.attributes[a])[0].name; }
const seriesHead = m => `<div class="series-head"><span class="team">${mark(S.org)}<span>${esc(orgOf(S.org).name)}</span></span><b class="mono">${m.us} : ${m.them}</b><span class="team">${mark(m.o.tag)}<span>${esc(m.o.name)}</span></span></div>`;
const strip = m => `<ol class="series" aria-label="Maps in this series">${m.maps.map((g, i) => { const n = g.us + g.them, over = wonAt(g.us, g.them); return `<li${i === m.cur && m.state !== 'done' ? ' aria-current="step"' : ''}${m.state === 'done' && !n ? ' class="unused"' : ''}>${art(g.map)}<div><p class="mono muted">Map ${i + 1}</p><p><b>${g.map}</b></p><p class="muted">${over ? `<span class="${g.us > g.them ? 'win' : 'loss'}">${g.us > g.them ? 'Win' : 'Loss'}</span> <span class="mono">${g.us} : ${g.them}</span>` : m.state === 'done' ? 'Not needed' : `${picked(g)}. ${g.side ? `Start on ${g.side}` : ''}`}</p></div></li>`; }).join('')}</ol>`;

function vetoView() {
  const m = match, t = turn(m), n = m.veto.length, them = esc(m.o.name), mine = t?.who === 'you', open = mapsLeft(m);
  const [title, help] = !t ? ['The maps are set', 'Win two of the three to take the match.'] : !mine ? [`${them} ${t.act === 'side' ? `choose their side on ${t.map}` : t.act === 'ban' ? 'are banning a map' : 'are picking a map'}`, 'One moment.']
    : t.act === 'ban' ? ['Ban a map', 'Take away a map that suits them more than you.'] : t.act === 'pick' ? ['Pick a map', 'Choose one you want to play. They choose which side to start on.']
    : [`Choose your side on ${t.map}`, `${m.maps.find(g => g.map === t.map).by ? 'They picked this map, so you choose the side.' : 'You had the first ban, so you choose the side on the last map.'} You swap after 12 rounds. Lead by three or more at halftime and you carry momentum into the second half.`];
  const steps = VETO.map((act, i) => ({ act, who: i % 2 ? rival(m.first) : m.first, map: m.veto[i]?.map })).concat({ act: 'last', map: m.veto[6]?.map });
  const sideButton = side => `<button class="btn" data-act="side" data-id="${side}" data-k="side-${side}" aria-label="Start on ${side}, you ${sideScore(m.t.attrs, side)}, them ${sideScore(m.o.attrs, flipSide(side))}" type="button"><b>${cap1(side)}</b><span class="duo">${[[S.org, sideScore(m.t.attrs, side)], [m.o.tag, sideScore(m.o.attrs, flipSide(side))]].map(([tag, n], i, a) => `<span${n >= a[1 - i][1] ? ' class="lead"' : ''}>${mark(tag)}${n}</span>`).join('')}</span></button>`;
  const tile = map => {
    const v = m.veto.find(x => x.map === map), g = m.maps.findIndex(x => x.map === map), y = mapScore(m.t.attrs, map), o = mapScore(m.o.attrs, map), can = mine && t.act !== 'side' && !v, on = can && ui.map === map;
    const label = !v || v.act === 'ban' ? '' : `Map ${g + 1}${v.act === 'pick' ? '' : `, ${picked(m.maps[g]).toLowerCase()}`}`;
    const by = verb => `<span class="by">${verb} by ${mark(v.who === 'you' ? S.org : m.o.tag)}<span class="sr">${v.who === 'you' ? 'you' : them}</span></span>`;
    const set = m.maps[g]?.side, chose = set && (m.maps[g].by ? rival(m.maps[g].by) : m.first);
    const badge = set ? `<span class="side-badge">${mark(chose === 'you' ? S.org : m.o.tag)}<span><span class="sr">${chose === 'you' ? 'You' : them} </span>picks ${chose === 'you' ? set : flipSide(set)}</span></span>` : '';
    const pick = mine && t.act === 'side' && t.map === map ? `<div class="side-pick" role="group" aria-label="Your starting side on ${map}"><p><b>${map}</b>Start on</p>${sideButton('defense')}${sideButton('attack')}</div>` : '';
    const inner = `${art(map)}${badge}<span class="map-body"><b>${map}</b>${label ? `<span class="mono label">${label}</span>` : ''}${v?.act === 'ban' ? by('Banned') : v ? `${v.act === 'pick' ? by('Picked') : ''}` : `<span class="vs${y >= o ? ' lead' : ''}"><span>You</span><span class="bar"><i style="width:${y}%"></i></span><span>${y}</span></span><span class="vs${o >= y ? ' lead' : ''}"><span>Them</span><span class="bar"><i style="width:${o}%"></i></span><span>${o}</span></span>`}</span>`;
    return can ? `<button class="map-tile" data-act="map" data-id="${map}" data-k="map-${map}" aria-pressed="${on}" type="button">${inner}</button>` : `<div class="map-tile" data-state="${v ? v.act : 'open'}">${inner}${pick}</div>`;
  };
  return `<div class="veto"><div class="head"><p class="mono muted">Map veto against ${them}</p><h1 tabindex="-1" id="turn">${title}</h1><p class="muted">${help}</p></div>
    <ol class="steps" aria-label="Veto order">${steps.map((x, i) => `<li${t && t.act !== 'side' && i === n ? ' aria-current="step"' : ''}${x.map ? ' class="did"' : ''}>${x.who ? mark(x.who === 'you' ? S.org : m.o.tag) : '<span class="mark"></span>'}<span>${x.act === 'last' ? 'Last' : cap1(x.act)}</span><span class="sr">${x.who ? `by ${x.who === 'you' ? 'you' : them}` : ''}${x.map ? `: ${x.map}` : ''}</span></li>`).join('')}</ol>
    <div class="map-grid" role="group" aria-label="Maps">${Object.keys(MAPS).map(tile).join('')}</div>
    ${!t || mine && t.act !== 'side' ? `<div class="confirm"><p id="msg" class="error">${esc(ui.msg)}</p>${t ? `<button class="btn btn-primary btn-lg" data-act="veto-ok" data-k="veto-ok" type="button">${ui.map && open.includes(ui.map) ? `${cap1(t.act)} ${ui.map}` : `${cap1(t.act)} a map`}</button>` : '<button class="btn btn-primary btn-lg" data-act="to-plans" data-k="to-plans" type="button">Prepare map 1</button>'}</div>` : ''}</div>`;
}
function plansView() {
  const m = match, g = m.maps[m.cur], last = m.maps[m.cur - 1];
  return `<div class="live" style="max-width:860px">${seriesHead(m)}
    ${last ? `<section class="panel map-end"><h2 class="title"><span class="${last.us > last.them ? 'win' : 'loss'}">${last.us > last.them ? 'Win' : 'Loss'}</span> on ${last.map}, <span class="mono">${last.us} : ${last.them}</span></h2><p class="muted">${esc(reason(m, last))}</p></section>` : ''}
    <div class="head"><h1 tabindex="-1" id="turn">Map ${m.cur + 1}: ${g.map}</h1><p class="muted">You start on ${g.side}. ${g.map} rewards ${MAPS[g.map].keys.join(' and ')}.</p></div>${strip(m)}
    <div class="stack" style="gap:32px;margin-top:32px">${spy()}${[g.side, flipSide(g.side)].map(planPicker).join('')}<div><p id="msg" class="error" style="min-height:20px;margin-bottom:8px">${esc(ui.msg)}</p><button class="btn btn-primary btn-lg" data-act="play-map" data-k="play-map" type="button">Play map ${m.cur + 1}</button></div></div></div>`;
}
function reason(m, g) {
  const win = g.us > g.them, by = ['attack', 'defense'].map(side => ({ side, plan: m.plans[side], f: chance(m.t, m.o, { map: g.map, side, plan: m.plans[side] }) })), f = by[0].f, good = by.find(x => x.f.plan > 0), bad = by.find(x => x.f.plan < 0);
  if (win) return good ? `Your ${PLANS[good.plan].as} countered them on ${good.side}.` : f.map > 4 ? `${g.map} suited your five.` : f.gap > 3 ? 'Your five were stronger on paper, and it showed.' : g.lead > 0 ? 'You built a lead before halftime and carried the momentum.' : `A close one that ${star('clutch')} helped you hold.`;
  return bad ? `They countered your ${PLANS[bad.plan].as} on ${bad.side}. Try ${PLANS[counterTo(m.o.plans[flipSide(bad.side)])].as} next time.` : f.map < -4 ? (g.by === 'you' ? `You picked ${g.map}, but it suited them better.` : `${g.map} suited them. Ban it next time.`) : f.gap < -3 ? `They were rated ${Math.round(-f.gap)} points higher, chemistry included.` : g.lead < 0 ? 'They led at halftime and carried the momentum.' : 'The odds were close, and they won the key rounds.';
}
function round() {
  const m = match, g = m.maps[m.cur], r = playRound(m), n = g.us + g.them, P = PLANS[m.plans[r.side]];
  m.streak = r.won ? Math.max(1, m.streak + 1) : Math.min(-1, m.streak - 1);
  if (r.clutch) feed(clutchLine(m, r.clutch, r.won));
  else if (n === 1) feed(r.won ? `${star('entry')} opens the pistol round for you.` : 'They take the pistol round.');
  else if (m.streak === 4) feed(r.f.plan > 0 ? `Four in a row. They have no answer to your ${P.as}.` : `Four in a row, led by ${star('firepower')}.`);
  else if (m.streak === -4) feed(r.f.plan < 0 ? `They win four straight. They know how to beat ${P.as}.` : r.f.gap < -3 ? 'They win four straight. They’re the stronger team on paper.' : 'They win four straight and find their rhythm.');
  else if (n === 24 && !r.over) feed('Twelve each. Overtime: sides swap every round, and the first team two ahead wins.');
  if (r.half) { m.state = 'half'; feed(`Halftime. ${g.us === g.them ? 'All square.' : `You’re ${g.us > g.them ? 'ahead' : 'behind'}.`}${g.lead ? ` ${g.lead > 0 ? 'You carry' : 'They carry'} the momentum.` : ''}`); }
  if (r.done) end(); else if (r.over) { m.cur++; m.state = 'plans'; ui.msg = ''; say(`${g.us > g.them ? 'You win' : 'You lose'} ${g.map}, ${g.us} to ${g.them}.`); }
}
function end() { const m = match; m.why = reason(m, m.maps[m.cur]); m.done = finishMatch(S, m); m.state = 'done'; save(); clearTimeout(timer); say(`${m.us > m.them ? 'Win' : 'Loss'}, ${m.us} to ${m.them}. ${m.why}`); }
// After a step that needs you, move to the top and read out the new heading.
function settle() { save(); draw(); scrollTo({ top: 0 }); $('turn')?.focus({ preventScroll: true }); showSide(); }
const showSide = () => document.querySelector('.side-pick')?.scrollIntoView({ block: 'nearest' });
// Their veto moves and the rounds play on a timer, only while you are on this screen.
function tick() {
  clearTimeout(timer); const m = match; if (!m || view !== 'match') return;
  if (m.state === 'veto' && turn(m)?.who === 'them') timer = setTimeout(() => {
    const t = turn(m); theirMove(m); const g = m.maps.find(x => x.map === t.map), did = m.veto.filter(v => v.act !== 'left').pop();
    say(t.act === 'side' ? `They choose ${flipSide(g.side)} on ${t.map}, so you start on ${g.side}.` : `They ${t.act} ${did.map}.`); save(); draw(); showSide(); tick();
  }, calm.matches ? 60 : 900);
  if (m.state !== 'live' || waiting(m) && m.now.shown >= m.now.kills.length) return;
  const now = m.now, fast = S.fast, left = now && now.kills.length - now.shown, final = now?.clutch && now.shown >= 9 - now.clutch.against;
  const pause = !now ? 0 : now.ended ? now.clutch ? 2800 : fast ? 220 : 750 : final ? 850 : fast ? 80 : 320;
  if (!now || !now.ended) timer = setTimeout(() => {
    if (!now) { beginRound(m); save(); patchLive(); }
    else if (left) { now.shown++; if (waiting(m) && left === 1) { save(); draw(); say(`${byId[m.five[now.clutch.hero]].name} is alone against ${now.clutch.against}. ${tellLine(now.clutch)}`); $('clutch-title').focus({ preventScroll: true }); $('clutch').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); } else patchLive(); }
    else { now.ended = true; patchLive(); if (now.clutch) { say(clutchLine(m, now.clutch, now.won)); const c = document.querySelector('#clutch .card'); if (now.won && c) EFFECTS.burst(c, c.dataset.rarity); } }
    tick();
  }, pause);
  else timer = setTimeout(() => { const cur = m.cur; EFFECTS.stop(); round(); save(); if (m.cur !== cur || m.state === 'done') settle(); else draw(); if (m.state === 'half') { say('Halftime. Check your plan for the second half.'); document.querySelector('.half h2')?.focus({ preventScroll: true }); } tick(); }, pause);
}
// Only the moving parts are redrawn between kills, so buttons stay put while you press them.
function patchLive() {
  const t = document.createElement('template'); t.innerHTML = liveView();
  for (const id of ['live-score', 'live-round', 'live-dots']) { const a = $(id), b = t.content.getElementById(id); if (a && b) a.replaceWith(b); }
}
const tellLine = c => `They’re ${TELLS[c.tell].now}.`;
function clutchLine(m, c, won) {
  const name = byId[m.five[c.hero]].name, call = CALLS[c.call], right = call.beats === c.tell, was = TELLS[c.tell].was, vs = `1v${c.against}`;
  if (c.auto) return `${name} ${won ? 'wins' : 'loses'} a ${vs}.`;
  return won ? right ? `${name} wins the ${vs}. Right call: they ${was}.` : `${name} wins the ${vs} anyway, even though they ${was}.`
    : right ? `${name} loses the ${vs}. It was the right call, but the fight went their way.` : `${name} loses the ${vs}. They ${was}, so “${Object.values(CALLS).find(x => x.beats === c.tell).name.toLowerCase()}” was the answer.`;
}
const ENDS = { wiped: w => w ? 'They’re all down' : 'Your five are down', spike: () => 'The spike explodes', defused: () => 'The spike is defused', time: () => 'Time runs out' };
const roleIcon = r => `<i class="role-icon" style="--art:url(${SCOUT_ART[r].mark})"></i>`;
const AIM = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/></svg>';
// The round being played: who is still alive, and each kill, yours on the left and theirs on the right.
function roundView(m) {
  const now = m.now, seen = now ? now.kills.slice(0, now.shown) : [], down = us => new Set(seen.filter(k => k.us !== us).map(k => k.on)), mine = down(true), theirs = down(false), had = (us, i) => (m.tally?.[us ? 'us' : 'them'][i].k || 0) + seen.filter(k => k.us === us && k.by === i).length;
  const c = now?.clutch, stand = c && now.shown >= 9 - c.against, who = (us, i) => us ? `<b>${esc(byId[m.five[i]].name)}</b>` : `<span class="foe">${roleIcon(ROLES[i])}${cap1(ROLES[i])}</span>`;
  const row = (us, i) => `<li${(us ? mine : theirs).has(i) ? ' class="down"' : ''}>${who(us, i)}<span class="mono">${had(us, i)}</span></li>`;
  const line = (k, i) => `<li class="${k.us ? 'ours' : 'theirs'}${i === seen.length - 1 && !now.ended ? ' new' : ''}">${who(k.us, k.by)}${AIM}${who(!k.us, k.on)}${k.n > 2 ? `<em>${k.n === 5 ? 'Ace' : `${k.n} kills`}</em>` : i === 0 ? '<em>First kill</em>' : k.trade ? '<em>Trade</em>' : ''}</li>`;
  const end = now?.ended ? `<li class="end"><span class="${now.won ? 'win' : 'loss'}">${now.won ? 'Win' : 'Loss'}</span> ${ENDS[now.end](now.won)}</li>` : '', feedList = (list, label) => `<ol class="kills" aria-label="${label}">${end}${list.map(line).reverse().join('')}</ol>`;
  if (stand) {
    const hero = byId[m.five[c.hero]], extra = 9 - c.against;
    return `<section id="live-round"><div id="clutch" class="clutch"${now.ended ? ' data-over' : ''}>${card(hero.id, '', 'div')}<div><p class="mono muted">Round ${roundNo(m)}, on ${now.side}</p><h2 class="moment-64" id="clutch-title" tabindex="-1"><span class="sr">Clutch: ${esc(hero.name)}, </span>1 v ${c.against}</h2>
      ${c.call ? `<p><b>${CALLS[c.call].name}</b></p><p class="muted">${now.ended ? esc(clutchLine(m, c, now.won)) : 'Here it goes.'}</p>`
      : `<p>${esc(hero.name)} is your last player alive. <b>${tellLine(c)}</b></p>`}</div>
      ${c.call ? `<ol class="kills" aria-label="Kills in this clutch">${end}${now.kills.slice(extra, now.shown).map((k, i) => line(k, i + extra)).reverse().join('')}</ol>` : `<div class="calls" role="group" aria-label="Make the call">${Object.entries(CALLS).map(([k, x]) => `<button class="choice" data-act="call" data-id="${k}" data-k="call-${k}" type="button"><b>${x.name}</b><span class="muted">${x.note}</span><span class="state">${cap1(x.stat)} ${hero.attributes[x.stat]}</span></button>`).join('')}</div>`}</div></section>`;
  }
  return `<section id="live-round"><div class="lineups"><ul aria-label="Your five">${ROLES.map((_, i) => row(true, i)).join('')}</ul><p class="mono" aria-label="${5 - mine.size} of yours against ${5 - theirs.size} of theirs alive"><b>${5 - mine.size}</b> v <b>${5 - theirs.size}</b></p><ul aria-label="Their five, by role">${ROLES.map((_, i) => row(false, i)).join('')}</ul></div>${feedList(seen, 'Kills this round')}</section>`;
}
const roundNo = m => { const g = m.maps[m.cur]; return g.us + g.them + 1; };
function liveView() {
  const m = match, g = m.maps[m.cur], half = m.state === 'half', now = half ? null : m.now, side = now ? now.side : sideNow(g), log = now?.ended ? [...g.log, [now.won, side]] : g.log, us = log.filter(([w]) => w).length, groups = [log.slice(0, 12), log.slice(12, 24), log.slice(24)];
  return `<div class="live${half ? '' : ' playing'}">${seriesHead(m)}<div class="on-map">${art(g.map)}<div id="live-score"><p class="mono">Map ${m.cur + 1}, ${g.map}</p><h1 class="score-n"><span class="sr">Score on ${g.map}: </span>${us} : ${log.length - us}</h1><p class="mono">${half ? 'Halftime' : `Round ${roundNo(m)}, on ${side}, ${PLANS[m.plans[side]].as}`}</p></div></div>
    ${half ? '' : `${roundView(m)}<div class="controls"><div class="seg" role="group" aria-label="Speed">${[['', 'Normal'], ['1', 'Fast']].map(([v, l]) => `<button class="btn" data-act="speed" data-id="${v}" data-k="speed-${v}" aria-pressed="${!!S.fast === !!v}" type="button">${l}</button>`).join('')}</div><button class="btn btn-ghost" data-act="skip-match" data-k="skip-match" type="button">${g.log.length < 12 ? 'Skip to halftime' : 'Skip to map end'}</button></div>`}
    <div id="live-dots"><div class="halves" role="img" aria-label="Rounds so far: ${log.map(([w]) => w ? 'won' : 'lost').join(', ') || 'none'}">${groups.map((r, i) => i && !r.length && (i === 2 || log.length < 12) ? '' : `<p><span class="mono muted">${i === 2 ? 'Overtime' : cap1(i ? flipSide(g.side) : g.side)}</span><span class="rounds">${r.map(([w]) => `<i class="${w ? 'w' : ''}"></i>`).join('')}</span></p>`).join('')}</div></div><p class="mono muted" style="margin-top:8px">Filled dots are rounds you won.${half ? '' : ' If you skip, your players make their own calls in a clutch.'}</p>
    ${half ? `<section class="half"><h2 class="title" tabindex="-1">${g.lead > 0 ? 'You have the momentum' : g.lead < 0 ? 'They have the momentum' : g.us === g.them ? 'All square' : 'Still close'}</h2><p class="muted">${g.lead ? `A lead of ${Math.abs(g.us - g.them)} makes the second half easier for ${g.lead > 0 ? 'you' : 'them'}. ` : ''}You move to ${side}.</p>${spy()}${planPicker(side)}<button class="btn btn-primary btn-lg" style="margin-top:16px" data-act="second" data-k="second" type="button">Play second half</button></section>` : ''}
    <ol class="feed" id="live-log">${m.feed.map(([a, b]) => `<li><time>${a}</time><p>${esc(b)}</p></li>`).join('')}</ol></div>`;
}
function resultView() {
  const m = match, d = m.done, e = d.end, line = d.line, most = Math.max(...d.kills);
  return `<div class="live" style="max-width:860px"><div class="score"><h2 class="section">${mark(S.org)}${esc(orgOf(S.org).name)}</h2><p class="score-n">${m.us} : ${m.them}</p><h2 class="section">${mark(m.o.tag)}${esc(m.o.name)}</h2></div>
    <div style="text-align:center;margin:20px 0 32px"><h1 tabindex="-1" id="turn"><span class="${d.win ? 'win' : 'loss'}">${d.win ? 'Win' : 'Loss'}</span></h1><p style="margin-top:4px">${esc(m.why)}</p><p class="muted">You earn ${d.coins} coins${d.report ? ' and a scouting report' : ''}.</p></div>${strip(m)}
    ${e ? `<section class="panel event-end" style="margin:24px 0">${EMBLEMS.star(e.event) || EMBLEMS.icon(e.event)}<div><h2 class="title">${ord(e.place)} at ${esc(e.event)}</h2><p class="muted">${e.bonus ? `You earn ${e.bonus} more coins. ` : ''}${e.missed ? `You needed the top 4 for ${e.missed}, so you play ${e.next} instead.` : e.next ? `Next up: ${e.next}.` : 'That was the last event of the season.'}${e.next ? ' A new event brings a free scouting report.' : ''}${lastChance(S) && !S.over ? ` It’s your last chance to sign ${esc(byId[S.short.id].name)}.` : ''}</p></div></section>` : ''}
    <div class="result" style="margin-top:32px"><div><h2 class="section" style="margin-bottom:12px">Match MVP</h2>${card(d.mvp, 'detail')}</div><div><h2 class="section">Kills and deaths</h2><ol class="list" style="margin-top:12px">${d.five.map((id, i) => [byId[id], line[i]]).sort((a, b) => b[1].k - a[1].k).map(([c, p]) => `<li><span style="flex:0 0 96px">${esc(c.name)}${p.c ? `<span class="mono muted" style="display:block;line-height:16px">${p.c} ${p.c === 1 ? 'clutch' : 'clutches'}</span>` : ''}</span><span class="bar" style="flex:1;align-self:center"><i style="width:${p.k / most * 100}%"></i></span><span class="mono" style="line-height:20px;width:64px;text-align:right">${p.k} / ${p.d}</span></li>`).join('')}</ol>
    <div class="row" style="margin-top:24px">${S.over ? '<button class="btn btn-primary btn-lg" data-act="leave" data-to="recap" type="button">See your season</button>' : S.reports ? `<button class="btn btn-primary btn-lg" data-act="leave" data-to="scouting" type="button">Scout players</button><button class="btn btn-lg" data-act="leave" data-to="home" type="button">Next day</button>` : '<button class="btn btn-primary btn-lg" data-act="leave" data-to="home" type="button">Next day</button><button class="btn btn-lg" data-act="leave" data-to="squad" type="button">Edit squad</button>'}</div></div></div></div>`;
}

// --- Recap image ---
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
function recapLines() {
  const top = Object.entries(S.mvps).sort((a, b) => b[1] - a[1])[0], { best, gone } = transferStory(S), both = top && best?.id === top[0], nm = id => byId[id].name;
  return [top && `${both ? 'MVP and best signing' : 'Season MVP'}: ${nm(top[0])}, best on the server ${times(top[1])}`, best && !both && `Best signing: ${nm(best.id)}, ${num(best.coins)} coins, MVP ${times(best.times)}`, gone && `Got away: ${nm(gone.id)}, ${gone.sold ? `sold in ${gone.event}` : 'shortlisted but never signed'}`].filter(Boolean);
}
function paint(cv) {
  const x = cv.getContext('2d'), css = getComputedStyle(document.documentElement), C = n => css.getPropertyValue('--' + n).trim(), F = 84, W = 1080;
  const T = (s, px, py, font, fill = C('ink'), al = 'left', ls = '0px') => { x.font = font; x.fillStyle = fill; x.textAlign = al; x.letterSpacing = ls; x.fillText(s, px, py); };
  const mono = z => `400 ${z}px "Geist Mono", monospace`, wins = S.results.filter(r => r.us > r.them).length;
  x.fillStyle = C('page'); x.fillRect(0, 0, W, 1920);
  T(orgOf(S.org).name, F, 108, '600 44px Geist, sans-serif', C('ink'), 'left', '-1px');
  T(`Season ${S.season}, ${wins} wins and ${S.results.length - wins} losses`, F, 162, mono(32), C('ink-muted'));
  if (crest.tag === S.org) x.drawImage(crest.img, W - F - 144, 44, 144, 144);
  x.font = '400 112px Newsreader, Georgia, serif'; x.letterSpacing = '-2px';
  const words = headline(S).split(' '), lines = ['']; for (const w of words) { const t = (lines[lines.length - 1] + ' ' + w).trim(); x.measureText(t).width > W - 2 * F ? lines.push(w) : lines[lines.length - 1] = t; }
  lines.forEach((l, i) => T(l, F, (lines.length > 3 ? 290 : 310) + i * 118, '400 112px Newsreader, Georgia, serif', C('ink'), 'left', '-2px'));
  const top = 700, step = (W - 2 * F - 130) / 5, X = i => F + 65 + i * step, Y = p => top + ((p.event.includes('up') ? 8 : 0) + p.place - 1) * (p.event.includes('up') ? 16 : 32);
  x.strokeStyle = C('ink-muted'); x.lineWidth = 4; x.beginPath(); S.places.forEach((p, i) => i ? x.lineTo(X(i), Y(p)) : x.moveTo(X(i), Y(p))); x.stroke();
  EVENTS.forEach((e, i) => { const p = S.places[i]; if (p) { x.fillStyle = C('ink'); x.beginPath(); x.arc(X(i), Y(p), p.place === 1 ? 20 : 11, 0, 7); x.fill(); } const name = p?.event || e.name, logo = marks[name]; x.save(); x.translate(X(i) - 36, 974); if (logo) { x.globalAlpha = p ? 1 : .35; x.drawImage(logo, 0, 0, 72, 72); } else { x.scale(.6, .6); if (EMBLEMS.isStage(name)) { x.globalAlpha = p ? 1 : .35; x.fillStyle = C('stage'); } else x.fillStyle = p?.place === 1 ? C('ink') : C(p ? 'ink-muted' : 'surface-active'); x.fill(new Path2D(EMBLEMS.mark(name)), 'evenodd'); } x.restore(); T(p ? ord(p.place) : '–', X(i), 1090, mono(34), p?.place === 1 ? C('ink') : C('ink-muted'), 'center'); T(p?.event || e.name, X(i), 1132, mono(24), C('ink-muted'), 'center'); });
  const five = squadCards(S.final || S.squad);
  five.forEach((c, k) => {
    const w = (W - 2 * F) / 5, mid = F + w * (k + .5), pic = faces[c.photo], tier = C(c.rarity), n = TIERS.indexOf(c.rarity);
    if (pic) { const h = 270, iw = h * pic.width / pic.height; x.drawImage(pic, mid - iw / 2, 1450 - h, iw, h); }
    else ATTRS.forEach((a, g) => { for (let r = 0; r < 10; r++) { x.fillStyle = r < level(c.attributes[a]) ? tier : C('surface-active'); x.beginPath(); x.arc(mid + (g - 2) * 24, 1430 - r * 22, 7, 0, 7); x.fill(); } });
    let z = 38; do x.font = `600 ${z}px Geist, sans-serif`; while (x.measureText(c.name).width > w - 14 && --z > 20);
    T(c.name, mid, 1512, x.font, C('ink'), 'center', '-.5px');
    T(`${c.tag} ${c.year}`, mid, 1554, mono(24), C('ink-muted'), 'center');
    T(String(c.overall), mid, 1618, mono(44), C('ink'), 'center');
    for (let q = 0; q < 4; q++) { x.beginPath(); x.arc(mid - 33 + q * 22, 1650, 6.5, 0, 7); x.fillStyle = x.strokeStyle = tier; x.lineWidth = 2.5; q <= n ? x.fill() : x.stroke(); }
  });
  x.fillStyle = C('line-control'); x.fillRect(F, 1449, W - 2 * F, 2);
  recapLines().forEach((l, i) => { let z = 29; do x.font = mono(z); while (x.measureText(l).width > W - 2 * F && --z > 18); T(l, F, 1732 + i * 44, x.font, C(i ? 'ink-muted' : 'ink')); });
  T('Valorant card game', F, 1876, '600 32px Geist, sans-serif', C('ink-muted'), 'left', '-.6px');
}
// The org's halftone logo, kept for the recap image.
const crest = {};
async function loadCrest() { const tag = S.org, img = new Image(); img.src = orgOf(tag).dots; await img.decode(); Object.assign(crest, { tag, img }); }
// The official event stars, by event name.
const marks = {};
const loadMarks = () => Promise.all(EVENTS.map(async e => { const l = EMBLEMS.logo(e.name); if (!l || marks[e.name]) return; const img = new Image(); img.src = l.mark; await img.decode(); marks[e.name] = img; }));
// Black-and-white copies of the five's photos, kept for the recap image.
const faces = {};
async function loadFace(file) {
  if (!file || faces[file]) return;
  const i = new Image(); i.src = file; await i.decode();
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = i.naturalWidth; c.height = i.naturalHeight;
  g.drawImage(i, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(i, 0, 0); faces[file] = c;
}
async function drawRecap() { const cv = $('recap'); if (!cv) return; paint(cv); try { await Promise.all([loadCrest(), loadMarks(), ...squadCards(S.final || S.squad).map(c => loadFace(c.photo).catch(() => {})), ...['400 40px Newsreader', '500 40px Geist', '600 40px Geist', '400 40px "Geist Mono"'].map(f => document.fonts.load(f))]); if (cv.isConnected) paint(cv); } catch {} }

// --- Card detail ---
let from = null;
function detail(id) {
  const c = byId[id], own = S.owned.includes(id), at = ROLES.find(r => S.squad[r] === id), slot = c.role;
  if (!sheet.open) from = document.activeElement;
  const offered = !test && S.report?.kind === 'report' && S.report.i >= S.report.ids.length && S.report.ids.includes(id);
  const sale = S.over ? '' : canSell(S, id) ? `<button class="btn" data-act="sell" data-id="${id}" type="button">Sell for ${num(worth(id))}</button>` : '', keep = S.over || sale ? '' : `<p class="muted" style="margin-top:12px">You can’t sell ${esc(c.name)} right now, because the rest couldn’t fill five roles under the cap.</p>`;
  sheet.innerHTML = `<div class="grab" aria-hidden="true"></div><div class="between" style="margin-bottom:16px"><h2 class="title" id="sheet-title">${esc(c.name)}</h2><button class="btn" data-act="close" type="button">Close</button></div><div class="detail" data-rarity="${c.rarity}">${card(id)}<div><p>${esc(c.team)}, ${esc(c.event)}</p><p class="muted">${c.placement ? `Finished ${ord(c.placement)}. ` : ''}Played mostly ${c.agents.map(a => a === 'kayo' ? 'KAY/O' : cap1(a)).join(', ')}.</p>
    <div style="margin:16px 0">${ATTRS.map(a => `<div class="attr"><span>${cap1(a)}</span><span class="bar"><i style="width:${c.attributes[a]}%"></i></span><span class="mono">${c.attributes[a]}</span></div>`).join('')}</div>
    ${own ? S.over ? `<p class="muted">${at ? `Finished the season in your five as ${at}.` : 'Finished the season on your bench.'}</p>` : `<p class="muted">${at ? `In your five as ${at}.` : 'On your bench.'}</p><div class="row" style="margin-top:12px">${at ? `<button class="btn" data-act="drop" data-id="${at}" type="button">Move to bench</button>` : `<button class="btn btn-primary" data-act="add" data-id="${id}" type="button">Play as ${slot}</button>`}${sale}</div>${keep}`
      : offered ? offer(id, 'btn btn-primary', true) : S.short?.id === id && !S.over ? `<p class="muted">On your shortlist.</p>${offer(id, 'btn btn-primary')}` : `<p class="muted">Signing fee: ${coins(fee(id))}. Look for them in scouting reports.</p>`}</div></div>`;
  if (!sheet.open) sheet.showModal();
}

// Offered when a signing needs coins or a spot that one sale would free up.
function makeRoom(id) {
  const c = byId[id], used = Object.values(S.squad), short = S.coins < fee(id), outs = makesRoom(S, id).sort((a, b) => used.includes(a) - used.includes(b) || worth(a) - worth(b));
  if (!sheet.open) from = document.activeElement;
  sheet.innerHTML = `<div class="grab" aria-hidden="true"></div><div class="between" style="margin-bottom:8px"><h2 class="title" id="sheet-title">Sell someone to sign ${esc(c.name)}</h2><button class="btn" data-act="close" type="button">Cancel</button></div><p class="muted">${esc(c.name)} costs ${coins(fee(id))}. You have ${coins(S.coins)}${S.owned.length >= ROSTER ? ' and no free spot' : ''}. Selling any of these players is enough${short ? '' : ' to make room'}.</p>
    <ul class="list room" style="margin-top:16px">${outs.map(o => { const p = byId[o]; return `<li data-rarity="${p.rarity}"><span><b>${esc(p.name)}</b> <span class="mono">${p.overall}</span><span class="mono muted">${cap1(p.role)}${used.includes(o) ? ', in your five' : ''}. Leaves ${coins(S.coins + worth(o) - fee(id))}</span></span>${rarity(p.rarity)}<button class="btn" data-act="sell-sign" data-id="${id}" data-out="${o}" aria-label="Sell ${esc(p.name)} for ${coins(worth(o))} and sign ${esc(c.name)}" type="button">Sell for ${num(worth(o))}</button></li>`; }).join('')}</ul>`;
  if (!sheet.open) sheet.showModal();
}
// Selling a legendary asks first. joining is who the sale makes room for, if anyone.
let onYes = null, asked = 0;
function sure(id, yes, joining) {
  const c = byId[id], at = ROLES.find(r => S.squad[r] === id), deal = joining ? `Sell for ${num(worth(id))} and sign` : `Sell for ${num(worth(id))}`;
  if (c.rarity !== 'legendary') return yes();
  onYes = yes; asked = Date.now();
  ask.innerHTML = `<h2 class="section" id="ask-title">Sell ${esc(c.name)}?</h2><div data-rarity="${c.rarity}" style="margin-top:8px">${rarity(c.rarity)}</div><p class="muted" id="ask-text">You get ${coins(worth(id))}, half their signing fee${joining ? `, and sign ${esc(byId[joining].name)} for ${coins(fee(joining))}` : ''}. ${at ? `They play ${at} in your five. ` : ''}To get them back, you’d have to find them in a report and pay ${coins(fee(id))}.</p><div class="ask-row"><button class="btn" data-act="ask-no" type="button" autofocus>Keep ${esc(c.name)}</button><button class="btn btn-primary" data-act="ask-ok" type="button">${deal}</button></div>`;
  ask.showModal();
}
function signed(id, out) {
  const c = byId[id], at = ROLES.find(r => S.squad[r] === id);
  ui.slot = null; ui.msg = ''; ui.bad = !!problem(); toast(`${c.name} signs for ${coins(fee(id))}`, `${out ? `${byId[out].name} is sold. ` : ''}${at ? `They join your five as ${at}.` : 'They’re on your bench.'}`);
  save(); if (sheet.open) { from = null; sheet.close(); } go('squad'); app.focus({ preventScroll: true });
}

// The focus menu. The button keeps keyboard focus, and the arrow keys move a highlight through the options.
function focusList(open, move = 0) {
  const b = $('focus'), list = $('focus-list'); if (!b) return;
  const all = [...list.querySelectorAll('[role=option]')];
  if (open && list.hidden) {
    const r = b.getBoundingClientRect(), nav = $('nav').getBoundingClientRect(), end = nav.top > innerHeight / 2 ? nav.top : innerHeight, under = end - r.bottom - 12, over = r.top - document.querySelector('.top').offsetHeight - 12, up = under < 260 && over > under;
    list.hidden = false; list.dataset.up = up; list.style.maxHeight = `${Math.max(180, Math.min(420, up ? over : under))}px`;
    light(all.find(o => o.getAttribute('aria-selected') === 'true'));
  } else if (!open) { list.hidden = true; b.removeAttribute('aria-activedescendant'); }
  b.setAttribute('aria-expanded', open);
  if (open && move) light(all[Math.max(0, Math.min(all.length - 1, all.findIndex(o => 'on' in o.dataset) + move))]);
  function light(o) { all.forEach(x => delete x.dataset.on); o.dataset.on = ''; b.setAttribute('aria-activedescendant', o.id); const t = o.offsetTop; if (t < list.scrollTop + 8) list.scrollTop = t - 32; else if (t + o.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = t + o.offsetHeight - list.clientHeight + 8; }
}
document.addEventListener('keydown', e => {
  if (e.target.id !== 'focus' || e.ctrlKey || e.metaKey || e.altKey) return;
  const open = !$('focus-list').hidden, step = { ArrowDown: 1, ArrowUp: -1, Home: -99, End: 99 }[e.key], on = () => $('focus-list').querySelector('[data-on]');
  if (step) focusList(true, open ? step : 0);
  else if (open && (e.key === 'Enter' || e.key === ' ')) ACTS['focus-pick'](on());
  else if (open && e.key === 'Escape') focusList(false);
  else if (open && e.key === 'Tab') return focusList(false);
  else if (/^[a-z]$/i.test(e.key)) {   // jump to the next option starting with that letter
    focusList(true); const all = [...$('focus-list').querySelectorAll('[role=option]')], at = all.indexOf(on()), hit = [...all.slice(at + 1), ...all.slice(0, at + 1)].find(o => o.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));
    if (hit) focusList(true, all.indexOf(hit) - at);
  } else return;
  e.preventDefault();
});
document.addEventListener('pointerdown', e => { if ($('focus-list')?.hidden === false && !e.target.closest('.select')) focusList(false); });
document.addEventListener('pointermove', e => { const o = e.pointerType === 'mouse' && e.target.closest?.('#focus-list [role=option]'); if (o && !('on' in o.dataset)) { document.querySelectorAll('#focus-list [data-on]').forEach(x => delete x.dataset.on); o.dataset.on = ''; $('focus').setAttribute('aria-activedescendant', o.id); } });

// --- Actions ---
function put(id, slot) {
  const c = byId[id], old = S.squad[slot], twin = ROLES.find(r => r !== slot && S.squad[r] && byId[S.squad[r]].pid === c.pid);
  if (twin) delete S.squad[twin];
  S.squad[slot] = id; const t = totals(S.squad), over = t.salary - CAP;
  ui.bad = over > 0; ui.msg = ''; toast(`${c.name} ${old ? `replaces ${byId[old].name}` : `joins as ${slot}`}`, twin ? `The other ${c.name} card moves to the bench.` : '');
  ui.slot = null; save(); if (ui.bad) say(problem());
}
const ACTS = {
  'org-region'(b) { ui.org = ORGS.find(o => o.region === b.dataset.id).tag; draw(); },
  'org-look'(b) { ui.org = b.dataset.id; draw(); if (innerWidth <= 860) document.querySelector('.org-card').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest' }); },
  'org-join'(b) { const tag = b.dataset.id; if (S.demo) S = midSeason(tag); else if (!joinOrg(S, tag)) return; ui.org = null; save(); say(`You represent ${orgOf(tag).name}.`); go('home'); app.focus({ preventScroll: true }); },
  'open-starter'() { if (!S.report) openStarter(S); reveal(); },
  'focus-open'(b) { focusList(b.getAttribute('aria-expanded') !== 'true'); },
  'focus-pick'(b) { ui.focus = b.dataset.id; focusList(false); $('focus').focus({ preventScroll: true }); draw(); },
  scout() { if (scout(S, ui.focus)) { ui.focus = ''; reveal(); } },
  tear(b) {
    if (b.dataset.torn) return; const o = report(); b.dataset.torn = '';
    setTimeout(() => { o.torn = true; if (!b.isConnected || report() !== o) return; save(); draw(); $('flip')?.focus({ preventScroll: true }); }, calm.matches ? 0 : 480);
  },
  flip(b) {
    const o = report(), n = o.ids.length;
    if (b.dataset.open === 'true') { EFFECTS.stop(); o.i++; save(); draw(); if (o.i < n) $('flip').focus({ preventScroll: true }); else { app.focus({ preventScroll: true }); scrollTo({ top: 0 }); } return; }
    turnCard(b);
  },
  'reveal-all'() { clearTimeout(building); EFFECTS.stop(); const o = report(); o.i = o.ids.length; save(); draw(); app.focus({ preventScroll: true }); },
  sign(b) { const id = b.dataset.id; if (canSign(S, id)) { sign(S, id); signed(id); } else makeRoom(id); },
  'sell-sign'(b) { const { id, out } = b.dataset; sure(out, () => { if (sign(S, id, out)) signed(id, out); }, id); },
  'ask-no'() { ask.close(); },
  'ask-ok'() { if (Date.now() - asked < 350) return; ask.close(); onYes(); },
  shortlist(b) { const id = b.dataset.id; shortlist(S, id); ui.msg = ''; save(); toast(`${byId[id].name} is on your shortlist`, until()); if (sheet.open) { from = null; sheet.close(); } go('scouting', true); app.focus({ preventScroll: true }); },
  pass() { S.report = null; ui.msg = ''; save(); go('scouting'); app.focus({ preventScroll: true }); },
  sell(b) { const id = b.dataset.id; sure(id, () => { if (!sell(S, id)) return; ui.slot = null; ui.msg = ''; ui.bad = !!problem(); toast(`${byId[id].name} is sold`, `You get ${coins(worth(id))}.`); save(); from = null; sheet.close(); go('squad'); app.focus({ preventScroll: true }); }); },
  'end-test'() { go('designs'); },
  'auto-start'() { S.squad = Object.fromEntries(S.report.ids.map(id => [byId[id].role, id])); S.report = null; ui.bad = !!problem(); ui.msg = ''; if (!problem()) toast('Your first five is ready'); save(); go(problem() ? 'squad' : 'home'); },
  slot(b) { ui.slot = ui.slot === b.dataset.slot ? null : b.dataset.slot; ui.msg = ''; ui.bad = false; draw(); if (ui.slot) $('bench').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); },
  place(b) { const s = ui.slot; put(b.dataset.id, s); draw(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); document.querySelector(`[data-k="slot-${s}"]`)?.focus({ preventScroll: true }); },
  auto() { const b = bestFive(S.owned); ui.slot = null; ui.bad = !b; if (b) { S.squad = b; ui.msg = ''; toast('This is your strongest five under the cap'); save(); } else { ui.msg = 'Meet your first five before you pick a squad.'; say(ui.msg); } draw(); },
  sample(b) { sample = b.dataset.id; draw(); },
  design(b) { design = b.dataset.id; try { localStorage.setItem(LOOK, design); } catch {} say(`Cards now use ${DESIGNS[design].name}.`); draw(); },
  'test-report'() { const copy = { ...JSON.parse(JSON.stringify(S)), report: null, over: false, reports: 1 }; scout(copy); test = { ...copy.report, kind: 'test' }; reveal(); },
  detail(b) { detail(b.dataset.id); },
  close() { sheet.close(); },
  add(b) { const c = byId[b.dataset.id]; put(c.id, c.role); sheet.close(); go('squad'); },
  drop(b) { const c = byId[S.squad[b.dataset.id]]; delete S.squad[b.dataset.id]; ui.msg = ''; toast(`${c.name} moves to the bench`); ui.bad = false; save(); sheet.close(); go('squad'); },
  mine() { ui.mine = !ui.mine; draw(); },
  'start-veto'() { const p = problem(); if (p) { ui.msg = p; say(p); return draw(); } match = Object.assign(startSeries(S), { feed: [], streak: 0 }); ui.map = null; ui.msg = ''; settle(); tick(); },
  map(b) { ui.map = b.dataset.id; ui.msg = ''; draw(); },
  'veto-ok'() { const t = turn(match); if (!ui.map || !vetoMap(match, ui.map)) { ui.msg = `Choose a map to ${t.act} first.`; say(ui.msg); return draw(); } ui.map = null; ui.msg = ''; settle(); tick(); },
  side(b) { chooseSide(match, b.dataset.id); settle(); tick(); },
  'to-plans'() { match.state = 'plans'; ui.msg = ''; settle(); },
  plan(b) { match.plans[b.dataset.side] = b.dataset.id; ui.msg = ''; save(); draw(); },
  tip() { if (!match || !buyTip(S, match.o.tag)) return; save(); draw(); say(likes(match.o)); $('spy-title')?.focus({ preventScroll: true }); },
  'play-map'() { const m = match, no = ['attack', 'defense'].filter(s => !m.plans[s]); if (no.length) { ui.msg = `Choose a plan for ${no.join(' and ')} first.`; say(ui.msg); return draw(); } const g = m.maps[m.cur]; Object.assign(m, { state: 'live', feed: [], streak: 0 }); feed(`${picked(g)}: ${g.map}. You start on ${g.side} with ${PLANS[m.plans[g.side]].as}.`); settle(); tick(); },
  second() { const g = match.maps[match.cur], side = sideNow(g); match.state = 'live'; feed(`You switch to ${side} with ${PLANS[match.plans[side]].as}.`); save(); draw(); tick(); },
  call(b) { if (!callClutch(match, b.dataset.id)) return; save(); draw(); $('clutch-title')?.focus({ preventScroll: true }); tick(); },
  speed(b) { S.fast = !!b.dataset.id; save(); draw(); tick(); },
  'skip-match'() { clearTimeout(timer); EFFECTS.stop(); const cur = match.cur; while (match.state === 'live') round(); if (match.state === 'half') { save(); draw(); document.querySelector('.half h2').focus({ preventScroll: true }); } else settle(); tick(); },
  leave(b) { match = null; go(b.dataset.to); },
  async image() {
    const m = $('msg'), blob = await new Promise(r => $('recap').toBlob(r, 'image/png')); m.textContent = 'Saving…';
    try { await saver.save({ filename: `season-${S.season}-recap.png`, data: blob }); m.textContent = 'Image saved.'; } catch { m.textContent = 'The image wasn’t saved. You can try again.'; }
  },
  'next-season'() { S.trophies.unshift({ season: S.season, line: headline(S), org: S.org }); newSeason(S, S.season + 1); reset(); go('home'); },
  'new-player'() { S = newSeason({ trophies: [], org: null }, 1); reset(); go('org'); },
  reset() { S = demo(); reset(); go('org'); },
  skip() { if (!S.org) { toast('Choose your org before you skip ahead'); return go('org'); } if (S.over) return go('recap'); if (S.starter) { toast('Meet your first five before you skip ahead'); return go('home'); } S.report = null; S.squad = bestFive(S.owned) || S.squad; reset(); while (!S.over) { autoScout(S); autoMatch(S); } save(); go('recap'); },
};
function reset() { clearTimeout(timer); test = match = null; Object.assign(ui, { slot: null, msg: '', bad: false, q: '', role: 'all', focus: '', mine: false, org: null, map: null }); save(); }

// Tints for the halftone cards: each filter turns white dots into one rarity color.
{
  const css = getComputedStyle(document.documentElement);
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${TIERS.map(t => { const h = css.getPropertyValue('--' + t).trim(), [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return `<filter id="tint-${t}" color-interpolation-filters="sRGB"><feColorMatrix values="${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0"/></filter>`; }).join('')}</svg>`);
}

// --- Shell ---
const ICONS = { home: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', squad: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8', scouting: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3', players: 'M4 7h11v14H4zM9 7V3h11v14h-5', season: 'M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v1a4 4 0 0 0 3.5 4M17 6h3v1a4 4 0 0 1-3.5 4' };
const NAV = { org: '', designs: '', home: 'home', match: 'home', squad: 'squad', scouting: 'scouting', players: 'players', season: 'season', recap: 'season' };
function draw() {
  const k = document.activeElement?.dataset?.k, strip = document.querySelector('.strip')?.scrollLeft || 0;
  app.innerHTML = SCREENS[view](); app.dataset.view = view;
  document.body.dataset.org = S.org || ''; $('crest').innerHTML = S.org ? `<img class="mark" src="${orgOf(S.org).mark}" alt="${esc(orgOf(S.org).name)}">` : ''; $('coins').textContent = num(S.coins); const n = S.over ? 0 : S.reports + S.starter + (S.report ? 1 : 0);
  $('nav').innerHTML = Object.keys(ICONS).map(v => `<a href="#${v}"${NAV[view] === v ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[v]}"/></svg>${cap1(v)}${v === 'scouting' && n ? `<b aria-label="${n} ready">${n}</b>` : ''}</a>`).join('');
  if (strip && document.querySelector('.strip')) document.querySelector('.strip').scrollLeft = strip;
  if (k) document.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
  if (view === 'recap') drawRecap();
}
function go(v, keep) {
  if (!SCREENS[v]) v = 'home';
  if (!S.org && v !== 'designs' && !test) v = 'org';
  if (v === 'org' && S.org && S.results.length) v = 'home';   // too late to switch this season
  if (v !== view && !keep) { ui.slot = null; if (v !== 'squad' && !(v === 'scouting' && view === 'scouting')) ui.msg = ''; }
  if (match?.state === 'done' && v !== 'match') match = null;
  if (v !== 'scouting') test = null;
  if (v !== 'match') EFFECTS.stop();
  view = v; if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
  draw(); scrollTo({ top: 0 }); if (v === 'match') tick();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-act],[data-go]'); if (!b) return; if (b.dataset.go) return go(b.dataset.go); ACTS[b.dataset.act]?.(b); });
// After a reveal, stats wait until the pointer has left the card once.
document.addEventListener('pointerout', e => { const f = e.target.closest?.('.flip'); if (f && !f.contains(e.relatedTarget)) delete f.dataset.quiet; });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { ui.q = t.value; const p = t.selectionStart; draw(); const q = $('q'); q.focus({ preventScroll: true }); q.setSelectionRange(p, p); } });
document.addEventListener('change', e => { const { id, value } = e.target; if (id in ui && id !== 'q') { ui[id] = value; draw(); $(id)?.focus({ preventScroll: true }); } });
$('nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); test = null; go(a.hash.slice(1)); app.focus({ preventScroll: true }); } });
sheet.addEventListener('click', e => { const r = sheet.getBoundingClientRect(); if (e.target === sheet && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)) sheet.close(); });
// On phones the sheet is a drawer: pull it down to close it, unless you're scrolling its content.
{
  let y = 0, t0 = 0, pull = null;
  const phone = matchMedia('(max-width: 860px)'), show = n => { sheet.style.transform = n ? `translateY(${n}px)` : ''; sheet.style.setProperty('--pull', n / sheet.offsetHeight); };
  sheet.addEventListener('touchstart', e => { pull = phone.matches && e.touches.length === 1 && sheet.scrollTop <= 0 ? 0 : null; y = e.touches[0].clientY; t0 = e.timeStamp; }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (pull === null) return; const dy = e.touches[0].clientY - y;
    if (!pull && dy < 4) { if (dy < -4) pull = null; return; }
    if (e.cancelable) e.preventDefault(); pull = Math.max(1, dy); sheet.dataset.drag = ''; show(pull);
  }, { passive: false });
  const end = e => { if (!pull) return; const go = e.type === 'touchend' && (pull > sheet.offsetHeight * .3 || pull > 40 && pull / (e.timeStamp - t0) > .5); pull = null; delete sheet.dataset.drag; sheet.offsetHeight; show(0); if (go) sheet.close(); };
  sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
}
sheet.addEventListener('close', () => { if (from?.isConnected) from.focus({ preventScroll: true }); });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== view && SCREENS[v]) go(v); });
const boot = d => { S = valid(d?.S) || load() || demo(); match = S.live?.veto && S.live.t ? S.live : null; go(location.hash.slice(1) || 'home'); };
// Saving files only works inside Claude; the button appears once it is ready.
window.claude?.use?.('downloads').then(d => { saver = d; if (d && view === 'recap') draw(); }).catch(() => {});
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
