// Game rules. No page code here, so it can be tested on its own.
const ROLES = ['duelist', 'initiator', 'controller', 'sentinel', 'flex'];
const ATTRS = ['firepower', 'entry', 'support', 'consistency', 'clutch'];
const TIERS = ['common', 'rare', 'epic', 'legendary'];
const CAP = 300;
const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1) && n % 10] || 'th');
const pick = a => a[Math.floor(Math.random() * a.length)];
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

const EVENTS = [
  { name: 'LOCK//IN', days: 4, level: 81 },
  { name: 'Masters 1', days: 3, level: 87, cup: 'Cup 1' },
  { name: 'Stage 1', days: 6, level: 85 },
  { name: 'Masters 2', days: 3, level: 90, cup: 'Cup 2' },
  { name: 'Stage 2', days: 6, level: 88 },
  { name: 'Champions', days: 6, level: 92, cup: 'Last cup' },
];
const DAYS = 28;
const eventAt = day => { let d = day; for (let i = 0; i < EVENTS.length; i++) { if (d <= EVENTS[i].days) return { i, day: d }; d -= EVENTS[i].days; } return { i: 5, day: 6 }; };

// Three plans per side. Each one beats one plan of the other side and loses to another.
const PLANS = {
  fast: { side: 'attack', name: 'Fast hits', as: 'fast hits', uses: ['firepower', 'entry'], beats: 'early', note: 'Rush a site before it’s set up.' },
  slow: { side: 'attack', name: 'Slow default', as: 'slow defaults', uses: ['support', 'consistency'], beats: 'retake', note: 'Take space and wait for a gap.' },
  fake: { side: 'attack', name: 'Fake and rotate', as: 'fakes', uses: ['support', 'clutch'], beats: 'stack', note: 'Show one site, then hit the other.' },
  early: { side: 'defense', name: 'Fight early', as: 'early fights', uses: ['firepower', 'entry'], beats: 'slow', note: 'Push up and contest space.' },
  stack: { side: 'defense', name: 'Hold the sites', as: 'site holds', uses: ['support', 'consistency'], beats: 'fast', note: 'Dig in and wait for the rush.' },
  retake: { side: 'defense', name: 'Play for retake', as: 'retakes', uses: ['support', 'clutch'], beats: 'fake', note: 'Give up the site, then win it back.' },
};
const plansFor = side => Object.keys(PLANS).filter(k => PLANS[k].side === side);
const counterTo = plan => Object.keys(PLANS).find(k => PLANS[k].beats === plan);
const SIDES = { attack: ['firepower', 'entry', 'support'], defense: ['support', 'consistency', 'clutch'] };
const flipSide = side => side === 'attack' ? 'defense' : 'attack';
// The Champions 2026 pool. atk is the share of rounds attackers won there (vlr.gg); the two key stats per map are ours.
const MAPS = {
  Summit: { keys: ['firepower', 'entry'], atk: 52 }, Lotus: { keys: ['entry', 'support'], atk: 46 }, Ascent: { keys: ['support', 'consistency'], atk: 45 }, Sunset: { keys: ['firepower', 'consistency'], atk: 51 },
  Haven: { keys: ['support', 'clutch'], atk: 51 }, Split: { keys: ['entry', 'clutch'], atk: 61 }, Abyss: { keys: ['firepower', 'clutch'], atk: 55 },
};
const score = (attrs, keys) => Math.round(mean(keys.map(a => attrs[a] || 0)));
const mapScore = (attrs, map) => score(attrs, MAPS[map].keys), sideScore = (attrs, side) => score(attrs, SIDES[side]);
const orgOf = tag => ORGS.find(o => o.tag === tag);
const rivals = tag => ORGS.filter(o => o.region === orgOf(tag).region && o.tag !== tag);
// Form is made up fresh each season, so it says nothing about the real orgs.
const FORM = [-3, -1, 0, 1, 2, 2, 3];
const lot = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
const drawn = (list, seed) => [...list].sort((a, b) => lot(a.tag + seed) - lot(b.tag + seed));
// LOCK//IN and the stages are played inside your region. Everything else brings in teams from all four.
function field(S, i, international) {
  const seed = `${S.season}-${i}-${S.org}`, home = drawn(rivals(S.org), seed);
  if (!international) return home;
  const away = ['Americas', 'EMEA', 'Pacific', 'China'].filter(r => r !== orgOf(S.org).region).flatMap(r => drawn(ORGS.filter(o => o.region === r), seed).slice(0, 2));
  return drawn([home[0], ...away], seed);
}

