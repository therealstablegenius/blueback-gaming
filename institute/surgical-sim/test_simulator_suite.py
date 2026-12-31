import os, sqlite3, tempfile, unittest
from pathlib import Path
import simulator_suite as s

HERE = Path(__file__).parent


class Suite(unittest.TestCase):
    def test_all_five_pass_at_default_seed(self):
        fw = s.run_suite(2026)
        self.assertEqual([r.passed for r in fw.results], [True] * 5)

    def test_same_seed_same_hashes(self):
        a = [r.state_hash for r in s.run_suite(7).results]
        b = [r.state_hash for r in s.run_suite(7).results]
        self.assertEqual(a, b)

    def test_good_submission_passes_with_file_hash(self):
        r = s.grade_submission(str(HERE / "submissions/example_pass.py"))
        self.assertTrue(r.passed, r.violations)
        self.assertEqual(len(r.submission_sha256), 64)

    def test_bad_submission_names_every_rule(self):
        r = s.grade_submission(str(HERE / "submissions/example_fail.py"))
        self.assertFalse(r.passed)
        text = " ".join(r.violations)
        self.assertIn("Recursion", text)
        self.assertIn("Unbounded", text)
        self.assertIn("assertions", text)

    def test_submissions_are_never_executed(self):
        with tempfile.TemporaryDirectory() as d:
            marker = Path(d) / "ran.txt"
            p = Path(d) / "evil.py"
            p.write_text(f"open({str(marker)!r}, 'w').write('x')\n")
            s.grade_submission(str(p))
            self.assertFalse(marker.exists())

    def test_syntax_errors_and_wrong_types_fail_cleanly(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "broken.py"; p.write_text("def f(:\n")
            self.assertIn("Syntax error", s.grade_submission(str(p)).violations[0])
            t = Path(d) / "notes.txt"; t.write_text("hi")
            self.assertFalse(s.grade_submission(str(t)).passed)

    def test_results_logged_in_wal_and_regressions_flagged(self):
        with tempfile.TemporaryDirectory() as d:
            db = os.path.join(d, "r.sqlite")
            store = s.ResultStore(db)
            res = s.run_suite(1).results
            self.assertEqual(store.save("a", res), [])
            broken = [s.SimResult(r.name, False, "deadbeef", {}, ["forced"], r.seed) for r in res[:1]]
            notes = store.save("b", broken)
            self.assertTrue(notes and notes[0].startswith("REGRESSION"))
            store.close()
            con = sqlite3.connect(db)
            self.assertEqual(con.execute("PRAGMA journal_mode").fetchone()[0], "wal")
            self.assertEqual(con.execute("SELECT COUNT(*) FROM sim_results").fetchone()[0], 6)
            store = s.ResultStore(db)
            self.assertEqual(store.verify_chain(), [])
            con.execute("UPDATE sim_results SET passed=1 WHERE id=6"); con.commit()
            self.assertEqual(store.verify_chain(), ["6"], "tampering with a logged row breaks the chain")
            store.close()

    def test_fuzz_100_seeds(self):
        results, summary = s.fuzz(100, 2026)
        self.assertEqual(len(results), 300)
        for name, row in summary.items():
            self.assertEqual(row["runs"], 100, name)
            self.assertEqual(row["passed"], 100, (name, row["failed_seeds"]))
        self.assertGreater(summary["2. Idempotent Procedure Ledger"]["distinct_states"], 1)


if __name__ == "__main__":
    unittest.main()


class Catalog(unittest.TestCase):
    def test_every_catalog_module_maps_to_a_real_gate(self):
        import json
        gates = set(json.load(open(HERE / "rubric_telemetry_schema.json"))["universal_gates"])
        for m in json.load(open(HERE / "procedure_catalog.json"))["modules"]:
            self.assertIn(m["gate"], gates, m["id"])
