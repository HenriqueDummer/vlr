"""Turn data/appearances.json into 100 cards: data/cards.json + data/cards.csv.

Overall is our own number: performance relative to the same event (half adjusted for role),
shrunk for small samples, plus a bonus for how far the team went.
"""
import collections, csv, json, statistics as st, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from teams import CHINA_FPX_FROM, RENAMES, TAG_FIX, TEAMS, display_name, is_igl

ROOT = Path(__file__).resolve().parent.parent
ROLE = {a: r for r, s in {
    "duelist": "jett raze phoenix reyna yoru neon iso waylay",
    "initiator": "sova breach skye kayo fade gekko tejo",
    "controller": "brimstone viper omen astra harbor clove miks",
    "sentinel": "killjoy cypher sage chamber deadlock vyse veto",
}.items() for a in s.split()}
ROLES = ["duelist", "initiator", "controller", "sentinel", "flex"]
PER_ROLE = {"legendary": 2, "epic": 4, "rare": 6, "common": 8}  # x5 roles = 100
REGION_MIN = {"Americas": 25, "EMEA": 25, "Pacific": 25, "China": 12}
# Editorial picks that must be in the set, whatever the quotas prefer: (player, event id)
ICONIC = [("TenZ",353),("nAts",466),("cNed",449),("keznit",449),("yay",926),("FNS",1015),("Laz",926),("Dep",926),("aspas",1015),("aspas",2283),("Saadhak",1015),
          ("Demon1",1657),("Derke",1494),("Boaster",1494),("Jinggg",1657),("something",1657),("zekken",1921),("johnqt",1921),
          ("t3xture",1999),("ZmjjKK",2097),("f0rsakeN",2282),("stax",2281),("Ethan",2283)]
BONUS = {1: 6, 2: 4, 3: 2.5, 4: 1.5}
MIN_ROUNDS, MAX_PER_PLAYER, MAX_PER_TEAM_EVENT = 80, 2, 3

def salary(overall):
    """Rises steeply up to 85, then gently, so one star still leaves room for four good teammates."""
    return round(1.075 ** (overall - 60) * 10) if overall <= 85 else 61 + (overall - 85) * 2


def role_of(agents):
    share = collections.Counter()
    for a, p in agents:
        if a not in ROLE: raise SystemExit(f"unknown agent: {a}")
        share[ROLE[a]] += p
    top, p = share.most_common(1)[0]
    return top if p >= 0.7 * sum(share.values()) else "flex"

