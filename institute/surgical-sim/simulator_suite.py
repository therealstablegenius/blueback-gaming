"""Mil-spec learning simulator suite (Blueback Institute surgical sim kit v1).

Five deterministic simulators, plus:
  * student submissions: learners hand in .py files; Simulator 1 checks them
    with Python's parser only (the code is never run) and returns pass/fail
    with a SHA-256 of the exact file;
  * SQLite logging: every SimResult is stored in a WAL-mode table so changes
    between runs (regressions) show up;
  * chaos runs: the ledger, watchdog and load shedder are fuzzed across many
    seeds to test different event orderings.

Usage:
  python simulator_suite.py                          # the five simulators, seed 2026
  python simulator_suite.py --submit a.py b.py       # grade student files
  python simulator_suite.py --fuzz 100               # 100 seeds through the chaos sims
  python simulator_suite.py --db results.sqlite ...  # log every result (default sim_results.sqlite)
  python simulator_suite.py --no-db ...              # log nothing
"""
import argparse
import ast
import hashlib
import json
import random
import sqlite3
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

SUITE_VERSION = "1.1.0"
MAX_SUBMISSION_BYTES = 256 * 1024


@dataclass
class SimResult:
    name: str
    passed: bool
    state_hash: str
    metrics: Dict[str, Any] = field(default_factory=dict)
    violations: List[str] = field(default_factory=list)
    seed: Optional[int] = None
    submission_sha256: Optional[str] = None


def hash_state(obj: Any) -> str:
    payload = json.dumps(obj, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()[:16]


# ---------------------------------------------------------------------------
# Results store: SQLite in WAL mode, one row per SimResult
# ---------------------------------------------------------------------------
class ResultStore:
    def __init__(self, path: str):
        self.db = sqlite3.connect(path)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("PRAGMA busy_timeout=5000")
        self.db.execute(
            """CREATE TABLE IF NOT EXISTS sim_results (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 run_id TEXT NOT NULL,
                 run_at INTEGER NOT NULL,
                 suite_version TEXT NOT NULL,
                 name TEXT NOT NULL,
                 seed INTEGER,
                 passed INTEGER NOT NULL,
                 state_hash TEXT NOT NULL,
                 metrics TEXT NOT NULL,
                 violations TEXT NOT NULL,
                 submission_sha256 TEXT
               )"""
        )
        self.db.execute("CREATE INDEX IF NOT EXISTS sim_results_key ON sim_results(name, seed, submission_sha256, id)")
        self.db.commit()

    def previous(self, r: SimResult) -> Optional[Tuple[int, str]]:
        row = self.db.execute(
            """SELECT passed, state_hash FROM sim_results
               WHERE name=? AND seed IS ? AND submission_sha256 IS ?
               ORDER BY id DESC LIMIT 1""",
            (r.name, r.seed, r.submission_sha256),
        ).fetchone()
        return (row[0], row[1]) if row else None

    def save(self, run_id: str, results: List[SimResult]) -> List[str]:
        """Store results; return regressions against the last stored run."""
        notes: List[str] = []
        now = int(time.time())
        for r in results:
            prev = self.previous(r)
            if prev is not None:
                if prev[0] == 1 and not r.passed:
                    notes.append(f"REGRESSION: {r.name} (seed {r.seed}) passed last run, fails now")
                elif prev[1] != r.state_hash:
                    notes.append(f"CHANGED: {r.name} (seed {r.seed}) state hash {prev[1]} -> {r.state_hash}")
            self.db.execute(
                """INSERT INTO sim_results(run_id, run_at, suite_version, name, seed, passed, state_hash,
                                           metrics, violations, submission_sha256)
                   VALUES(?,?,?,?,?,?,?,?,?,?)""",
                (run_id, now, SUITE_VERSION, r.name, r.seed, int(r.passed), r.state_hash,
                 json.dumps(r.metrics, sort_keys=True), json.dumps(r.violations), r.submission_sha256),
            )
        self.db.commit()
        return notes

    def close(self) -> None:
        self.db.close()


# ---------------------------------------------------------------------------
# Framework
# ---------------------------------------------------------------------------
class SimulatorFramework:
    def __init__(self, seed: int = 42):
        self.seed = seed
        self.results: List[SimResult] = []

    def run(self, name: str, fn: Callable[[random.Random], SimResult]) -> SimResult:
        rng = random.Random(self.seed)
        res = fn(rng)
        res.seed = self.seed
        self.results.append(res)
        return res

    def report(self, title: str = "MIL-SPEC LEARNING SIMULATOR SUITE — EXECUTION REPORT") -> None:
        print("=" * 68)
        print(title)
        print("=" * 68)
        for r in self.results:
            status = "PASS" if r.passed else "FAIL"
            print(f"[{status}] {r.name:<38} | Hash: {r.state_hash}")
            if r.submission_sha256:
                print(f"       File SHA-256: {r.submission_sha256}")
            if r.metrics:
                print(f"       Metrics   : {r.metrics}")
            for v in r.violations:
                print(f"       Violation : {v}")
        print("=" * 68)


# ---------------------------------------------------------------------------
# Simulator 1: Power-of-10 static gate, now on any source text
# ---------------------------------------------------------------------------
EXAMPLE_CODE = """
def safe_sum(values):
    assert isinstance(values, list), "values must be a list"
    assert len(values) <= 1024, "bounded input exceeded"
    total = 0
    for v in values:
        total += v
    return total
"""


def power_of_10_check(source: str, name: str = "1. Power-of-10 AST Gate") -> SimResult:
    """Static checks only. The source is parsed, never executed."""
    violations: List[str] = []
    try:
        tree = ast.parse(source)
    except SyntaxError as e:
        violations.append(f"Syntax error at line {e.lineno}: {e.msg}")
        state = {"violations": violations, "ast_nodes": 0}
        return SimResult(name, False, hash_state(state), state, violations)

    max_func_lines = 60
    functions = 0
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            functions += 1
            func_len = (node.end_lineno or node.lineno) - node.lineno + 1
            if func_len > max_func_lines:
                violations.append(f"Function '{node.name}' exceeds {max_func_lines} lines ({func_len})")
            asserts = sum(1 for n in ast.walk(node) if isinstance(n, ast.Assert))
            if asserts < 2:
                violations.append(f"Function '{node.name}' has {asserts} assertions (min 2)")
            calls = [n.func.id for n in ast.walk(node) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)]
            if node.name in calls:
                violations.append(f"Recursion detected in '{node.name}'")
        if isinstance(node, ast.While):
            if isinstance(node.test, ast.Constant) and bool(node.test.value) is True:
                violations.append(f"Unbounded 'while {node.test.value!r}' loop detected (line {node.lineno})")
    if functions == 0:
        violations.append("No functions found to check")

    state = {"violations": violations, "ast_nodes": len(list(ast.walk(tree))), "functions": functions}
    return SimResult(name, len(violations) == 0, hash_state(state), state, violations)


