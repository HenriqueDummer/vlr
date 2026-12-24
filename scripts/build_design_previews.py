"""Write the design system's component previews from data/cards.json, plus tokens.css for local use."""
import html, json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
P = ROOT / "design-system/project"
CARDS = {c["id"]: c for c in json.loads((ROOT / "data/cards.json").read_text())}
TIERS = ["common", "rare", "epic", "legendary"]
ATTRS = ["firepower", "entry", "support", "consistency", "clutch"]
esc = html.escape

def pips(r): return '<span class="pips" aria-hidden="true">' + "".join(f'<i class="{"on" if i <= TIERS.index(r) else ""}"></i>' for i in range(4)) + "</span>"
def rarity(r): return f'<span class="rarity" data-rarity="{r}">{pips(r)}<span class="rarity-word">{r.capitalize()}</span></span>'
def dots(c):
    """Five groups of three columns, one per attribute. 40 lights one row, 99 lights all ten."""
    out = []
    for g, a in enumerate(ATTRS):
        lit = 1 + round((c["attributes"][a] - 40) / 59 * 9)
        for col in range(3):
            for row in range(10):
                out.append(f'<circle{" class=" + chr(34) + ("dot on" if 10 - row <= lit else "dot") + chr(34)} cx="{(g * 4 + col) * 10 + 5}" cy="{row * 10 + 5}" r="3"/>')
    return '<svg viewBox="0 0 190 100" aria-hidden="true">' + "".join(out) + '</svg><span class="card-key" aria-hidden="true"><span>Fir</span><span>Ent</span><span>Sup</span><span>Con</span><span>Clu</span></span>'
def card(cid, tag="article"):
    c = CARDS[cid]
    label = f'{c["name"]}, {c["role"]}, {c["overall"]} overall, {c["rarity"]}, {c["team"]}, {c["event"]}, salary {c["salary"]}'
    attr = f'aria-label="{esc(label)}"' + (' type="button"' if tag == "button" else "")
    ev = c["event"].replace("LOCK//IN", "Lock In")
    return (f'<{tag} class="card" data-rarity="{c["rarity"]}" {attr}><span class="card-in"><span class="card-top"><span class="card-ovr">{c["overall"]}</span>'
            f'<span class="card-role">{c["role"].capitalize()}</span></span><span class="card-print">{dots(c)}</span>'
            f'<span class="card-name">{esc(c["name"])}</span><span class="card-meta">{esc(c["tag"])} {c["year"]}</span><span class="card-meta card-event">{esc(ev)}</span>'
            f'<span class="card-foot">{rarity(c["rarity"])}<span>{c["salary"]} cap</span></span></span></{tag}>')
def back():
    d = "".join(f'<circle class="{"on" if abs(x - 4) + abs(y - 4) in (4, 2) else ""}" cx="{x * 10 + 5}" cy="{y * 10 + 5}" r="3"/>' for x in range(9) for y in range(9))
    return f'<span class="back"><svg viewBox="0 0 90 90" aria-hidden="true">{d}</svg></span>'
def grid(cols, items, extra=""): return f'<div style="display:grid;grid-template-columns:{cols};gap:16px;{extra}">' + "".join(items) + "</div>"
def write(name, group, height, body, readme=None, script="", width=None, pad=24):
    d = P / "components" / name; d.mkdir(parents=True, exist_ok=True)
    w = f" width={width}" if width else ""
    g = f'group="{group}" ' if group else ""
    s = f"<script>{script}</script>" if script else "<script></script>"
    (d / "preview.html").write_text(f'<!-- @dsCard {g}height={height}{w} -->\n<div style="padding:{pad}px">{body}</div>\n{s}\n')
    if readme: (d / "README.md").write_text(readme.strip() + "\n")
FIVE = ["jinggg-1657", "saadhak-1015", "boaster-1494", "tex-2097", "fns-1015"]
def stats(sal, rat, che, over=False):
    note = f'{sal - 300} over the cap' if over else f"{300 - sal} left"
    return (f'<div class="stats{" over" if over else ""}"><div><p class="mono muted">Salary</p><p class="stat">{sal} <small>of 300</small></p><div class="meter"><div class="meter-fill" style="transform:scaleX({min(1, sal / 300):.3f})"></div></div>'
            f'<p class="mono {"loss" if over else "muted"}" style="margin-top:8px">{note}</p></div><div><p class="mono muted">Rating</p><p class="stat">{rat}</p></div><div><p class="mono muted">Chemistry</p><p class="stat">{che}</p></div></div>')
