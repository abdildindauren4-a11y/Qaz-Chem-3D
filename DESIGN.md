# QazChem 3D — Design System & Frontend Direction Contract

## 1. Product Direction
- **Purpose**: Commercial-grade interactive 3D Chemistry Laboratory & 118-Element IUPAC Periodic Table platform (`KZ / RU / EN`) for schools, NIS/BIL lyceums, UNT (ҰБТ) preparation centers, teachers, and students.
- **Audience**: Students and chemistry educators who scan element symbols, atomic numbers, phase states, and 3D reactions repeatedly during lessons and self-study.
- **Tone**: **Precision Scientific Instrument** — calm, authoritative, tactile, high-contrast, zero decorative AI fluff.
- **Memorable Detail**:
  1. Live **Thermodynamic Phase Slider (`0 K – 6000 K`)** updating solid/liquid/gas states across all 118 elements in real time.
  2. **Quad-Mode 3D Element Specimen Stage** (3D Physical Form, 3D Crystal Lattice, 3D Bohr Atom, Real Macro Specimen Photo).
  3. **Interactive 3D Virtual Lab Bench** with real stoichiometry, precipitates, gas plumes, pH/thermometer telemetry, and atomic flame-test spectroscopy.

## 2. Anti-Slop Guarantees
- No purple-on-dark gradients or neon glowing card borders.
- No pill/biscuit badges above headlines or gradient-filled title words.
- No grid/mesh background patterns or over-nested cards.
- Product workspace (Periodic Table + 3D Inspector / 3D Lab) is immediately usable in the first viewport.

## 3. Typography & Color Tokens
- **UI Font**: `IBM Plex Sans`, system sans fallback (full Kazakh Cyrillic support: Ә, І, Ң, Ғ, Ү, Ұ, Қ, Ө, Һ).
- **Data / Formula Font**: `IBM Plex Mono` / `JetBrains Mono` (`font-variant-numeric: tabular-nums`).
- **Surface Hierarchy (Dark Lab Default + Light Lab Sheet Toggle)**:
  - `--bg-canvas`: `#0c1116` (Dark) / `#f4f3ee` (Light)
  - `--bg-surface`: `#131a22` (Dark) / `#ffffff` (Light)
  - `--bg-elevated`: `#1a2430` (Dark) / `#ebe9e1` (Light)
  - `--accent-primary`: `#1d9a78` (Analytical Emerald)
  - `--accent-amber`: `#d9822b` (Thermal Amber)
