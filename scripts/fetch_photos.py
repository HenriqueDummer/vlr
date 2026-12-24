"""Download each card player's VLR.gg photo (used with VLR's permission). Cached and slow on purpose."""
import json, re, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES, PHOTOS = ROOT / 'data/cache/players', ROOT / 'data/photos'
UA = {'User-Agent': 'valorant-card-game-fan-project/0.1'}

def get(url, path):
    if not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
            path.write_bytes(r.read())
        time.sleep(1)
    return path

PAGES.mkdir(parents=True, exist_ok=True); PHOTOS.mkdir(parents=True, exist_ok=True)
players = {c['source']['player_id']: c['name'] for c in json.loads((ROOT / 'data/cards.json').read_text())}
missing = []
for pid, name in players.items():
    try:
        html = get(f'https://www.vlr.gg/player/{pid}', PAGES / f'{pid}.html').read_text()
        m = re.search(r'wf-avatar mod-player.*?<img src="(//owcdn\.net/img/[0-9a-f]+\.(\w+))"', html, re.S)
        if m: get('https:' + m[1], PHOTOS / f'{pid}.{m[2]}')
        else: missing.append(name)
    except Exception as e:
        missing.append(f'{name} ({e})')
print(len(players) - len(missing), 'photos; missing:', missing)
