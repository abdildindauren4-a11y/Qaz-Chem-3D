"""
Fetch raw reference data used by the QazChem element encyclopedia builders.

Sources (public, citable):
  * NIST Handbook of Basic Atomic Spectroscopic Data (Sansonetti & Martin,
    J. Phys. Chem. Ref. Data 34, 1559 (2005)) — "Strong Lines" tables, Z = 1..99.
    https://physics.nist.gov/PhysRefData/Handbook/
  * IAEA Nuclear Data Section, LiveChart of Nuclides API (ENSDF / NUBASE2020 /
    AME2020 evaluated ground states).
    https://nds.iaea.org/relnsd/v1/data?fields=ground_states&nuclides=all

Outputs (cached in scripts/data_builders/raw/):
  * nist_strong_lines.json  {symbol: [[intensity, wavelength_A, medium, spectrum], ...]}
  * iaea_ground_states.csv
"""
import html
import json
import os
import re
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
os.makedirs(RAW, exist_ok=True)

UA = {"User-Agent": "QazChem3D-educational-builder/1.0 (+offline cache)"}

NIST_NAMES = {
    "H": "hydrogen", "He": "helium", "Li": "lithium", "Be": "beryllium", "B": "boron",
    "C": "carbon", "N": "nitrogen", "O": "oxygen", "F": "fluorine", "Ne": "neon",
    "Na": "sodium", "Mg": "magnesium", "Al": "aluminum", "Si": "silicon", "P": "phosphorus",
    "S": "sulfur", "Cl": "chlorine", "Ar": "argon", "K": "potassium", "Ca": "calcium",
    "Sc": "scandium", "Ti": "titanium", "V": "vanadium", "Cr": "chromium", "Mn": "manganese",
    "Fe": "iron", "Co": "cobalt", "Ni": "nickel", "Cu": "copper", "Zn": "zinc",
    "Ga": "gallium", "Ge": "germanium", "As": "arsenic", "Se": "selenium", "Br": "bromine",
    "Kr": "krypton", "Rb": "rubidium", "Sr": "strontium", "Y": "yttrium", "Zr": "zirconium",
    "Nb": "niobium", "Mo": "molybdenum", "Tc": "technetium", "Ru": "ruthenium", "Rh": "rhodium",
    "Pd": "palladium", "Ag": "silver", "Cd": "cadmium", "In": "indium", "Sn": "tin",
    "Sb": "antimony", "Te": "tellurium", "I": "iodine", "Xe": "xenon", "Cs": "cesium",
    "Ba": "barium", "La": "lanthanum", "Ce": "cerium", "Pr": "praseodymium", "Nd": "neodymium",
    "Pm": "promethium", "Sm": "samarium", "Eu": "europium", "Gd": "gadolinium", "Tb": "terbium",
    "Dy": "dysprosium", "Ho": "holmium", "Er": "erbium", "Tm": "thulium", "Yb": "ytterbium",
    "Lu": "lutetium", "Hf": "hafnium", "Ta": "tantalum", "W": "tungsten", "Re": "rhenium",
    "Os": "osmium", "Ir": "iridium", "Pt": "platinum", "Au": "gold", "Hg": "mercury",
    "Tl": "thallium", "Pb": "lead", "Bi": "bismuth", "Po": "polonium", "At": "astatine",
    "Rn": "radon", "Fr": "francium", "Ra": "radium", "Ac": "actinium", "Th": "thorium",
    "Pa": "protactinium", "U": "uranium", "Np": "neptunium", "Pu": "plutonium",
    "Am": "americium", "Cm": "curium", "Bk": "berkelium", "Cf": "californium",
    "Es": "einsteinium",
}

ROW_RE = re.compile(
    r"^\s*(\d+)?\s*([A-Za-z,]*)\s+(\d+\.\d+)\s+([A-Z][a-z]?\s+[IVX]+)\s+\S+\s*$"
)


def fetch(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("latin-1", errors="replace")


def parse_strong_lines(page):
    text = re.sub(r"<[^>]+>", " ", page)
    text = html.unescape(text).replace("\xa0", " ")
    medium = "vacuum"
    out = []
    for raw in text.splitlines():
        line = " ".join(raw.split())
        if not line:
            continue
        if "Vacuum Wavelength" in line:
            medium = "vacuum"
            continue
        if "Air Wavelength" in line:
            medium = "air"
            continue
        m = ROW_RE.match(line)
        if not m:
            continue
        inten = int(m.group(1)) if m.group(1) else 0
        out.append([inten, float(m.group(3)), medium, m.group(4)])
    return out


def main():
    lines_path = os.path.join(RAW, "nist_strong_lines.json")
    cache = {}
    if os.path.exists(lines_path):
        cache = json.load(open(lines_path, encoding="utf-8"))
    for sym, name in NIST_NAMES.items():
        if sym in cache and cache[sym]:
            continue
        url = f"https://physics.nist.gov/PhysRefData/Handbook/Tables/{name}table2.htm"
        try:
            rows = parse_strong_lines(fetch(url))
            cache[sym] = rows
            print(f"{sym:>2} {len(rows):4d} lines")
        except Exception as exc:  # network hiccup – keep going, re-run fills gaps
            print(f"{sym:>2} FAILED {exc}")
        time.sleep(0.6)
        json.dump(cache, open(lines_path, "w", encoding="utf-8"))

    gs_path = os.path.join(RAW, "iaea_ground_states.csv")
    if not os.path.exists(gs_path):
        data = fetch("https://nds.iaea.org/relnsd/v1/data?fields=ground_states&nuclides=all", 90)
        open(gs_path, "w", encoding="utf-8").write(data)
        print("IAEA ground states", data.count("\n"), "rows")


if __name__ == "__main__":
    main()
