"""Re-check every card against the cached VLR pages, without using parse_vlr.py."""
import html, json, re, sys
from collections import Counter
from pathlib import Path
R = Path(__file__).resolve().parent.parent
cards = json.loads((R / "data/cards.json").read_text()); bad = []
ids = Counter(c["id"] for c in cards); bad += [f"duplicate id {i}" for i, n in ids.items() if n > 1]
if len(cards) != 100: bad.append(f"{len(cards)} cards")
for role, n in Counter(c["role"] for c in cards).items():
    if n != 20: bad.append(f"{role}: {n}")
for c in cards:
    s = c["source"]; eid = s["url"].rsplit("/", 1)[1]
    page = html.unescape((R / f"data/cache/stats-{eid}.html").read_text())
    page = page[page.index("<tbody"):page.index("</tbody")]
    row = [x for x in page.split('class="mod-player')[1:] if f"/player/{s['player_id']}/" in x]
    if len(row) != 1: bad.append(f"{c['id']}: {len(row)} rows"); continue
    row = row[0]
    want = {"name": f">{s['vlr_name']}<", "tag": f">{'KRX' if c['tag'] == 'DRX' else c['tag']}<", "country": f"mod-{c['country']}\"", "rounds": f'data-col="rnd">{s["rounds"]}<',
            "acs": f'title="ACS">{s["acs"]:g}<'}
    if s["rating"] is not None: want["rating"] = f'title="R">{s["rating"]:.2f}<'
    for a in c["agents"]: want[a] = f"agents/{a}.png"
    bad += [f"{c['id']}: {k} mismatch" for k, v in want.items() if v not in row]
    ev = html.unescape((R / f"data/cache/event-{eid}.html").read_text())
    if str(c["year"]) not in re.search(r"<title>(.*?)</title>", ev, re.S).group(1) and str(c["year"]) not in ev[:20000]: bad.append(f"{c['id']}: year")
print("\n".join(bad) or f"OK: {len(cards)} cards match the cached VLR pages"); sys.exit(bool(bad))
