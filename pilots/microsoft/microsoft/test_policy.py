"""Offline decisions and source checks for the subscription blueprint."""
import unittest
from policy import BLUEPRINT, read_inventory, review
from preflight import ROOT, check_foundation


class PolicyTest(unittest.TestCase):
    def setUp(self):
        self.rows = read_inventory()

    def test_current_policy(self):
        result = review(self.rows)
        self.assertEqual(result["decision"], "OFFLINE_REVIEW_ONLY")
        self.assertEqual(result["unverified_services"], 20)
        self.assertEqual(tuple(result["unverified_by_row"]), BLUEPRINT)
        self.assertEqual(result["budget_limit_cents"], 0)
        self.assertFalse(result["cloud_integration_authorized"])
        self.assertFalse(result["spending_authorized"])

    def test_offline_even_after_manual_verification(self):
        for verified in (0, 19, 20):
            rows = [{**r, "Access": "Verified" if i < verified else "Unverified"}
                    for i, r in enumerate(self.rows)]
            for cents, cloud in [(0, True), (1, False), (100, True)]:
                with self.subTest(verified=verified, cents=cents, cloud=cloud):
                    result = review(rows, cents, cloud)
                    self.assertEqual(result["decision"], "DENIED")
                    self.assertFalse(result["cloud_integration_authorized"])
                    self.assertFalse(result["spending_authorized"])
                    self.assertEqual(result["unverified_services"], 20-verified)
                    self.assertEqual(result["all_access_marked_verified"], verified == 20)

    def test_invalid_inputs(self):
        for cents in (True, -1, 0.1, None, "0"):
            with self.assertRaises(ValueError):
                review(self.rows, cents)
        for rows in ([], self.rows[:-1], self.rows + self.rows[:1],
                     [{**self.rows[0], "blueprintRow": "School"}] + self.rows[1:],
                     [{**self.rows[0], "Access": ""}] + self.rows[1:]):
            with self.assertRaises(ValueError):
                review(rows)

    def test_blueprint_guards(self):
        source = (ROOT / "blueprint.bicep").read_text(encoding="utf-8")
        check_foundation(source)
        for old, new in [("enablePilot bool = false", "enablePilot bool = true"),
                         ("enableReviewedStorage bool = false", "enableReviewedStorage bool = true"),
                         ("'School'", "'Registrar'"), ("'Operations'", "'Unknown'"),
                         ("blueprintRow: row", "blueprintRow: 'School'"),
                         ("owner: 'Howard Rice'", "owner: 'Other'"),
                         ("environment: 'pilot'", "environment: 'live'"),
                         ("scope: groups[0]", "scope: groups[1]"),
                         ("enablePilot && enableReviewedStorage", "enablePilot")]:
            with self.subTest(old=old), self.assertRaises(ValueError):
                check_foundation(source.replace(old, new, 1))


if __name__ == "__main__":
    unittest.main()
