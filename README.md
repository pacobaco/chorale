# Chorale

Harmony and ear training with J. S. Bach's four-part chorales: the Department of Harmony of [Schola Saga](https://schola.sagadoglabs.com), by [Saga Dog Labs](https://sagadoglabs.com). Live at https://chorale.sagadoglabs.com.

Modes: Chord ID · Bass-line dictation (tap or sing, YIN pitch detection) · Voice-leading explorer (solo/mute, OSMD score with Roman numerals) · Cadence trainer. Levels and streaks live in localStorage.

## Data
`public/chorales/` is generated from the music21 corpus (Riemenschneider-numbered Bach chorales, encoded by Margaret Greentree) by `scripts/build_chorales.py` and `scripts/add_incipits.py`. All harmony and cadence labels are music21's automatic analysis. See `LICENSES/`.

```
python scripts/build_chorales.py public/chorales   # needs music21
python scripts/add_incipits.py public/chorales
node scripts/brand.mjs                             # needs sharp
```