function squadCards(squad) { return ROLES.map(r => byId[squad[r]]).filter(Boolean); }
const fits = (card, slot) => slot === 'flex' || card.role === slot || card.role === 'flex';
function totals(squad) {
  const cs = squadCards(squad), org = {}, reg = {};
  let chem = 0;
  cs.forEach((a, i) => cs.slice(i + 1).forEach(b => { if (a.tag === b.tag) chem += 12; else if (a.region === b.region) chem += 5; }));
  cs.forEach(c => { org[c.tag] = (org[c.tag] || 0) + 1; reg[c.region] = (reg[c.region] || 0) + 1; });
  const why = [...Object.entries(org).filter(e => e[1] > 1).map(([t, n]) => `${n} from ${t}`), ...Object.entries(reg).filter(e => e[1] > 1).map(([t, n]) => `${n} from ${t}`)];
  return { n: cs.length, salary: cs.reduce((t, c) => t + c.salary, 0), rating: Math.round(mean(cs.map(c => c.overall))), chem: Math.min(100, chem), why,
    attrs: Object.fromEntries(ATTRS.map(a => [a, Math.round(mean(cs.map(c => c.attributes[a])))])) };
}
function bestFive(ids) {
  const own = ids.map(i => byId[i]).sort((a, b) => b.overall - a.overall);
  const per = ROLES.map(r => { const f = own.filter(c => fits(c, r)); return [...new Set([...f.slice(0, 7), ...f.slice(-3)])]; });
  const five = []; let best = null, score = -1;
  const go = (k, salary, points) => {
    if (k === 5) { if (points > score) { score = points; best = Object.fromEntries(ROLES.map((r, i) => [r, five[i].id])); } return; }
    for (const c of per[k]) {
      if (salary + c.salary > CAP) continue;
      let p = points + c.overall / 5, twice = false;
      for (const x of five) { if (x.pid === c.pid) twice = true; else if (x.tag === c.tag) p += 1; else if (x.region === c.region) p += 5 / 12; }
      if (twice) continue;
      five.push(c); go(k + 1, salary + c.salary, p); five.pop();
    }
  };
  go(0, 0, 0);
  return best;
}

