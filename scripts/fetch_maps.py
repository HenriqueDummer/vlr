"""Download the splash image of each map in the pool from valorant-api.com. The images belong to Riot Games.

The pool and attack win rates in prototype/game.js come from vlr.gg/event/agents/2766 (Champions 2026).
"""
import json, time, urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data/maps"
POOL = ["Summit", "Lotus", "Ascent", "Sunset", "Haven", "Split", "Abyss"]
get = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "valorant-card-game-fan-project/0.1"}), timeout=30).read()

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    todo = [m for m in POOL if not (OUT / f"{m.lower()}.png").exists()]
    found = {m["displayName"]: m["splash"] for m in json.loads(get("https://valorant-api.com/v1/maps"))["data"]} if todo else {}
    for m in todo:
        (OUT / f"{m.lower()}.png").write_bytes(get(found[m])); time.sleep(1)
    print(len(list(OUT.glob("*.png"))), "map images")