def sim_power_of_10_gate(_rng: random.Random) -> SimResult:
    return power_of_10_check(EXAMPLE_CODE)


def load_submission(path: str) -> Tuple[str, str]:
    """Read a learner's .py file. Returns (source, sha256 of the exact bytes)."""
    p = Path(path)
    if p.suffix != ".py":
        raise ValueError(f"{p.name}: submissions must be .py files")
    data = p.read_bytes()
    if len(data) > MAX_SUBMISSION_BYTES:
        raise ValueError(f"{p.name}: file is larger than {MAX_SUBMISSION_BYTES // 1024} KB")
    return data.decode("utf-8"), hashlib.sha256(data).hexdigest()


def grade_submission(path: str) -> SimResult:
    name = f"1. Power-of-10 AST Gate [{Path(path).name}]"
    try:
        source, digest = load_submission(path)
    except (OSError, UnicodeDecodeError, ValueError) as e:
        violations = [str(e)]
        return SimResult(name, False, hash_state({"error": str(e)}), {}, violations)
    res = power_of_10_check(source, name)
    res.submission_sha256 = digest
    return res


# ---------------------------------------------------------------------------
# Simulators 2-5 (unchanged logic)
# ---------------------------------------------------------------------------
def sim_idempotent_ledger(rng: random.Random) -> SimResult:
    events = [{"tx_id": f"TX-{i:03d}", "amount_micro": (i + 1) * 1000} for i in range(10)]
    network_stream = events + rng.sample(events, 5)
    rng.shuffle(network_stream)

    seen_ids = set()
    chain_hash = "GENESIS"
    ledger: List[Dict[str, Any]] = []
    duplicates_blocked = 0

    for ev in network_stream:
        if ev["tx_id"] in seen_ids:
            duplicates_blocked += 1
            continue
        seen_ids.add(ev["tx_id"])
        prev = chain_hash
        chain_hash = hashlib.sha256(f"{prev}|{ev['tx_id']}|{ev['amount_micro']}".encode()).hexdigest()[:16]
        ledger.append({"tx_id": ev["tx_id"], "amount_micro": ev["amount_micro"], "prev": prev, "hash": chain_hash})

    expected_total = sum(e["amount_micro"] for e in events)
    actual_total = sum(e["amount_micro"] for e in ledger)
    violations = []
    if actual_total != expected_total:
        violations.append(f"Total mismatch: expected {expected_total}, got {actual_total}")
    if len(ledger) != len(events):
        violations.append(f"Cardinality mismatch: expected {len(events)}, got {len(ledger)}")
    # The chain must verify end to end.
    check = "GENESIS"
    for row in ledger:
        if row["prev"] != check:
            violations.append(f"Chain break at {row['tx_id']}")
        check = hashlib.sha256(f"{check}|{row['tx_id']}|{row['amount_micro']}".encode()).hexdigest()[:16]

    metrics = {"accepted": len(ledger), "duplicates_blocked": duplicates_blocked, "total_micro": actual_total}
    return SimResult("2. Idempotent Ledger Guard", len(violations) == 0, hash_state(ledger), metrics, violations)