def main():
    data = json.loads((ROOT / "data/appearances.json").read_text())
    rows = data["rows"]
    for r in rows: r["tag"] = TAG_FIX.get((r["event_id"], r["name"].lower()), r["tag"])
    for r in rows: r["vlr_name"], r["name"] = r["name"], RENAMES.get(r["name"], r["name"])
    print("skipped tags", sorted({r["tag"] for r in rows if r["tag"] not in TEAMS}))
    rows = [r for r in rows if r["tag"] in TEAMS and r["agents"] and r["rnd"]]
    place = {(int(e), x["team"]): x["place"] for e, xs in data["places"].items() for x in xs}
    by_event = collections.defaultdict(list)
    for r in rows:
        r["role"] = role_of(r["agents"])
        r["team"], r["region"] = TEAMS[r["tag"]]
        if r["tag"] == "FPX" and r["year"] >= CHINA_FPX_FROM: r["region"] = "China"
        r["place"] = place.get((r["event_id"], r["team"]))
        by_event[r["event_id"]].append(r)
    for rs in by_event.values():
        def z(key, group):
            v = [x[key] for x in group if x[key] is not None]
            if len(v) < 5: return lambda x: 0
            m, s = st.mean(v), st.pstdev(v) or 1
            return lambda x: 0 if x[key] is None else (x[key] - m) / s
        pct = lambda key, x: 60 if x[key] is None else round(40 + 59 * sum((y[key] or 0) <= (x[key] or 0) for y in rs) / len(rs))
        everyone = {k: z(k, rs) for k in ("rating", "acs", "kast", "kd", "adr")}
        for r in rs:
            peers = [x for x in rs if x["role"] == r["role"]]
            peer = {k: z(k, peers) for k in everyone} if len(peers) >= 5 else everyone
            r["estimated"] = r["rating"] is None  # Shanghai 2024: VLR has no rating/KAST
            weights = ((("kd", .5), ("adr", .25), ("acs", .25)) if r["estimated"] else
                       (("rating", .6), ("acs", .25), ("kast", .15)))
            raw = sum(w * (everyone[k](r) + peer[k](r)) / 2 for k, w in weights)
            r["score"] = raw * r["rnd"] / (r["rnd"] + 120)
            r["overall"] = max(60, min(98, round(76 + 8 * r["score"] + BONUS.get(r["place"], 0))))
            r["attrs"] = {"firepower": pct("acs", r), "entry": pct("fkpr", r), "support": pct("apr", r),
                          "consistency": pct("kast", r), "clutch": pct("clp", r)}
    pool = sorted((r for r in rows if r["rnd"] >= MIN_ROUNDS), key=lambda r: (-r["overall"], -r["score"]))
    cards, used, team_ct, region_ct = [], collections.defaultdict(list), collections.Counter(), collections.Counter()
    bands = {"legendary": (90, 99), "epic": (84, 89), "rare": (77, 83), "common": (60, 76)}
    def rarity_of(r): return next(k for k, (lo, hi) in bands.items() if lo <= r["overall"] <= hi)
    def add(r):
        r["rarity"] = rarity_of(r); cards.append(r); used[r["player_id"]].append(r["year"])
        team_ct[r["event_id"], r["tag"]] += 1; region_ct[r["region"]] += 1
    for name, eid in ICONIC:
        hit = [r for r in pool if r["event_id"] == eid and r["name"].lower() == name.lower()]
        if hit: add(hit[0]); print("iconic", name, hit[0]["event"], hit[0]["overall"], hit[0]["role"])
        else: print("ICONIC NOT FOUND", name, eid)
    for rarity, n in PER_ROLE.items():
        lo, hi = bands[rarity]
        for i in range(n):
            for role in ROLES:
                if sum(r["role"] == role and r["rarity"] == rarity for r in cards) >= n: continue
                if sum(r["role"] == role for r in cards) >= 20: continue
                c = [r for r in pool if r["role"] == role and lo <= r["overall"] <= hi
                     and len(used[r["player_id"]]) < MAX_PER_PLAYER and r["year"] not in used[r["player_id"]]
                     and team_ct[r["event_id"], r["tag"]] < MAX_PER_TEAM_EVENT]
                if not c: print(f"no {rarity} {role} left"); continue
                years = collections.Counter(x["year"] for x in cards)
                total = len(cards) + 1
                target = hi - (hi - lo) * (i + .5) / n  # step down through the band
                def want(r):  # spread regions and years, prefer new faces, hit the target overall
                    gap = REGION_MIN[r["region"]] / 100 - region_ct[r["region"]] / total
                    return (4 * gap - 2.5 * years[r["year"]] / total - .6 * len(used[r["player_id"]])
                            - .2 * abs(r["overall"] - target))
                add(max(c, key=want))
    out = []
    for r in sorted(cards, key=lambda r: -r["overall"]):
        a = r["attrs"]; best = max(a, key=a.get)
        out.append({
            "id": f"{r['name'].lower().replace(' ', '-')}-{r['event_id']}", "name": r["name"], "country": r["country"],
            "team": display_name(r["tag"], r["team"], r["year"]), "tag": "DRX" if display_name(r["tag"], r["team"], r["year"]) == "DRX" else r["tag"], "region": r["region"], "event": r["event"], "year": r["year"],
            "placement": r["place"], "role": r["role"], "agents": [x for x, _ in r["agents"]],
            "rarity": r["rarity"], "overall": r["overall"], "salary": salary(r["overall"]),
            "attributes": a, "trait": {"firepower": "Star power", "entry": "Entry", "support": "Playmaker",
                                       "consistency": "Rock solid", "clutch": "Clutch"}[best],
            "igl_unverified": is_igl(r["name"], r["year"]),
            "source": {"url": f"https://www.vlr.gg/event/stats/{r['event_id']}", "player_id": r["player_id"], "vlr_name": r["vlr_name"],
                       "rounds": int(r["rnd"]), "rating": r["rating"], "acs": r["acs"], "overall_estimated": r["estimated"]},
        })
    (ROOT / "data/cards.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    with open(ROOT / "data/cards.csv", "w", newline="") as f:
        w = csv.writer(f); keys = ["overall", "rarity", "name", "role", "team", "region", "event", "placement", "agents", "trait", "igl_unverified", "salary"]
        w.writerow(keys)
        for c in out: w.writerow([" ".join(c[k]) if k == "agents" else c[k] for k in keys])
    print("cards", len(out))
    for k in ("role", "rarity", "region", "year", "trait"): print(k, dict(collections.Counter(c[k] for c in out)))
    for c in out: print(c["overall"], c["rarity"][:4], c["name"], c["role"][:4], c["tag"], c["event"], f"#{c['placement']}", "IGL" if c["igl_unverified"] else "")

if __name__ == "__main__": main()
