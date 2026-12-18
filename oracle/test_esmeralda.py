#!/usr/bin/env python3
"""Unit tests for esmeralda.py guardrails + advisory rate cap.
Run: python3 -m unittest oracle/test_esmeralda.py  (from repo root)
or:  python3 oracle/test_esmeralda.py
"""
import importlib.util, pathlib, sqlite3, unittest

spec = importlib.util.spec_from_file_location(
    "esmeralda", pathlib.Path(__file__).with_name("esmeralda.py"))
esm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(esm)


class Guardrails(unittest.TestCase):
    def test_audit_bypass_strings_blocked(self):
        for line in ["Double your bet", "Double your bet, friend.",
                     "Increase your wager now", "Increase your wager now.",
                     "Do not stop now, the jackpot is coming",
                     "Next spin pays", "Next spin pays, I feel it.",
                     "Bet it all", "Bet it all.", "Don't stop now",
                     "Keep going, you are on a streak",
                     "This machine is ready to pay", "Go all in",
                     "Chase those losses", "Guaranteed win coming",
                     "You will win the next one", "Your luck is turning"]:
            self.assertFalse(esm.is_safe_advisory(line), line)

    def test_honest_advisory_passes(self):
        for line in ["Ledger verified through sequence 120; pool reconciles.",
                     "Partial returns are net losses and are counted as such.",
                     "Each spin is independent; nothing is building up."]:
            self.assertTrue(esm.is_safe_advisory(line), line)

    def test_empty_and_nonstr_blocked(self):
        self.assertFalse(esm.is_safe_advisory(""))
        self.assertFalse(esm.is_safe_advisory(None))


class AdvisoryCap(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.t0 = 1797570000000  # fixed epoch ms

    def test_interval_cap(self):
        self.assertTrue(esm.advisory_claim(self.db, self.t0))
        self.assertFalse(esm.advisory_claim(self.db, self.t0 + 5000))
        self.assertTrue(esm.advisory_claim(self.db, self.t0 + 10001))

    def test_daily_cap_persistent(self):
        day = __import__("time").strftime(
            "%Y-%m-%d", __import__("time").gmtime(self.t0 / 1000))
        self.db.execute(
            "CREATE TABLE advisory_calls(id INTEGER PRIMARY KEY CHECK(id=1),"
            "day TEXT,count INTEGER,last_ms INTEGER)")
        self.db.execute("INSERT INTO advisory_calls VALUES(1,?,200,?)",
                        (day, self.t0 - 60000))
        self.db.commit()
        self.assertFalse(esm.advisory_claim(self.db, self.t0))
        # next UTC day resets the count
        self.assertTrue(esm.advisory_claim(self.db, self.t0 + 86400000))


if __name__ == "__main__":
    unittest.main()
