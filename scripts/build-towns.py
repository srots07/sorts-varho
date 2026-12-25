"""Makes apps/api/data/towns.gz: Indian towns with a known population, from GeoNames (CC BY 4.0).

Download https://download.geonames.org/export/dump/IN.zip and admin1CodesASCII.txt into an empty folder, then:
    python -I scripts/build-towns.py <IN.zip> <admin1CodesASCII.txt> apps/api/data/towns.gz
"""
import gzip, io, json, re, sys, unicodedata, zipfile

SOURCE, STATES, OUT = sys.argv[1:4]
# Names used by our own list of states.
RENAME = {"NCT": "Delhi", "Orissa": "Odisha", "Uttaranchal": "Uttarakhand", "Pondicherry": "Puducherry",
          "Andaman and Nicobar": "Andaman and Nicobar Islands"}


def plain(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c))


states = {}
with open(STATES, encoding="utf-8") as f:
    for line in f:
        code, name = line.split("\t")[:2]
        if code.startswith("IN."):
            states[code[3:]] = RENAME.get(plain(name), plain(name))

rows = []
with zipfile.ZipFile(SOURCE) as z:
    for line in io.TextIOWrapper(z.open("IN.txt"), encoding="utf-8"):
        f = line.rstrip("\n").split("\t")
        kind, people = f[7], int(f[14] or 0)
        # Living towns only; PPLX is a part of a city.
        if f[6] != "P" or not people or kind in ("PPLX", "PPLQ", "PPLH", "PPLW"):
            continue
        name = re.sub(r" Town$", "", plain(f[1]))
        # Other spellings in Latin letters; three-letter ones are airport codes.
        other = {plain(a).lower() for a in [f[2], *f[3].split(",")]}
        other = sorted(a for a in other if re.fullmatch(r"[a-z][a-z .'-]{3,}", a) and a != name.lower())
        rows.append([name, states.get(f[10], ""), round(float(f[4]), 4), round(float(f[5]), 4), people, other])

rows.sort(key=lambda r: -r[4])
with open(OUT, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", mtime=0, filename="") as g:
    g.write(json.dumps(rows, ensure_ascii=True, separators=(",", ":")).encode())
print(len(rows), "towns;", sum(r[4] >= 20000 for r in rows), "with 20,000 people or more")
print(sorted({r[1] for r in rows}))