def _encode_frame(payload: bytes) -> bytes:
    assert len(payload) <= 64, "Frame exceeds MTU"
    checksum = sum(payload) % 256
    return bytes([0xAA, len(payload)]) + payload + bytes([checksum])


def _parse_frame(raw: bytes) -> Tuple[bool, Optional[bytes], str]:
    if len(raw) < 3:
        return False, None, "TRUNCATED_HEADER"
    if raw[0] != 0xAA:
        return False, None, "BAD_SYNC_BYTE"
    length = raw[1]
    if length > 64:
        return False, None, "OVERSIZED_PAYLOAD"
    if len(raw) != length + 3:
        return False, None, "LENGTH_MISMATCH"
    payload = raw[2: 2 + length]
    if (sum(payload) % 256) != raw[-1]:
        return False, None, "CHECKSUM_FAIL"
    return True, payload, "OK"


def sim_packet_parser(_rng: random.Random) -> SimResult:
    valid_frame = _encode_frame(b"TELEMETRY:OK")
    corrupt_frame = valid_frame[:-1] + bytes([(valid_frame[-1] ^ 0xFF)])
    test_cases = [
        ("valid", valid_frame, True),
        ("empty", b"", False),
        ("bad_sync", b"\x00\x02hi\x00", False),
        ("truncated", valid_frame[:-2], False),
        ("bad_checksum", corrupt_frame, False),
        ("oversized", bytes([0xAA, 128]) + b"X" * 128 + b"\x00", False),
    ]
    violations = []
    outcomes = {}
    for label, frame, expect_ok in test_cases:
        ok, _payload, reason = _parse_frame(frame)
        outcomes[label] = reason
        if ok != expect_ok:
            violations.append(f"Case '{label}' expected ok={expect_ok}, got ok={ok} ({reason})")
    return SimResult("3. Hardened Frame Parser", len(violations) == 0, hash_state(outcomes), outcomes, violations)


def sim_watchdog_failover(rng: random.Random) -> SimResult:
    max_missed_ticks = 3
    missed_primary = 0
    active_node = "PRIMARY"
    failover_tick: Optional[int] = None
    history = []
    for tick in range(1, 13):
        primary_alive = not (4 <= tick <= 8)
        clock_skew_ms = rng.randint(-15, 15)
        if primary_alive and abs(clock_skew_ms) <= 50:
            missed_primary = 0
        else:
            missed_primary += 1
        if missed_primary >= max_missed_ticks and active_node == "PRIMARY":
            active_node = "STANDBY"
            failover_tick = tick
        history.append((tick, primary_alive, active_node))
    violations = []
    if active_node != "STANDBY":
        violations.append("Watchdog failed to promote STANDBY during outage")
    if failover_tick is not None and failover_tick > 6:
        violations.append(f"Failover exceeded bounded latency (tick {failover_tick} > 6)")
    metrics = {"final_active": active_node, "failover_tick": failover_tick}
    return SimResult("4. Watchdog Bounded Failover", len(violations) == 0, hash_state(history), metrics, violations)


