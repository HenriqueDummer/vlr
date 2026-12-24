"""Parse cached VLR.gg event pages into data/appearances.json (one row per player per event)."""
import html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data/cache"
EVENTS = {  # id: (year, short name, kind)
    353: (2021, "Masters Reykjavik 2021", "masters"), 466: (2021, "Masters Berlin 2021", "masters"),
    449: (2021, "Champions 2021", "champions"), 926: (2022, "Masters Reykjavik 2022", "masters"),
    1014: (2022, "Masters Copenhagen 2022", "masters"), 1015: (2022, "Champions 2022", "champions"),
    1188: (2023, "LOCK//IN 2023", "masters"), 1494: (2023, "Masters Tokyo 2023", "masters"),
    1657: (2023, "Champions 2023", "champions"), 1921: (2024, "Masters Madrid 2024", "masters"),
    1999: (2024, "Masters Shanghai 2024", "masters"), 2097: (2024, "Champions 2024", "champions"),
    2281: (2025, "Masters Bangkok 2025", "masters"), 2282: (2025, "Masters Toronto 2025", "masters"),
    2283: (2025, "Champions 2025", "champions"), 2760: (2026, "Masters Santiago 2026", "masters"),
    2765: (2026, "Masters London 2026", "masters"), 2766: (2026, "Champions 2026", "champions"),
}
text = lambda s: html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))).strip()

def num(s):
    m = re.search(r"-?\d+(\.\d+)?", s)
    return float(m.group()) if m else None

def parse_stats(eid):
    t = (CACHE / f"stats-{eid}.html").read_text()
    body = t[t.index("<tbody"):t.index("</tbody")]
    for r in body.split("<tr>")[1:]:
        pid, slug = re.search(r"/player/(\d+)/([^\"/]+)", r).groups()
        cols = {k: text(v) for k, v in re.findall(r'data-col="(\w+)"[^>]*>(.*?)</td>', r, re.S)}
        yield {
            "player_id": int(pid),
            "name": text(re.search(r'st-pl-name[^>]*>(.*?)</div>', r, re.S).group(1)),
            "country": re.search(r"flag mod-(\w+)", r).group(1),
            "tag": text(re.search(r'st-pl-country[^>]*>(.*?)</div>', r, re.S).group(1)),
            "agents": [[a, int(p)] for a, p in re.findall(r'agents/(\w+)\.png">\s*<span class="st-agent-n">(\d+)%', r)],
            **{k: num(cols.get(k, "")) for k in ("maps", "rnd", "rating", "acs", "kd", "kast", "adr", "apr", "fkpr", "fdpr", "clp")},
        }

def parse_places(eid):
    t = (CACHE / f"event-{eid}.html").read_text()
    i = t.find("Prize Distribution")
    if i < 0: return []
    out, place = [], None
    for row in re.split(r'<div class="row\b', t[i:])[2:]:
        cells = re.split(r'<div class="cell', row)
        p = re.match(r"(\d+)", text(cells[1].split(">", 1)[1])) if len(cells) > 1 else None
        if p: place = int(p.group(1))
        m = re.search(r'/team/(\d+)/([^"]+)".*?class="text-of">\s*(.*?)\s*<div', row, re.S)
        if m and place: out.append({"place": place, "team_id": int(m.group(1)), "team": text(m.group(3))})
    return out

if __name__ == "__main__":
    rows, places = [], {}
    for eid, (year, name, kind) in EVENTS.items():
        ps = list(parse_stats(eid)); places[eid] = parse_places(eid)
        rows += [{"event_id": eid, "event": name, "year": year, "kind": kind, **p} for p in ps]
        print(f"{name:26} players={len(ps):3} teams={len(places[eid]):2} missing_rating={sum(p['rating'] is None for p in ps)}")
        print("   tags ", " ".join(sorted({p["tag"] for p in ps})))
        print("   teams", ", ".join(f"{x['place']}.{x['team']}" for x in places[eid]))
    (ROOT / "data/appearances.json").write_text(json.dumps({"rows": rows, "places": places}, ensure_ascii=False, indent=1))
