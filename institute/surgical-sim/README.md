# Full-Spectrum Medical Procedure Simulation Kit (v2.1.0)

**FOR SIMULATION AND EDUCATION ONLY.** Part of Blueback Institute / Blueback University.

v2.1 = Howard's v2.0 kit (multi-specialty catalog, curriculum, firmware, OSATS dashboard,
hash-chained log) plus the v1.1 upgrades (graded learner submissions, regression flags, chaos runs).

## Contents

| File | What it is |
| --- | --- |
| `simulator_suite.py` | Five deterministic simulators: Pre-Op Gate, Procedure Ledger, Telemetry Frame Parser, Watchdog Failover, Cognitive Load Shedder. Python 3.9+, standard library only |
| `rubric_telemetry_schema.json` | Universal gate mappings and OSATS grading schema (7 domains, pass at 28/35) |
| `procedure_catalog.json` | 11 modules across 10 specialties, each mapped to a gate |
| `curriculum_6week_osats.md` | 6-week OSATS-aligned progression |
| `bom_high_end_full.md` | High-end multi-specialty bill of materials (`bom_tiers_v1.md` keeps the solo-bench vs. lab tiers) |
| `drills/lap_intracorporeal_knot_v1.json` | The v1 laparoscopic knot drill rubric |
| `firmware/hx711_telemetry_node.ino` | ESP32 + HX711 load-cell node sending `0xAA` frames (force reading is still a stub) |
| `dashboard/osats_debrief.html` | Offline OSATS debrief; also live at bluebackgaming.com/osats |
| `submissions/` | One passing and one failing example learner file |
| `test_simulator_suite.py` | 9 tests |

## Run

```sh
python simulator_suite.py                        # all five simulators, seed 2026
python simulator_suite.py --submit my_code.py    # grade learner files: pass/fail + SHA-256 (parsed, never run)
python simulator_suite.py --fuzz 100             # procedure ledger, watchdog, load shedder across 100 seeds
python simulator_suite.py --verify               # check the results log has not been altered
python -m unittest test_simulator_suite
```

Every run is logged to `sim_results.sqlite` (WAL) unless you pass `--no-db`. Each row carries
the hash of the row before it, so `--verify` catches any edited or deleted record. A result that
fails after passing last time prints `REGRESSION`; a changed state hash prints `CHANGED`.

Learner files are parsed, never executed: 60-line functions, 2+ assertions each, no recursion,
no `while True`. `.py`, UTF-8, 256 KB or less.

Note: the watchdog's clock skew (±15 ms) never reaches its 50 ms limit, so chaos runs don't vary it.
Widen the skew to stress it.
