"""The 32 VCT partner orgs for 2027 and 2028, and their logos from VLR.gg. Cached and slow on purpose.

List confirmed on 2026-12-23: thespike.gg/valorant/news/riot-officially-reveals-all-vct-2027-partner-teams/9080
Riot renews partnerships every two years, so check it again for 2029. Logos belong to the orgs.
"""
import json, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# VLR team id, short tag (the same one the cards use), name, logo file on VLR
ORGS = {
    "Americas": [(120, "100T", "100 Thieves", "603c00d5c5a08"), (11058, "G2", "G2 Esports", "633822848a741"), (2355, "KRÜ", "KRÜ Esports", "63976677069e1"), (2359, "LEV", "LEVIATÁN", "61b8888cc3860"),
                 (6961, "LOUD", "LOUD", "62bbec8dc1b9f"), (7386, "MIBR", "MIBR", "632be7626d6d9"), (1034, "NRG", "NRG", "6610f026c1a9e"), (2, "SEN", "Sentinels", "62875027c8e06")],
    "EMEA": [(397, "BBL", "BBL Esports", "65b8ccef5e273"), (2593, "FNC", "FNATIC", "62a40cc2b5e29"), (1184, "FUT", "FUT Esports", "632be9976b8fe"), (12694, "M8", "Gentle Mates", "6670153fa9120"),
             (8877, "KC", "Karmine Corp", "627403a0d9e48"), (1001, "TH", "Team Heretics", "637b755224c12"), (474, "TL", "Team Liquid", "640c381f0603f"), (2059, "VIT", "Team Vitality", "6466d79e1ed40")],
    "Pacific": [(277, "CR", "Crazy Raccoon", "654cc95339f53"), (4050, "FS", "FULL SENSE", "6537a7954d915"), (23700, "GAM", "GAM Esports", "6adaf5876b455"), (17, "GEN", "Gen.G", "6970c986eddc6"),
                (624, "PRX", "Paper Rex", "62bbeba74d5cb"), (878, "RRQ", "Team RRQ", "629f17f51e7a3"), (14, "T1", "T1", "62fe0b8f6b084"), (5448, "ZETA", "ZETA DIVISION", "62a411783d94d")],
    "China": [(1119, "AG", "All Gamers", "6549c2b905061"), (12010, "BLG", "Bilibili Gaming", "63f25d72216c1"), (1120, "EDG", "EDward Gaming", "62c82049253b2"), (13576, "JDG", "JD Gaming", "64f9825408326"),
              (12685, "TE", "Trace Esports", "6433a2cc3ae72"), (731, "TYL", "TYLOO", "63eb60fb08390"), (1224, "WBG", "Weibo Gaming", "62232bd14e5d7"), (13581, "XLG", "Xi Lai Gaming", "671742f863b9b")],
}

if __name__ == "__main__":
    out = ROOT / "data/logos"; out.mkdir(exist_ok=True)
    for region, orgs in ORGS.items():
        for team, tag, name, logo in orgs:
            f = out / f"{team}.png"
            if f.exists(): continue
            req = urllib.request.Request(f"https://owcdn.net/img/{logo}.png", headers={"User-Agent": "valorant-card-game-fan-project/0.1"})
            f.write_bytes(urllib.request.urlopen(req, timeout=20).read()); time.sleep(1)
    rows = [{"id": t, "tag": g, "name": n, "region": r} for r, orgs in ORGS.items() for t, g, n, _ in orgs]
    (ROOT / "data/orgs.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1))
    print(len(rows), "orgs,", len(list(out.glob("*.png"))), "logos")
