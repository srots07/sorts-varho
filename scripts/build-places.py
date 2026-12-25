"""
Builds apps/api/data/places.gz, our own copy of India's fuel stations, chargers, food, stays,
toilets, hospitals, police stations, sights and public transport stops, from OpenStreetMap. Run it again every month or so.

  1. Download https://download.geofabrik.de/asia/india-latest.osm.pbf (about 1.7 GB)
  2. python -m pip install osmium
  3. python scripts/build-places.py path/to/india-latest.osm.pbf

Data (c) OpenStreetMap contributors, Open Database Licence: https://www.openstreetmap.org/copyright
"""
import collections, gzip, json, pathlib, re, sys, time
import osmium
from osmium.osm import NODE, WAY

AMENITY = {"fuel", "charging_station", "restaurant", "cafe", "fast_food", "toilets", "hospital", "police"}
STAY = {"hotel", "guest_house", "hostel", "motel", "resort", "apartment"}
SIGHT = {"attraction", "viewpoint", "museum", "zoo", "theme_park", "aquarium"}
HISTORIC = {"fort", "monument", "palace", "ruins", "castle", "archaeological_site", "tomb", "monastery"}
KEEP = {"name", "name:en", "brand", "operator", "cuisine", "stars", "opening_hours", "phone", "contact:phone"}
CELL = 10  # cells per degree, about 11 km

def transit(t):
    """Railway and metro stations, bus stands, bus stops, airports with a flight code, and boat jetties."""
    if t.get("disused") == "yes" or t.get("abandoned") == "yes": return None
    rail = t.get("railway")
    if rail in ("station", "halt") and t.get("station") != "miniature": return {"railway": rail, **{k: t[k] for k in ("station", "ref") if k in t}}
    if t.get("amenity") in ("bus_station", "ferry_terminal"): return {"amenity": t["amenity"]}
    if t.get("aeroway") == "aerodrome" and "iata" in t: return {"aeroway": "aerodrome", "iata": t["iata"]}
    if t.get("highway") == "bus_stop": return {"highway": "bus_stop"}
    return None

def nature_or_temple(t):
    """Waterfalls, beaches, caves and parks, and the temples, churches, mosques, lakes and dams known well enough to be on Wikipedia."""
    known = "wikidata" in t or "wikipedia" in t
    natural, leisure, border = t.get("natural"), t.get("leisure"), t.get("boundary")
    if t.get("waterway") == "waterfall" or natural == "waterfall": return "waterfall"
    if natural == "beach": return "beach"
    if natural == "cave_entrance": return "cave"
    if natural == "hot_spring": return "hot spring"
    if border == "national_park": return "national park"
    if leisure == "water_park": return "water park"
    if known:
        if t.get("amenity") == "place_of_worship":
            return {"hindu": "temple", "jain": "temple", "buddhist": "monastery or temple", "christian": "church", "muslim": "mosque or dargah", "sikh": "gurudwara"}.get(t.get("religion"), "place of worship")
        if border == "protected_area" or leisure == "nature_reserve": return "nature reserve"
        if t.get("waterway") == "dam": return "dam"
        if natural == "water" and "wikipedia" in t: return "lake"
        if leisure == "garden": return "garden"
        if t.get("building") == "palace" or t.get("castle_type") == "palace": return "palace"
        # Famous buildings carry many different labels, so a heritage or tourism tag of any kind will do.
        if t.get("tourism") not in STAY | {None, "no", "information", "artwork"} and t.get("tourism") not in SIGHT: return "attraction"
        if t.get("historic") not in HISTORIC | {None, "no", "district", "railway", "railway_station"}: return "heritage site"
    return None

