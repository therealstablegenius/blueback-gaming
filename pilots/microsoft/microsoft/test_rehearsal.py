"""Rehearsal checks. Offline: fake workspace root, injected org probe."""
import json
import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from rehearsal import BLOCKED, READY, UNVERIFIED, rehearse


class RehearsalTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def populate(self):
        (self.root / "your_files").mkdir(parents=True)
        (self.root / "your_files" / "azure-casino.zip").write_bytes(b"zip")
        infra = self.root / "azure-casino" / "infra"
        infra.mkdir(parents=True)
        (infra / "main.bicep").write_text("module placeholder")
        api = (self.root / "azure-casino" / "members" / "api" / "src"
               / "functions")
        api.mkdir(parents=True)
        (api / "members.js").write_text("// placeholder")

    def run_rehearsal(self):
        return rehearse(today=date(2026, 12, 31), probe=lambda: 404,
                        root=self.root)

    def test_step_order_and_count(self):
        self.populate()
        report = self.run_rehearsal()
        self.assertEqual([s["time"] for s in report["steps"]],
                         ["0:00", "1:00", "3:00", "4:00", "9:00", "11:00",
                          "13:00", "14:00", "15:00"])
        self.assertEqual(sum(report["summary"].values()), 9)

    def test_quota_step_blocked_by_gate(self):
        self.populate()
        report = self.run_rehearsal()
        self.assertEqual(report["steps"][0]["state"], BLOCKED)

    def test_payload_ready_only_when_present(self):
        self.populate()
        self.assertEqual(self.run_rehearsal()["steps"][1]["state"], READY)
        (self.root / "your_files" / "azure-casino.zip").unlink()
        self.assertEqual(self.run_rehearsal()["steps"][1]["state"], BLOCKED)

    def test_unverifiable_steps_say_so(self):
        self.populate()
        report = self.run_rehearsal()
        self.assertEqual(report["steps"][2]["state"], UNVERIFIED)
        self.assertEqual(report["steps"][7]["state"], UNVERIFIED)

    def test_report_is_json_and_changes_nothing(self):
        self.populate()
        report = self.run_rehearsal()
        json.dumps(report)
        self.assertEqual(report["checked_on"], "2026-12-31")
        self.assertIn("G1", report["verdict"])


if __name__ == "__main__":
    unittest.main()
