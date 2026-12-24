"""Copy design system styles, fonts and card data into prototype/. Photos: scripts/build_photos.js."""
import json, shutil
from pathlib import Path
R = Path(__file__).resolve().parent.parent
D, O = R / "design-system", R / "prototype"
for f in (D / "project/fonts").glob("*.woff2"): shutil.copy(f, O / "fonts" / f.name)
(O / "system.css").write_text((D / "tokens.css").read_text().replace("project/fonts/", "fonts/") + (D / "project/components/bundle.css").read_text())
keep = ["id", "name", "country", "team", "tag", "region", "event", "year", "placement", "role", "agents", "rarity", "overall", "salary", "attributes", "trait"]
rows = [{**{k: c[k] for k in keep}, "pid": c["source"]["player_id"]} for c in json.loads((R / "data/cards.json").read_text())]
(O / "cards.js").write_text("// Built by scripts/build_prototype.py from data/cards.json\nconst CARDS = [\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n];\n")