def track(now=2):
    names = [("Kickoff", "3rd"), ("Masters 1", "5th"), ("Stage 1", "Day 9"), ("Masters 2", ""), ("Stage 2", ""), ("Champions", "")]
    return '<ol class="track" aria-label="Season circuit">' + "".join(
        f'<li class="{"done" if i < now else "now" if i == now else ""}"{" aria-current=" + chr(34) + "step" + chr(34) if i == now else ""}><span>{n}</span><span>{r or "Next" if i <= now + 1 else "Later"}</span></li>' for i, (n, r) in enumerate(names)) + "</ol>"

def main():
    write("Button", "Actions", 96, '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><button class="btn btn-primary" type="button">Open pack</button><button class="btn" type="button">Edit squad</button><button class="btn btn-ghost" type="button">Skip</button><button class="btn btn-primary btn-lg" type="button">Play match</button></div>', """
Starts an action. Give each view one `btn-primary`; everything else is `btn` or `btn-ghost`.

- You provide the label: a verb first, sentence case, up to three words ("Open pack", "Play match").
- Use `btn-lg` only for the main daily action, and `btn-block` for full width on mobile.
- Never color a button by rarity or by win and loss.
- Keep buttons enabled. If an action can't run, explain why next to it when pressed.
""")
    write("Tabs", "Actions", 96, '<div class="tabs" role="tablist" aria-label="Role"><button class="tab" role="tab" aria-selected="true" type="button">All</button><button class="tab" role="tab" aria-selected="false" type="button">Duelist</button><button class="tab" role="tab" aria-selected="false" type="button">Initiator</button><button class="tab" role="tab" aria-selected="false" type="button">Controller</button></div>', """
Switches between a few views of the same content, such as roles in the collection.

- You provide two to six short labels and the selected one (`aria-selected`).
- Arrow keys move between tabs.
- On narrow screens, let the row scroll sideways instead of wrapping.
""", "const t=[...document.querySelectorAll('.tab')];const pick=b=>{t.forEach(x=>{x.setAttribute('aria-selected',x===b);x.tabIndex=x===b?0:-1});b.focus()};t.forEach((b,i)=>{b.tabIndex=i?-1:0;b.onclick=()=>pick(b);b.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d)pick(t[(i+d+t.length)%t.length])}});")
    write("PlayerCard", "Cards", 380, grid("repeat(4,minmax(0,220px))", [card(x) for x in ("aspas-2283", "saadhak-1015", "boaster-1494", "fns-1015")]), """
Shows one player at one event, and is the main object in the game.

The dot print replaces a photo. Its five groups are firepower, entry, support, consistency and clutch, left to right, so every card has a pattern drawn from real stats. From 200px wide, short labels name the groups.

- You provide overall, role, nickname, team tag, event, rarity, salary and the five attributes.
- Set `data-rarity`. It colors the dots, pips, label and border together.
- Always keep the pips: they show rarity without relying on color.
- Works from 104px to 260px wide. Under 160px it hides the event and the rarity word.
- "94 cap" is the salary: how much of the 300 cap the card uses.
- Never add player photos, team logos or agent art.
""", width=1000)
    write("Rarity", "Cards", 80, '<div style="display:flex;gap:32px;flex-wrap:wrap">' + "".join(rarity(r) for r in TIERS) + "</div>", """
Names a card's rarity with one to four filled pips, a word and a color.

- You provide one of `common`, `rare`, `epic` or `legendary`.
- Never use these four colors for anything else in the interface.
""")
    pack = ["tex-2097", "fns-1015", "boaster-1494", "less-1657", "aspas-2283"]
    flips = [f'<button class="flip" type="button" aria-label="Hidden card {i + 1}" data-name="{esc(CARDS[x]["name"])}, {CARDS[x]["rarity"]}"><span class="flip-in">{back()}<span class="flip-front">{card(x, "span")}</span></span></button>' for i, x in enumerate(pack)]
    write("PackReveal", "Cards", 380, grid("repeat(5,minmax(0,1fr))", flips) + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;min-height:40px"><p class="muted" id="m" aria-live="polite">Select a card to reveal it.</p><button class="btn" id="all" type="button">Reveal all</button></div>', """
Reveals the five cards of a pack, one press at a time, with the best card last.

- You provide five cards, sorted from lowest to highest rarity.
- Always offer "Reveal all".
- Announce each card in the live text, for example "aspas, legendary".
- With reduced motion, cards change instantly instead of turning.
""", "let n=5;const f=[...document.querySelectorAll('.flip')],m=document.getElementById('m');f[0].dataset.open='false';const open=b=>{if(b.dataset.open==='true')return;b.dataset.open='true';b.setAttribute('aria-label',b.dataset.name);n--;m.textContent=n?b.dataset.name+'. '+n+' left.':'All five cards are in your collection.'};f.forEach(b=>b.onclick=()=>open(b));document.getElementById('all').onclick=()=>f.forEach(open);open(f[0]);open(f[1]);open(f[2]);", width=1000)
    write("SquadBoard", "Match", 440, stats(196, 81, 45) + grid("repeat(5,minmax(0,1fr))", [card(x, "button") for x in FIVE[:3]] + [f'<button class="slot" type="button"><b aria-hidden="true">+</b>Sentinel</button>', card(FIVE[4], "button")], "margin-top:16px"), """
Holds the starting five and the three totals that limit them.

- You provide five role slots, each with a card or empty, plus salary, rating and chemistry.
- The totals stay visible while the player swaps cards.
- Over the cap, add `over` to the totals and say by how much. Let the player keep editing, but not play.
- Below 640px, show the five in a sideways scrolling row with cards 128px wide.
""", width=1000)
    write("SquadTotals", "Match", 210, '<div style="display:grid;gap:16px">' + stats(220, 80, 50) + stats(328, 85, 65, True) + "</div>", """
Shows salary against the cap, team rating and chemistry.

- You provide the three numbers. The cap is 300 in this first version.
- Over the cap, the text states the amount in words as well as turning `loss`.
""")
    write("CircuitTrack", "Match", 96, track(), """
Shows where the player is in the 28-day season.

- You provide the six stages, the current one and past placements.
- Below 640px, show only the previous, current and next stage.
""")
    feed = [("3 : 5", "They rush A early and take the lead."), ("7 : 5", "Boaster's smokes steady the half."), ("10 : 8", "Your retakes shut down their A hits."), ("13 : 10", '<span class="win">Win.</span> Jinggg closes it out. You earn 300 coins and a pack.')]
    match = ('<section class="panel"><div class="score"><h3 class="section">Your team</h3><p class="score-n">13 : 10</p><h3 class="section">Haven Hounds</h3></div><ol class="feed">'
             + "".join(f"<li><time>{a}</time><p>{b}</p></li>" for a, b in feed) + "</ol></section>")
    write("MatchFeed", "Match", 340, match, """
Tells the story of a match in four to eight key moments.

- You provide both team names, the score and the moments.
- Every line explains a cause ("Your retakes shut down their A hits"), so a loss teaches something.
- The last line starts with "Win." or "Loss." and names the reward.
- Add lines one at a time during a match, and offer a way to skip to the result.
""")
    pts, xs = [3, 5, 2, 4, 1, 2], [16, 72, 127, 183, 238, 294]
    ys = [14 + (p - 1) * 18 for p in pts]
    line = " ".join(f"{x},{y}" for x, y in zip(xs, ys))
    path = (f'<svg class="recap-path" viewBox="0 0 310 122" role="img" aria-label="Placements: 3rd, 5th, 2nd, 4th, 1st, 2nd"><polyline points="{line}" fill="none" style="stroke:var(--ink-muted)" stroke-width="1.5"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="{4 if p > 1 else 7}" style="fill:var(--ink)"/><text x="{x}" y="116" text-anchor="middle" style="font:400 12px var(--font-mono);fill:var(--{"ink" if p == 1 else "ink-muted"})">{["3rd", "5th", "2nd", "4th", "1st", "2nd"][i]}</text>' for i, (x, y, p) in enumerate(zip(xs, ys, pts))) + "</svg>")
    five = ["aspas-2283", "saadhak-1015", "boaster-1494", "tex-2097", "fns-1015"]
    rec = ('<article class="recap"><p class="mono muted">Season 1, 19 wins and 9 losses</p><h2>From 5th at Masters to the Champions final</h2>' + path + '<ol class="recap-five">'
           + "".join(f'<li><span class="mono muted" style="line-height:20px">{CARDS[x]["overall"]}</span><span>{esc(CARDS[x]["name"])}</span><span data-rarity="{CARDS[x]["rarity"]}">{pips(CARDS[x]["rarity"])}</span></li>' for x in five) + "</ol></article>")
    write("SeasonRecap", "Moments", 690, f'<div style="display:grid;place-items:center">{rec}</div>', """
Turns a season into one vertical 9:16 image to share.

- You provide a headline, the season record, six placements and the final five.
- The headline is written from what happened, and it's the only place `moment-40` appears on mobile.
- Mark a 1st place with a larger dot and an `ink` label. Never use a rarity color for it.
- Keep it readable at phone size: no more than the headline, path and five names.
""")
    home = ('<div style="max-width:390px;margin:0 auto;display:grid;gap:16px"><header style="display:flex;justify-content:space-between;align-items:center"><p class="mono muted">Season 1, day 9 of 28</p><p class="mono">1,240 coins</p></header>'
            '<section class="panel" style="padding:20px"><p class="mono muted">Stage 1, today</p><h2 class="title" style="margin:4px 0">Haven Hounds</h2><p class="muted">They favor fast A hits. Your best map is Ascent.</p><button class="btn btn-primary btn-lg btn-block" type="button" style="margin-top:20px">Prepare match</button></section>'
            '<section class="panel" style="padding:20px;display:flex;justify-content:space-between;align-items:center;gap:12px"><div><h3 class="section">1 pack ready</h3><p class="muted">From your last win</p></div><button class="btn" type="button">Open pack</button></section>'
            '<section><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 class="section">Your five</h3><button class="btn btn-ghost" type="button" style="padding-right:0">Edit squad</button></div><div tabindex="0" role="group" aria-label="Your five players" style="display:flex;gap:8px;overflow-x:auto;padding:4px 16px 8px 0;margin-right:-16px">'
            + "".join(f'<div style="flex:0 0 128px">{card(x)}</div>' for x in FIVE) + "</div></section></div>")
    write("HomeScreen", "Screens", 660, home, """
An example of the parts working together: the home screen on a phone.

- One primary button, chosen by what the player should do next: open a pack, prepare a match or see a result.
- Everything else is secondary and below it.
""", pad=16)
    # cover: top band of rarity blocks with a dot print cut out of them, name beneath
    blocks = [("legendary", 0, 336), ("surface-raised", 336, 192), ("rare", 528, 144), ("epic", 672, 288)]
    b = "".join(f'<rect class="b-{t}" x="{x}" y="0" width="{w}" height="120"/>' for t, x, w in blocks)
    heights = [4, 5, 3, 2, 4, 3, 5, 1, 4, 2]
    d = "".join(f'<circle class="{"k-ink" if t == "surface-raised" else "k-page"}" cx="{x + 24 + c * 24}" cy="{108 - r * 24}" r="4"/>' for t, x, w in blocks for c in range(w // 24 - 1) for r in range(heights[(c + x // 48) % 10]) if r < 5)
    (P / "components/Cover").mkdir(exist_ok=True)
    (P / "components/Cover/preview.html").write_text(f"""<!-- @dsCard height=288 -->
<!-- Blocks: legendary 336x120, surface-raised 192x120, rare 144x120, epic 288x120.
Arrangement: one flush band of unequal blocks across the top; square, because the name is too wide for the side zone.
Pattern: a dot grid, from "each card has a pattern drawn from real stats"; columns rise like the card print.
Scales: 24px pitch (space-6), 48px sides (2 x space-6), 4px dots (space-1). -->
<style>.b-legendary{{fill:var(--legendary)}}.b-surface-raised{{fill:var(--surface-raised)}}.b-rare{{fill:var(--rare)}}.b-epic{{fill:var(--epic)}}.k-page{{fill:var(--page)}}.k-ink{{fill:var(--ink)}}
.cv{{position:relative;width:960px;height:288px;background:var(--page);overflow:hidden}}.cv svg{{position:absolute;top:0;left:0}}.cv h1{{position:absolute;left:24px;bottom:56px;margin:0;font:600 64px/.95 var(--font-sans);letter-spacing:-.06em;color:var(--ink)}}.cv p{{position:absolute;left:24px;bottom:24px;color:var(--ink-muted)}}</style>
<div class="cv"><svg width="960" height="120" viewBox="0 0 960 120" aria-hidden="true">{b}{d}</svg><h1>Valorant card game</h1><p>Quiet interface, collectible cards.</p></div>
<script></script>
""")
    t = json.loads((P / "tokens.json").read_text())
    v = [f'--{x["name"]}:{x["value"]};' for k in ("color", "spacing", "radius", "shadow") for x in t[k]["tokens"]] + [f"--font-{k}:{s};" for k, s in t["type"]["families"].items()]
    faces = "".join(f'@font-face{{font-family:"{f["family"]}";src:url("project/{f["file"]}") format("woff2");font-weight:{f["weight"]};font-display:swap}}\n' for f in t["type"]["fonts"])
    st = "".join(f'.{s["name"]}{{font:{s["fontWeight"]} {s["fontSize"]}/{s["lineHeight"]} var(--font-{g["family"]});letter-spacing:{s.get("letterSpacing", "normal")}}}\n' for g in t["type"]["groups"] for s in g["styles"])
    (ROOT / "design-system/tokens.css").write_text("/* Generated by scripts/build_design_previews.py from project/tokens.json */\n" + faces + ":root{\n  " + "\n  ".join(v) + "\n}\n" + st)

if __name__ == "__main__": main()