// --- Scouting and transfers ---
// A report shows five players you don't have. You sign one, shortlist one or pass.
const REGIONS = ['Americas', 'EMEA', 'Pacific', 'China'];
const ODDS = { common: 60, rare: 27, epic: 10, legendary: 3 };
const FEE = { common: 100, rare: 250, epic: 600, legendary: 1500 };
const PITY = 10, FOCUS_FEE = 100, ROSTER = 10;
const fee = id => FEE[byId[id].rarity], worth = id => fee(id) / 2;
function rollTier(min = 0) {
  let r = Math.random() * TIERS.slice(min).reduce((t, k) => t + ODDS[k], 0);
  for (const k of TIERS.slice(min)) if ((r -= ODDS[k]) < 0) return k;
  return TIERS[min];
}
function drawer(pool) {
  const got = [];
  const draw = (tier, ok = () => true) => {
    const from = k => pool.filter(c => (!k || c.rarity === k) && !got.some(g => g.pid === c.pid) && ok(c));
    for (let t = TIERS.indexOf(tier); t >= 0; t--) if (from(TIERS[t]).length) return got.push(pick(from(TIERS[t])));
    if (from().length) got.push(pick(from()));
  };
  return { got, draw };
}
// Cards come out in any order, so a great one can be first.
const shuffled = got => { const ids = got.map(c => c.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids; };
// The free five at the start of a season: one per role, at least one epic.
function openStarter(S) {
  const { got, draw } = drawer(CARDS), star = pick(ROLES);
  ROLES.forEach(r => draw(r === star ? 'epic' : Math.random() < .5 ? 'rare' : 'common', c => c.role === r));
  S.starter = 0; S.owned = shuffled(got); S.report = { kind: 'starter', ids: [...S.owned], i: 0 };
}
// focus is empty, a role or a region. Aiming a report costs coins.
function scout(S, focus = '') {
  const cost = focus ? FOCUS_FEE : 0;
  if (S.over || S.report || S.reports < 1 || S.coins < cost) return false;
  const { got, draw } = drawer(CARDS.filter(c => !S.owned.includes(c.id) && c.id !== S.short?.id && (!focus || c.role === focus || c.region === focus)));
  for (let i = 0; i < 4; i++) draw(rollTier());
  draw(S.pity + 1 >= PITY ? 'legendary' : rollTier(1));
  S.reports--; S.coins -= cost; S.pity = got.some(c => c.rarity === 'legendary') ? 0 : S.pity + 1;
  S.report = { kind: 'report', focus, ids: shuffled(got), i: 0 };
  return true;
}
const log = (S, way, id, coins) => S.moves.push({ way, id, coins, event: S.event.name });
// You can always sell, unless the rest couldn't fill five roles under the cap. That way nobody gets stuck.
const canSell = (S, id, joining) => !S.over && !!bestFive([...S.owned.filter(i => i !== id), ...(joining ? [joining] : [])]);
function sell(S, id, joining) {
  if (!S.owned.includes(id) || !canSell(S, id, joining)) return false;
  S.owned = S.owned.filter(i => i !== id); S.coins += worth(id); log(S, 'out', id, worth(id));
  for (const r of ROLES) if (S.squad[r] === id) delete S.squad[r];
  return true;
}
const canSign = (S, id) => !S.over && !S.owned.includes(id) && S.coins >= fee(id) && S.owned.length < ROSTER;
// Players whose sale alone would make this signing possible.
const makesRoom = (S, id) => S.over ? [] : S.owned.filter(o => S.coins + worth(o) >= fee(id) && canSell(S, o, id));
function sign(S, id, out) {
  if (out ? !makesRoom(S, id).includes(out) : !canSign(S, id)) return false;
  if (out) sell(S, out, id);
  S.coins -= fee(id); S.owned.push(id); log(S, 'in', id, fee(id));
  if (S.short?.id === id) S.short = null; else S.report = null;
  const c = byId[id], open = [c.role, 'flex', ...(c.role === 'flex' ? ROLES : [])].find(r => !S.squad[r]);
  if (open && !squadCards(S.squad).some(x => x.pid === c.pid)) S.squad[open] = id;
  return true;
}
// A shortlisted player waits until you play your first match of the next event.
function shortlist(S, id) { if (S.short) S.lost.push({ id: S.short.id, event: S.event.name }); S.short = { id, i: S.event.i }; S.report = null; }
const lastChance = S => !!S.short && S.short.i !== S.event.i;
function transferStory(S) {
  const mv = id => S.mvps[id] || 0, best = S.moves.filter(m => m.way === 'in' && mv(m.id)).sort((a, b) => mv(b.id) - mv(a.id))[0];
  const gone = [...S.moves.filter(m => m.way === 'out').map(m => ({ ...m, sold: true })), ...S.lost].filter(m => byId[m.id].overall >= 84 && !S.owned.includes(m.id)).sort((a, b) => byId[b.id].overall - byId[a.id].overall)[0];
  return { best: best && { ...best, times: mv(best.id) }, gone, signed: S.moves.filter(m => m.way === 'in').length, sold: S.moves.filter(m => m.way === 'out').length };
}
// Plays the transfer market sensibly. Used by "Skip to season end" and to test the balance.
const strength = five => { const t = totals(five); return mean(squadCards(five).map(c => c.overall)) + t.chem / 12; };
function autoScout(S) {
  const now = () => strength(bestFive(S.owned)), trial = id => { const five = bestFive([...S.owned, id]), used = Object.values(five); return { id, gain: strength(five) - now(), spare: S.owned.filter(o => !used.includes(o)).sort((a, b) => worth(a) - worth(b)) }; };
  const buy = t => {
    const outs = []; let coins = S.coins, size = S.owned.length;
    for (const o of t.spare) { if (coins >= fee(t.id) && size < ROSTER) break; outs.push(o); coins += worth(o); size--; }
    if (coins < fee(t.id) || size >= ROSTER) return false;
    outs.forEach(o => sell(S, o, t.id)); return sign(S, t.id);
  };
  const waiting = () => { if (S.short) { const t = trial(S.short.id); if (t.gain > .3) buy(t); } };
  waiting();
  while (S.reports > 0) {
    scout(S); const all = S.report.ids.map(trial).sort((a, b) => b.gain - a.gain);
    if (!all.some(t => t.gain > .3 && (!S.short || t.gain > 1) && buy(t)) && all[0].gain > 1.5 && (!S.short || trial(S.short.id).gain < all[0].gain)) shortlist(S, all[0].id);
    S.report = null; waiting();
  }
  S.squad = bestFive(S.owned);
}

// --- Season ---
function startEvent(S) {
  const { i } = eventAt(S.day), ev = EVENTS[i], inCup = ev.cup && !S.qualified, teams = field(S, i, !!ev.cup), form = drawn(teams, `form${S.season}-${i}`);
  const level = ev.level - (inCup ? 5 : 0);
  S.event = { i, name: inCup ? ev.cup : ev.name, level, table: [{ tag: S.org, name: orgOf(S.org).name, you: true, w: 0, l: 0, d: 0 }, ...teams.map(t => ({ tag: t.tag, name: t.name, power: level + FORM[form.indexOf(t)], w: 0, l: 0, d: 0 }))] };
}
const ranked = ev => [...ev.table].sort((a, b) => b.w - a.w || b.d - a.d);
const place = ev => ranked(ev).findIndex(t => t.you) + 1;
// How far each stat usually sits below a real five's rating, so opponents are on the same scale as you.
const USUAL = { firepower: -2, entry: -6, support: -11, consistency: -1, clutch: -10 };
function opponent(S) {
  const e = S.event, d = eventAt(S.day).day, t = e.table[1 + (d - 1) % 7], attrs = {}, [attack, defense] = ['attack', 'defense'].map(s => plansFor(s)[lot(s + S.season + t.tag) % 3]);
  ATTRS.forEach((a, k) => { attrs[a] = Math.max(35, Math.min(98, t.power + USUAL[a] + [attack, defense].reduce((n, p) => n + (PLANS[p].uses.includes(a) ? 5 : 0), -4) + lot(a + S.season + t.tag) % 7 - 3)); });
  return { tag: t.tag, name: t.name, plans: { attack, defense }, power: t.power, attrs };
}
// The spy sells how a team plays. Teams keep their style all season, so one tip lasts until the next season.
const TIP_FEE = 50;
const knows = (S, tag) => !!S.tips?.includes(tag);
function buyTip(S, tag) { if (knows(S, tag) || S.coins < TIP_FEE) return false; S.coins -= TIP_FEE; (S.tips ||= []).push(tag); return true; }
const EDGE = .05;   // a small push for the player, tuned with simulated seasons
// Your chance to win one round, and each reason behind it. lead is 1 if you carried momentum out of the first half, -1 if they did.
function chance(tot, opp, { map, side, plan, lead = 0 }) {
  const theirs = flipSide(side), reply = opp.plans[theirs], f = {
    gap: tot.rating + tot.chem / 12 - opp.power, map: mapScore(tot.attrs, map) - mapScore(opp.attrs, map), side: sideScore(tot.attrs, side) - sideScore(opp.attrs, theirs),
    lean: (MAPS[map].atk - 50) * (side === 'attack' ? 1 : -1), plan: PLANS[plan].beats === reply ? 1 : PLANS[reply].beats === plan ? -1 : 0, use: score(tot.attrs, PLANS[plan].uses) - sideScore(tot.attrs, side), lead };
  f.p = Math.max(.2, Math.min(.8, .5 + EDGE + f.gap * .011 + f.map * .007 + f.side * .004 + f.lean * .01 + f.plan * .032 + f.use * .002 + f.lead * .09));
  return f;
}

// --- Series: best of three, with the VCT veto ---
// First team bans, second bans, first picks, second picks, first bans, second bans, and the last map decides.
// Whoever didn't pick a map chooses their side on it. On the last map the first team chooses, since the second had the last ban.
const VETO = ['ban', 'ban', 'pick', 'pick', 'ban', 'ban'];
const rival = who => who === 'you' ? 'them' : 'you';
function startSeries(S) {
  const o = opponent(S), rows = ranked(S.event), first = rows.findIndex(t => t.you) < rows.findIndex(t => t.tag === o.tag) ? 'you' : 'them';
  return { o, t: totals(S.squad), opp: o.name, five: squadCards(S.squad).map(c => c.id), first, veto: [], maps: [], cur: 0, plans: { attack: null, defense: null }, us: 0, them: 0, state: 'veto' };
}
const mapsLeft = m => Object.keys(MAPS).filter(x => !m.veto.some(v => v.map === x));
// Whose move it is, or null when the veto is over.
function turn(m) {
  const open = m.maps.find(x => !x.side);
  if (open) return { act: 'side', who: open.by ? rival(open.by) : m.first, map: open.map };
  const n = m.veto.length; return n < 6 ? { act: VETO[n], who: n % 2 ? rival(m.first) : m.first } : null;
}
const addMap = (m, map, by) => m.maps.push({ map, by, side: null, us: 0, them: 0, log: [], lead: 0 });
function vetoMap(m, map) {
  const t = turn(m); if (!t || t.act === 'side' || !mapsLeft(m).includes(map)) return false;
  m.veto.push({ ...t, map }); if (t.act === 'pick') addMap(m, map, t.who);
  if (m.veto.length === 6) { const last = mapsLeft(m)[0]; m.veto.push({ act: 'left', map: last }); addMap(m, last, null); }
  return true;
}
// side is where you start, whoever chose it.
function chooseSide(m, side) { const t = turn(m); if (t?.act !== 'side') return false; Object.assign(m.maps.find(x => !x.side), { side, chose: t.who }); return true; }
const starts = (m, map, side) => sideScore(m.t.attrs, side) - sideScore(m.o.attrs, flipSide(side)) + (MAPS[map].atk - 50) * (side === 'attack' ? 1 : -1) * 3;
function theirMove(m) {
  const t = turn(m); if (t?.who !== 'them') return false;
  if (t.act === 'side') return chooseSide(m, starts(m, t.map, 'attack') < starts(m, t.map, 'defense') ? 'attack' : 'defense');   // they start where you are weaker
  const edge = Object.fromEntries(mapsLeft(m).map(x => [x, mapScore(m.o.attrs, x) - mapScore(m.t.attrs, x) + Math.random() * 4])), order = Object.keys(edge).sort((a, b) => edge[a] - edge[b]);
  return vetoMap(m, t.act === 'ban' ? order[0] : order[order.length - 1]);
}
// Twelve rounds on each side. In overtime the sides swap every round.
const sideNow = g => { const n = g.us + g.them; return (n < 24 ? n < 12 : n % 2 === 0) ? g.side : flipSide(g.side); };
const MOMENTUM = 3;
// --- Rounds, kill by kill ---
// Your players are listed by their place in the five. Theirs appear only by role, so nothing here is about a real team's players.
const weighed = (list, w) => { let r = Math.random() * list.reduce((n, x) => n + w(x), 0); for (const x of list) if ((r -= w(x)) < 0) return x; return list[list.length - 1]; };
const mixed = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
const SITES = { Haven: ['A', 'B', 'C'], Lotus: ['A', 'B', 'C'] };   // the rest have two
const GUN = [1.35, 1, .85, .95, 1.05];
const aim = (m, us, i, attr) => us ? (byId[m.five[i]].attributes[attr] / 70) ** 1.8 : GUN[i];
// One kill. keep is a player who survives for now.
function kill(m, us, keep) {
  const now = m.now, from = us ? now.us : now.them, to = us ? now.them : now.us, last = now.kills[now.kills.length - 1];
  const by = weighed(from, i => aim(m, us, i, last ? 'firepower' : 'entry')), trade = last && last.us !== us ? last.by : -1, on = weighed(to.filter(i => us || i !== keep), i => i === trade ? 4 : 1);
  to.splice(to.indexOf(on), 1); now.kills.push({ us, by, on, trade: on === trade, n: now.kills.filter(k => k.us === us && k.by === by).length + 1 });
}
// Finish the round so that the kills match the result. Most rounds end with one side wiped out, the rest on the spike or the clock.
function playOut(m, won) {
  const now = m.now, win = won ? now.us : now.them, lose = won ? now.them : now.us, hero = !!now.clutch, left = Math.random() < .72 ? 0 : Math.min(lose.length, Math.random() < .7 ? 1 : 2);
  const stay = Math.max(1, hero ? win.length : weighed([1, 2, 3, 4, 5], n => [0, 20, 30, 28, 15, 7][n]));
  let seq = [...Array(lose.length - left).fill(won), ...Array(Math.max(0, win.length - stay)).fill(!won)];
  if (hero && !won) seq = [...Array(Math.floor(Math.random() * now.them.length)).fill(true), false];   // the last player falls, perhaps after taking someone with them
  else { mixed(seq); if (!left) { seq.splice(seq.indexOf(won), 1); seq.push(won); } }
  seq.forEach(us => kill(m, us)); now.won = won;
  now.end = !lose.length ? 'wiped' : won === (now.side === 'attack') ? 'spike' : Math.random() < .6 ? 'defused' : 'time';
  now.story = tellRound(m);
}
// --- Headlines: one line for each round, about what decided it ---
// {A} is the site that was hit and {B} another one.
const LINES = {
  fast: [['Clean hit on {A}', 'Straight through {A}', '{A} falls in seconds'], ['Stopped cold on {A}', 'The rush on {A} goes nowhere', '{A} was ready for you']],
  slow: [['Patience opens up {A}', 'They crack, and {A} is yours', 'A slow push takes {A}'], ['No way into {A}', 'Too slow into {A}', 'The gap on {A} never comes']],
  fake: [['Fake {B}, take {A}', 'They rotate, and {A} is open', 'Nobody home on {A}'], ['They don’t buy the fake', 'Caught on the way to {A}', 'The fake on {B} fools nobody']],
  early: [['You win the early fights', 'They never reach {A}', 'Stopped before they get to {A}'], ['The early fights go their way', 'Caught pushing out from {A}', 'You push up, and they take {A}']],
  stack: [['{A} holds', 'Nothing gets through on {A}', 'The hit on {A} breaks'], ['{A} breaks', 'They find the gap on {A}', 'You can’t hold {A}']],
  retake: [['The retake on {A} works', 'You give up {A} and win it back', '{A} is yours again'], ['The retake on {A} fails', 'Too late to save {A}', 'No way back onto {A}']],
};
const CLOSE = { spike: [['The spike goes off on {A}', 'You hold {A} until it blows'], ['The spike goes off on {A}', 'They hold {A} until it blows']], defused: [['Spike defused on {A}'], ['Planted on {A}, then defused']], time: [['They run out of time'], ['You run out of time']] };
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];
function clutchNote(m, won) {
  const c = m.now.clutch, right = CALLS[c.call].beats === c.tell, was = tellOf(c).was;
  return c.auto ? '' : won ? right ? `They ${was}, so it was the right call.` : `They ${was}, and it worked anyway.` : right ? `They ${was}. Right call, but the fight went their way.` : `They ${was}, so “${Object.values(CALLS).find(x => x.beats === c.tell).name.toLowerCase()}” was the answer.`;
}
// big headlines stay on screen longer. weight ranks your best moments after the map.
function tellRound(m) {
  const now = m.now, g = m.maps[m.cur], { won, side, kills, site, other } = now, n = g.us + g.them, half = Math.floor(n / 12), plan = m.plans[side], name = i => byId[m.five[i]].name, done = g.story ||= [];
  const fill = t => t.replace('{A}', site).replace('{B}', other), fresh = list => { const all = list.map(fill), left = all.filter(t => !done.slice(-8).some(x => x.title === t)); return pick(left.length ? left : all); };
  const each = [0, 1, 2, 3, 4].map(i => kills.filter(k => k.us && k.by === i).length), most = Math.max(...each), star = each.indexOf(most), lost = kills.filter(k => !k.us).length;
  let a = 5, b = 5, low = null; for (const k of kills) { k.us ? b-- : a--; if (b - a >= 2 && (!low || b - a > low[1] - low[0])) low = [a, b]; }
  const run = done.slice(-3).length === 3 && done.slice(-3).every(x => x.won === won) && done[done.length - 4]?.won !== won, reads = g.reads ||= [], read = !reads.includes(half) && n % 12 >= 5 && now.f.plan === (won ? 1 : -1);
  const big = (title, note, weight, hero = null) => ({ title, note, weight, hero, big: true }), hold = side === 'attack' ? `Takes ${site}` : `Holds ${site}`;
  let t;
  if (now.clutch) { const c = now.clutch; t = big(`${name(c.hero)} ${won ? 'wins' : 'falls in'} a 1v${c.against}`, clutchNote(m, won), won ? [0, 50, 80, 90][c.against] : 0, c.hero); }
  else if (won && most === 5) t = big(`${name(star)} gets the ace`, `${hold} against all five.`, 100, star);
  else if (won && most === 4) t = big(`${name(star)} 4K`, `${hold} almost alone.`, 70, star);
  else if (won && low) t = big(`Won from ${low[0]} v ${low[1]}`, most > 1 ? `${name(star)} turns it around with ${COUNT[most]} kills.` : 'Everyone chips in.', 60, most > 1 ? star : null);
  else if (won && !lost) t = big(`Flawless on ${site}`, 'You don’t lose a single player.', 40);
  else if (read && Math.random() < .5) { reads.push(half); t = won ? big(`No answer to your ${PLANS[plan].as}`, 'Your plan is beating theirs.', 10) : big(`They read your ${PLANS[plan].as}`, `Their ${PLANS[counterTo(plan)].as} are the counter.`, 0); }
  else {
    const w = won ? 0 : 1, recent = done.slice(-6).map(x => x.title), close = CLOSE[now.end]?.[w].filter(x => !recent.includes(fill(x))) || [], first = kills[0];
    t = { title: fresh(close.length && (now.end === 'time' || Math.random() < .5) ? close : LINES[plan][w]), big: false, hero: null, weight: won && most === 3 ? 20 : 0,
      note: most === 3 ? `${name(star)} gets three${won ? '' : ', but it’s not enough'}.` : first.us === won && Math.random() < .5 ? `${won ? name(first.by) : `Their ${ROLES[first.by]}`} gets the first kill.` : '' };
  }
  if (run && !t.big) t.note = `${won ? 'You win' : 'They win'} four in a row.`;
  const us = g.us + won, them = g.them + !won; if (us === 12 && them === 12) t.note = 'Overtime next: the first team two ahead wins.';
  return { ...t, won, us, them, map: g.map };
}
// The best of what your side did, in the order it happened.
const highlights = (stories, n = 3) => stories.map((s, i) => [s, i]).filter(([s]) => s.weight).sort((a, b) => b[0].weight - a[0].weight).slice(0, n).sort((a, b) => a[1] - b[1]).map(([s]) => s);
// Clutch: your last player against one, two or three. You get an uncertain read on what they're doing and make the call.
// Each call uses one of the player's stats and answers one of the things they can do.
const CALLS = {
  duel: { name: 'Take the duel', stat: 'firepower', beats: 'split' },
  clock: { name: 'Wait them out', stat: 'clutch', beats: 'rush' },
  fake: { name: 'Fake and move', stat: 'support', beats: 'hold' },
};
// What they are doing. One opponent can't split up, so a 1v1 has its own moment to take the duel.
const TELLS = { split: { now: 'splitting up', was: 'split up', when: 'split up' }, rush: { now: 'rushing in', was: 'rushed in', when: 'rush' }, hold: { now: 'sitting and waiting', was: 'sat and waited', when: 'sit and wait' } };
const SOLO = { ...TELLS, split: { now: 'reloading', was: 'were reloading', when: 'reload' } };
const tellOf = (c, tell = c.tell) => (c.against === 1 ? SOLO : TELLS)[tell];
const LAST = [0, .52, .38, .22];   // the starting odds against one, two and three
// Half of the reads lean one way, and are right 7 times in 10. The rest are a coin flip between two things.
function read() { const [a, b] = mixed(Object.keys(TELLS)), leans = Math.random() < .5; return { reads: [a, b], leans, tell: Math.random() < (leans ? .7 : .5) ? a : b }; }
function clutchChance(m, call) {
  const { hero, tell } = m.now.clutch, c = CALLS[call];
  return Math.max(.05, Math.min(.9, LAST[m.now.them.length] + (m.now.f.p - .5) * .6 + (byId[m.five[hero]].attributes[c.stat] - 75) * .006 + (c.beats === tell ? .18 : -.05)));
}
// At most one a half, in close games, and always on a tight match point.
function clutchTime(g) {
  const n = g.us + g.them, half = Math.min(2, Math.floor(n / 12)), d = Math.abs(g.us - g.them), done = g.clutches ||= [];
  if (done.includes(half) || !(half === 2 || Math.max(g.us, g.them) >= 12 && d <= 2 || n % 12 >= 3 && d <= 5 && Math.random() < .16)) return false;
  done.push(half); return true;
}
function beginRound(m) {
  const g = m.maps[m.cur], side = sideNow(g), f = chance(m.t, m.o, { map: g.map, side, plan: m.plans[side], lead: g.lead });
  m.now = { side, f, us: [0, 1, 2, 3, 4], them: [0, 1, 2, 3, 4], kills: [] }; const [site, other] = mixed(SITES[g.map] ? [...SITES[g.map]] : ['A', 'B']); Object.assign(m.now, { site, other });
  if (!clutchTime(g)) return playOut(m, Math.random() < f.p);
  const hero = weighed([0, 1, 2, 3, 4], i => aim(m, true, i, 'clutch')), against = weighed([1, 2, 3], n => [0, 45, 42, 13][n]);
  mixed([...Array(4).fill(false), ...Array(5 - against).fill(true)]).forEach(us => kill(m, us, hero));
  m.now.clutch = { hero, against, ...read() };
}
const waiting = m => !!m.now?.clutch && !m.now.clutch.call;
function callClutch(m, call, auto) { if (!waiting(m) || !CALLS[call]) return false; const p = clutchChance(m, call); Object.assign(m.now.clutch, { call, auto }); playOut(m, Math.random() < p); return true; }
// Finishes the round being played, or plays a whole one. call answers a clutch; without it the call is random.
function playRound(m, call = () => pick(Object.keys(CALLS))) {
  if (!m.now) beginRound(m); if (waiting(m)) callClutch(m, call(m), true);
  const g = m.maps[m.cur], { side, f, won, kills, clutch } = m.now, tally = m.tally ||= { us: m.five.map(() => ({ k: 0, d: 0, c: 0 })), them: m.five.map(() => ({ k: 0, d: 0 })) };
  kills.forEach(k => { tally[k.us ? 'us' : 'them'][k.by].k++; tally[k.us ? 'them' : 'us'][k.on].d++; }); if (clutch && won) tally.us[clutch.hero].c++;
  won ? g.us++ : g.them++; g.log.push([won, side]); (g.story ||= []).push(m.now.story); m.now = null;
  if (g.us + g.them === 12) g.lead = Math.abs(g.us - g.them) >= MOMENTUM ? Math.sign(g.us - g.them) : 0;
  const over = wonAt(g.us, g.them); if (over) g.us > g.them ? m.us++ : m.them++;
  return { won, side, f, over, clutch, half: !over && g.us + g.them === 12, done: over && Math.max(m.us, m.them) === 2 };
}
// Plays a whole series at once. brain makes your choices; without one they are random.
const RANDOM = { map: m => pick(mapsLeft(m)), side: () => pick(['attack', 'defense']), plan: (m, side) => pick(plansFor(side)) };
function autoMatch(S, brain = RANDOM) {
  const m = startSeries(S); let t;
  while (t = turn(m)) t.who === 'them' ? theirMove(m) : t.act === 'side' ? chooseSide(m, brain.side(m, t.map)) : vetoMap(m, brain.map(m, t.act));
  for (;; m.cur++) { m.plans = { attack: brain.plan(m, 'attack'), defense: brain.plan(m, 'defense') }; let r; do r = playRound(m, brain.call); while (!r.over); if (r.done) break; }
  return finishMatch(S, m);
}
const wonAt = (a, b) => Math.max(a, b) >= 13 && Math.abs(a - b) >= 2;
function finishMatch(S, m) {
  if (lastChance(S)) { S.lost.push({ id: S.short.id, event: S.event.name }); S.short = null; }
  const me = S.event.table[0], win = m.us > m.them, opp = S.event.table.find(t => t.name === m.opp);
  const add = (t, w, d) => { t[w ? 'w' : 'l']++; t.d += d; };
  const played = m.maps.slice(0, m.cur + 1).map(({ map, us, them }) => ({ map, us, them })), sum = k => played.reduce((n, g) => n + g[k], 0), us = sum('us'), them = sum('them');
  add(me, win, us - them); add(opp, !win, them - us);
  const rest = S.event.table.filter(t => t !== me && t !== opp).sort(() => Math.random() - .5);
  for (let k = 0; k < rest.length; k += 2) { const [a, b] = [rest[k], rest[k + 1]], aw = Math.random() < .5 + (a.power - b.power) * .05, d = 2 + Math.floor(Math.random() * 10); add(a, aw, aw ? d : -d); add(b, !aw, aw ? -d : d); }
  const coins = win ? 100 : 50, five = m.five.map(id => byId[id]);   // the five that started, even if you change your squad mid-series
  const line = m.tally.us, kills = line.map(p => p.k), worth = line.map(p => p.k + p.c * 3);
  const mvp = five[worth.indexOf(Math.max(...worth))];
  const report = win && S.day < DAYS;
  S.coins += coins; if (report) S.reports++;
  S.mvps[mvp.id] = (S.mvps[mvp.id] || 0) + 1;
  S.results.push({ day: S.day, event: S.event.name, opp: m.opp, us: m.us, them: m.them, maps: played });
  const r = { win, coins, report, kills, line, mvp: mvp.id, five: five.map(c => c.id) }, at = eventAt(S.day);
  if (at.day === EVENTS[at.i].days) {
    const p = place(S.event), bonus = S.day === DAYS ? 0 : p === 1 ? 600 : p === 2 ? 400 : p <= 4 ? 200 : 0;
    S.coins += bonus; S.places.push({ event: S.event.name, i: at.i, place: p });
    const next = EVENTS[at.i + 1]; if (next?.cup) S.qualified = p <= 4;
    r.end = { event: S.event.name, place: p, bonus, next: next ? (next.cup && !S.qualified ? next.cup : next.name) : null, missed: next?.cup && !S.qualified ? next.name : null };
  }
  if (S.day === DAYS) { S.over = true; S.final = { ...S.squad }; } else { S.day++; if (at.day === EVENTS[at.i].days) { startEvent(S); S.reports++; } }   // one free report per event, so a losing run never leaves you without options
  return r;
}
function newSeason(S, n) { Object.assign(S, { season: n, day: 1, over: false, qualified: true, squad: {}, owned: [], coins: 300, reports: 1, starter: 1, report: null, short: null, moves: [], lost: [], tips: [], pity: 0, mvps: {}, results: [], places: [], final: null }); if (S.org) startEvent(S); return S; }
// You can pick or change your org until the first match of a season.
function joinOrg(S, tag) { if (S.results.length || !orgOf(tag)) return false; S.org = tag; startEvent(S); return true; }
function midSeason(org) {
  const S = newSeason({ trophies: [], org }, 1), id = (n, y) => CARDS.find(c => c.name === n && c.year === y).id;
  S.squad = { duelist: id('Jinggg', 2023), initiator: id('saadhak', 2022), controller: id('Boaster', 2023), sentinel: id('tex', 2024), flex: id('FNS', 2022) };
  S.owned = [...Object.values(S.squad), id('Less', 2023), id('Jamppi', 2022), id('peri', 2021), id('mindfreak', 2022)];
  const past = (way, c, event) => ({ way, id: c, coins: way === 'in' ? fee(c) : worth(c), event });
  S.moves = [past('in', id('Jinggg', 2023), 'LOCK//IN'), past('out', id('Life', 2024), 'LOCK//IN'), past('in', id('Jamppi', 2022), 'LOCK//IN'), past('in', id('Less', 2023), 'Masters 1')];
  Object.assign(S, { coins: 1240, starter: 0, pity: 6, day: 9, places: [{ event: 'LOCK//IN', i: 0, place: 3 }, { event: 'Masters 1', i: 1, place: 5 }], mvps: { [S.squad.duelist]: 4, [S.squad.initiator]: 2, [S.squad.sentinel]: 2 } });
  const maps = [['Lotus 13 9', 'Haven 13 7'], ['Ascent 8 13', 'Sunset 13 10', 'Split 9 13'], ['Haven 13 11', 'Summit 13 8'], ['Abyss 10 13', 'Lotus 13 6', 'Ascent 13 9'], ['Split 7 13', 'Haven 11 13'], ['Lotus 13 5', 'Sunset 13 11'], ['Summit 11 13', 'Haven 13 9', 'Abyss 12 14'], ['Haven 13 8', 'Split 9 13', 'Lotus 13 6']];
  S.results = maps.map((list, k) => {
    S.day = k + 1; if (eventAt(S.day).day === 1) startEvent(S);
    const played = list.map(x => { const [map, us, them] = x.split(' '); return { map, us: +us, them: +them }; }), won = played.filter(g => g.us > g.them).length;
    return { day: S.day, event: S.event.name, opp: opponent(S).name, us: won, them: played.length - won, maps: played };
  });
  S.day = 9; S.reports = 2; S.short = { id: id('aspas', 2025), i: S.event.i };
  const last = S.results[7].maps.reduce((n, g) => n + g.us - g.them, 0);
  [last, -last, 10, -10, 6, -6, 4, -4].forEach((d, k) => Object.assign(S.event.table[k], { d, w: +(d > 0), l: +(d < 0) }));   // after one day: you beat the first team on the list
  return S;
}
function headline(S) {
  const P = S.places, last = P[P.length - 1]; if (!last) return 'A season just getting started';
  const val = p => p.place + (p.event.includes('up') ? 8 : 0), worst = [...P].sort((a, b) => val(b) - val(a))[0], titles = P.filter(p => p.place === 1);
  if (last.event === 'Champions' && last.place === 1) return worst.place > 1 ? `From ${ord(worst.place)} at ${worst.event} to world champions` : 'Champions, and never beaten to a title';
  if (last.event !== 'Champions') return titles.length ? `Won ${titles[titles.length - 1].event}, then missed Champions` : 'So close to Champions, back next season';
  if (last.place > 4) return titles.length ? `Won ${titles[0].event}, then fell short at Champions` : last.place === 8 ? 'Reached Champions, finished last, back next season' : `Reached Champions and finished ${ord(last.place)}`;
  if (last.place === 2 && worst.place > 2) return `From ${ord(worst.place)} at ${worst.event} to the Champions final`;
  return titles.length ? `Won ${titles[0].event} and finished ${ord(last.place)} at Champions` : `Fought all the way to ${ord(last.place)} at Champions`;
}
if (typeof module !== 'undefined') module.exports = { highlights, CALLS, tellOf, clutchChance, beginRound, callClutch, waiting, buyTip, knows, TIP_FEE, newSeason, midSeason, bestFive, totals, openStarter, scout, sign, sell, canSell, canSign, makesRoom, shortlist, lastChance, autoScout, transferStory, fee, worth, FEE, ROSTER, autoMatch, opponent, chance, startSeries, turn, vetoMap, chooseSide, theirMove, playRound, mapScore, sideScore, counterTo, plansFor, mapsLeft, headline, PLANS, ORGS, joinOrg, rivals, EVENTS, TIERS, byId, ord, place, finishMatch, eventAt };
