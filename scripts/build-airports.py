"""Makes packages/core/src/data/airports.ts from https://davidmegginson.github.io/ourairports-data/airports.csv (public domain).
    python -I scripts/build-airports.py <airports.csv> packages/core/src/data/airports.ts
"""
import csv, json, re, sys, unicodedata

METRO = "DEL BOM BLR HYD MAA CCU".split()
CITY = {"Kandla": "Gandhidham", "Belgaum": "Belagavi", "Allahabad": "Prayagraj", "Faizabad": "Ayodhya", "Mysore": "Mysuru", "Aurangabad": "Chhatrapati Sambhajinagar",
        "Gautam Buddha Nagar": "Noida (Jewar)", "Bhuntar": "Kullu", "Vasco da Gama": "Goa (Dabolim)", "Mopa": "Goa (Mopa)", "Siliguri": "Bagdogra (Siliguri)", "Hollongi": "Itanagar",
        "Chipi": "Sindhudurg", "Kakadi": "Shirdi", "Madhurapudi": "Rajahmundry", "Orvakal": "Kurnool", "Vagaikulam": "Thoothukudi", "Puducherry (Pondicherry)": "Puducherry",
        "Aizawl (Lengpui)": "Aizawl", "Dehradun (Jauligrant)": "Dehradun", "Ajmer (Kishangarh)": "Kishangarh (Ajmer)", "Lilabari": "North Lakhimpur", "Bhawanipatna": "Utkela (Bhawanipatna)"}
MISSING = {"TEZ": "Tezpur", "JSA": "Jaisalmer", "JRG": "Jharsuguda"}
plain = lambda s: re.sub(r"\s+", " ", "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))).strip()

rows = []
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    code = r["iata_code"]
    if r["iso_country"] != "IN" or r["scheduled_service"] != "yes" or r["type"] == "heliport" or not re.fullmatch("[A-Z]{3}", code):
        continue
    town = plain(r["municipality"]) or MISSING[code]
    size = 3 if code in METRO else {"large_airport": 2, "medium_airport": 1}.get(r["type"], 0)
    name = plain(re.split(r" / |, | \(| - (?=Maharaja)", r["name"])[-1 if code == "IXA" else 0])
    rows.append([code, CITY.get(town, town), name, round(float(r["latitude_deg"]), 4), round(float(r["longitude_deg"]), 4), size])
rows.sort()
with open(sys.argv[2], "w", encoding="utf-8", newline="\n") as f:
    f.write("/** Airports in India with regular passenger flights. Made by scripts/build-airports.py from OurAirports (public domain); do not edit by hand. */\n")
    f.write("/** code, town, name, latitude, longitude, size: 3 metro city, 2 large, 1 medium, 0 small */\n")
    f.write("export const AIRPORTS: [string, string, string, number, number, number][] = [\n")
    f.writelines("  " + json.dumps(r) + ",\n" for r in rows)
    f.write("];\nexport const AIRPORTS_CHECKED = \"25 December 2026\";\n")
print(len(rows), "airports")