def wanted(t):
    """The tags worth keeping, or None when it is not one of our places."""
    a, tour, hist = t.get("amenity"), t.get("tourism"), t.get("historic")
    named = "name" in t or "name:en" in t
    stop = transit(t)
    if stop: out = stop
    elif a in AMENITY:
        if a in ("restaurant", "cafe", "fast_food") and not named: return None
        out = {"amenity": a}
    elif tour in STAY and named: out = {"tourism": tour}
    elif named and (tour in SIGHT or hist in HISTORIC or nature_or_temple(t)):
        out = {k: v for k, v in (("tourism", tour), ("historic", hist), ("sight", nature_or_temple(t))) if v}
        out.update({k: "1" for k in ("wikidata", "wikipedia") if k in t})
    else: return None
    if t.get("access") in ("private", "no") and a in ("toilets", "charging_station"): return None
    for tag in t:
        if tag.k in KEEP or re.match(r"fuel:|socket:[a-z0-9_]+(:output)?$", tag.k): out[tag.k] = tag.v[:120]
    if out.get("name:en") : out.pop("name", None)
    return out

def main(source):
    began = time.time()
    rows, ways, relations = [], [], []  # rows: (type, id, lat, lng, tags)
    for o in osmium.FileProcessor(source).with_filter(osmium.filter.KeyFilter("amenity", "tourism", "historic", "railway", "aeroway", "highway", "waterway", "natural", "leisure", "boundary")):
        tags = wanted(o.tags)
        if tags is None: continue
        if o.is_node(): rows.append(("node", o.id, o.location.lat, o.location.lon, tags))
        elif o.is_way(): ways.append((o.id, [n.ref for n in o.nodes], tags))
        elif o.is_relation(): relations.append((o.id, [m.ref for m in o.members if m.type == "w"], tags))
    print(f"{len(rows)} points, {len(ways)} buildings and areas, {len(relations)} groups ({time.time() - began:.0f} s)", flush=True)

    parts = {}
    need = {w for r in relations for w in r[1]}
    if need:
        for w in osmium.FileProcessor(source, WAY).with_filter(osmium.filter.IdFilter(need)): parts[w.id] = [n.ref for n in w.nodes]
    shapes = [("way", i, refs, t) for i, refs, t in ways] + [("relation", i, [n for w in refs for n in parts.get(w, [])], t) for i, refs, t in relations]
    need = {n for s in shapes for n in s[2]}
    where = {n.id: (n.location.lat, n.location.lon) for n in osmium.FileProcessor(source, NODE).with_filter(osmium.filter.IdFilter(need))}
    for kind, i, refs, tags in shapes:
        at = [where[n] for n in refs if n in where]
        if at:
            lat, lng = zip(*at)
            rows.append((kind, i, (min(lat) + max(lat)) / 2, (min(lng) + max(lng)) / 2, tags))

    # One line for each map square, so the backend reads only the squares it needs.
    cells = collections.defaultdict(list)
    for kind, i, lat, lng, tags in sorted(rows, key=lambda r: (r[0], r[1])):
        cells[int(lat * CELL), int(lng * CELL)].append([kind, i, round(lat, 5), round(lng, 5), tags])
    out = pathlib.Path(__file__).parent.parent / "apps/api/data/places.gz"
    out.parent.mkdir(exist_ok=True)
    # Stations, airports and jetties also have a line of their own, because the nearest one can be far away.
    far = {k: [[kind, i, round(lat, 5), round(lng, 5), t] for kind, i, lat, lng, t in rows if test(t)] for k, test in
           (("train", lambda t: "railway" in t), ("airport", lambda t: "aeroway" in t), ("ferry", lambda t: t.get("amenity") == "ferry_terminal"))}
    text = "".join(f"{a},{b}\t{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}\n" for (a, b), v in sorted(cells.items()))
    text += "".join(f"{k}\t{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}\n" for k, v in far.items())
    out.write_bytes(gzip.compress(text.encode(), 9, mtime=0))
    count = collections.Counter(t.get("amenity") or t.get("railway") or t.get("aeroway") or t.get("highway") or ("stay" if t.get("tourism") in STAY else "sight") for *_, t in rows)
    print(dict(count), f"{len(rows)} places, {len(cells)} squares, {len(text.encode()) / 1e6:.0f} MB, {out.stat().st_size / 1e6:.1f} MB packed ({time.time() - began:.0f} s)")

if __name__ == "__main__":
    main(sys.argv[1])
