"""Local regression tests. No Azure SDK or tenant required."""
import csv
import unittest
from preflight import ROOT, check_files, check_inventory, check_template, plan, report


class OfflineTest(unittest.TestCase):
    def test_inventory_and_template(self):
        self.assertEqual(check_files(), 20)

    def test_tiers(self):
        for sockets, expected in [(0, 0), (1, 1), (800, 1), (801, 2), (1600, 2),
                                  (1601, 5), (4000, 5), (4001, 10), (8000, 10),
                                  (8001, 20), (10000, 20)]:
            with self.subTest(sockets=sockets):
                case = plan(sockets)
                self.assertEqual(case["tier_units"], expected)
                self.assertEqual(sum(case["unit_loads"]), sockets)
                self.assertLessEqual(case["peak_per_unit"], 800)
                self.assertEqual(case["headroom_to_target"], expected * 800 - sockets)
        self.assertEqual(plan(10000)["unit_loads"], [500] * 20)
        self.assertEqual(plan(10000)["minimum_units"], 13)

    def test_unsupported_values(self):
        for value in (-1, 10001, 10.5, True, "800"):
            with self.assertRaises(ValueError):
                plan(value)

    def test_static_guardrails(self):
        module = (ROOT / "storage.bicep").read_text(encoding="utf-8")
        for original, changed in [
                ("bool = false", "bool = true"),
                ("if (enablePilot)", "if (true)"),
                ("allowSharedKeyAccess: false", "allowSharedKeyAccess: true"),
                ("publicNetworkAccess: 'Disabled'", "publicNetworkAccess: 'Enabled'"),
                ("publicAccess: 'None'", "publicAccess: 'Blob'"),
                ("scope: reviewed", "scope: account"),
                ("roleDefinitionId: readerRole", "roleDefinitionId: otherRole"),
                ("tags: labels", "tags: {}"),
                ("blueprintRow: 'School'", "blueprintRow: 'Other'"),
                ("environment: 'pilot'", "environment: 'production'")]:
            with self.subTest(original=original), self.assertRaises(ValueError):
                check_template(module.replace(original, changed, 1))

    def test_inventory_tags(self):
        with (ROOT / "services.csv").open(encoding="utf-8-sig", newline="") as source:
            rows = list(csv.DictReader(source))
        for key in ("blueprintRow", "owner", "environment", "Pilot status"):
            with self.subTest(field=key), self.assertRaises(ValueError):
                check_inventory([{**rows[0], key: "invalid"}] + rows[1:])

    def test_report(self):
        output = report([24, 10000])
        self.assertEqual(output["new_cloud_spend_usd"], 0)
        self.assertEqual(output["assumptions"]["target_by_units"],
                         {1:800, 2:1600, 5:4000, 10:8000, 20:16000, 50:40000, 100:80000})


if __name__ == "__main__":
    unittest.main()