def sim_load_shedder(rng: random.Random) -> SimResult:
    capacity = 60
    used = 0
    accepted = {"CRITICAL": 0, "STANDARD": 0, "TELEMETRY": 0}
    shed = {"CRITICAL": 0, "STANDARD": 0, "TELEMETRY": 0}
    requests = [("CRITICAL", 1)] * 20 + [("STANDARD", 1)] * 40 + [("TELEMETRY", 1)] * 40
    rng.shuffle(requests)
    critical_reserve = 25
    for prio, cost in requests:
        if prio == "CRITICAL":
            limit = capacity
        elif prio == "STANDARD":
            limit = capacity - critical_reserve
        else:
            limit = int(capacity * 0.5)
        if used + cost <= limit:
            used += cost
            accepted[prio] += 1
        else:
            shed[prio] += 1
    violations = []
    if shed["CRITICAL"] > 0:
        violations.append(f"Critical traffic was shed ({shed['CRITICAL']} dropped)")
    if used > capacity:
        violations.append(f"Capacity ceiling breached ({used} > {capacity})")
    metrics = {"used": used, "capacity": capacity, "accepted": accepted, "shed": shed}
    return SimResult("5. Graceful Load Shedder", len(violations) == 0, hash_state(metrics), metrics, violations)


SUITE = [
    ("1. Power-of-10 AST Gate", sim_power_of_10_gate),
    ("2. Idempotent Ledger Guard", sim_idempotent_ledger),
    ("3. Hardened Frame Parser", sim_packet_parser),
    ("4. Watchdog Bounded Failover", sim_watchdog_failover),
    ("5. Graceful Load Shedder", sim_load_shedder),
]
CHAOS = [s for s in SUITE if s[0][0] in "245"]


def run_suite(seed: int = 2026) -> SimulatorFramework:
    fw = SimulatorFramework(seed=seed)
    for name, fn in SUITE:
        fw.run(name, fn)
    return fw


def fuzz(runs: int, base_seed: int = 2026) -> Tuple[List[SimResult], Dict[str, Dict[str, Any]]]:
    """Run the chaos simulators across `runs` seeds; summarize per simulator."""
    results: List[SimResult] = []
    summary: Dict[str, Dict[str, Any]] = {}
    for i in range(runs):
        fw = SimulatorFramework(seed=base_seed + i)
        for name, fn in CHAOS:
            r = fw.run(name, fn)
            results.append(r)
            s = summary.setdefault(name, {"runs": 0, "passed": 0, "failed_seeds": [], "distinct_states": set()})
            s["runs"] += 1
            s["passed"] += int(r.passed)
            s["distinct_states"].add(r.state_hash)
            if not r.passed:
                s["failed_seeds"].append(r.seed)
    for s in summary.values():
        s["distinct_states"] = len(s["distinct_states"])
    return results, summary


def main(argv: Optional[List[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Mil-spec learning simulator suite")
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--submit", nargs="+", metavar="FILE.py", help="grade learner .py files (parsed, never run)")
    ap.add_argument("--fuzz", type=int, metavar="N", help="run the ledger, watchdog and load shedder across N seeds")
    ap.add_argument("--db", default="sim_results.sqlite", help="SQLite results file (WAL mode)")
    ap.add_argument("--no-db", action="store_true", help="do not log results")
    args = ap.parse_args(argv)

    run_id = hashlib.sha256(f"{time.time_ns()}".encode()).hexdigest()[:12]
    store = None if args.no_db else ResultStore(args.db)
    all_results: List[SimResult] = []
    ok = True

    if args.submit:
        fw = SimulatorFramework(seed=args.seed)
        for path in args.submit:
            fw.results.append(grade_submission(path))
        fw.report("STUDENT SUBMISSIONS — POWER-OF-10 GATE (parsed only, never executed)")
        all_results += fw.results
    elif args.fuzz:
        results, summary = fuzz(args.fuzz, args.seed)
        print("=" * 68)
        print(f"CHAOS RUN — {args.fuzz} seeds from {args.seed}")
        print("=" * 68)
        for name, s in summary.items():
            status = "PASS" if s["passed"] == s["runs"] else "FAIL"
            print(f"[{status}] {name:<38} | {s['passed']}/{s['runs']} passed, {s['distinct_states']} distinct orderings")
            if s["failed_seeds"]:
                print(f"       Failed seeds: {s['failed_seeds'][:20]}")
        print("=" * 68)
        all_results += results
    else:
        fw = run_suite(args.seed)
        fw.report()
        all_results += fw.results

    ok = all(r.passed for r in all_results)
    if store:
        notes = store.save(run_id, all_results)
        for n in notes:
            print(n)
        print(f"Logged {len(all_results)} results to {args.db} (run {run_id})")
        store.close()
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
