# Surgical Sim Kit v1: learning simulator suite

Part of Blueback Institute / Blueback University. Simulation and education only.

## Files

| File | What it is |
| --- | --- |
| `simulator_suite.py` | The five deterministic simulators, plus student submissions, SQLite logging and chaos runs |
| `rubric_telemetry_schema.json` | The laparoscopic intracorporeal knot drill (LAP_INTRACORPOREAL_KNOT_V1): five gates mapped to the simulators, OSATS scoring |
| `bom_tiers.md` | Bill of materials: solo bench kit vs. institutional sim lab |
| `submissions/` | One passing and one failing example learner file |
| `test_simulator_suite.py` | 8 tests |

The 6-week OSATS curriculum file was cut off in the upload and is not included yet.

## Run

```sh
python simulator_suite.py                         # all five simulators at seed 2026
python simulator_suite.py --submit my_code.py     # grade learner files: pass/fail + SHA-256 of the file
python simulator_suite.py --fuzz 100              # ledger, watchdog, load shedder across 100 seeds
python -m unittest test_simulator_suite           # tests
```

Every run is logged to `sim_results.sqlite` (WAL mode) unless you pass `--no-db`.
A run that fails something it passed last time, for the same simulator, seed
and file, prints `REGRESSION`; a changed state hash prints `CHANGED`.
The exit code is 0 only when everything passes.

## Rules for submissions

Learner files are **parsed, never run**. The gate reads the code with Python's
parser and checks: functions of 60 lines or fewer, at least 2 assertions per
function, no recursion, no `while True` loops. Files must be `.py`, UTF-8,
256 KB or less. The SHA-256 printed with each result proves exactly which file
was graded.
