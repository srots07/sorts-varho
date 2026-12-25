"""Makes apps/api/data/ferries.gz from Overpass answers for way[route=ferry] in India (OpenStreetMap, ODbL).
    python -I scripts/build-ferries.py apps/api/data/ferries.gz <answer.json> ...
"""
import gzip, json, math, re, sys

def km(a, b):
    r = math.radians
    return 6371 * math.hypot(r(b[1] - a[1]) * math.cos(r((a[0] + b[0]) / 2)), r(b[0] - a[0]))

def minutes(t):
    m = re.fullmatch(r"(?:(\d+):)?(\d+)", t or "")
    return int(m[1] or 0) * 60 + int(m[2]) if m else 0

ways = {e["id"]: e for f in sys.argv[2:] for e in json.load(open(f, encoding="utf-8"))["elements"] if e["type"] == "way" and e.get("geometry")}
out = []
for _, e in sorted(ways.items()):
    t, line = e["tags"], [(round(p["lat"], 5), round(p["lon"], 5)) for p in e["geometry"]]
    name = t.get("name:en") or t.get("name", "")
    length = sum(km(a, b) for a, b in zip(line, line[1:]))
    # Round trips and pleasure rides do not take anybody anywhere; closed or private lines cannot be used.
    if length < 0.2 or km(line[0], line[-1]) < length * 0.2 or re.search(r"boating|buoy|cruise|safari", name, re.I) or t.get("access") in ("no", "private"):
        continue
    step = max(1, math.ceil(len(line) / 200))
    out.append([name, minutes(t.get("duration")), round(length, 2), [p for i, p in enumerate(line) if i % step == 0 or i == len(line) - 1]])
with open(sys.argv[1], "wb") as f:
    f.write(gzip.compress(json.dumps(out, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0))
print(len(ways), "lines read,", len(out), "kept")
