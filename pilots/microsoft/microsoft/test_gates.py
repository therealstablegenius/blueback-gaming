"""Migration gates checks. Offline: the org probe is injected, never live."""
import unittest
from datetime import date
from preflight import check_gates


def gates_by_id(result):
    return {entry["gate"]: entry for entry in result["gates"]}


class GatesTest(unittest.TestCase):
    def test_org_not_found(self):
        result = check_gates(today=date(2026, 12, 31), probe=lambda: 404)
        self.assertEqual(result["checked_on"], "2026-12-31")
        self.assertEqual(gates_by_id(result)["G8"]["status"], "NOT_FOUND")

    def test_org_unreachable_is_unverified(self):
        result = check_gates(today=date(2026, 12, 31), probe=lambda: None)
        self.assertEqual(gates_by_id(result)["G8"]["status"], "UNVERIFIED")

    def test_org_responds(self):
        result = check_gates(today=date(2026, 12, 31), probe=lambda: 200)
        self.assertEqual(gates_by_id(result)["G8"]["status"], "RESPONDS")

    def test_sign_in_gates_never_claimed(self):
        result = check_gates(today=date(2026, 12, 31), probe=lambda: 404)
        gates = gates_by_id(result)
        self.assertEqual(gates["G1"]["status"], "UNVERIFIED")
        self.assertEqual(gates["G5"]["status"], "UNVERIFIED")

    def test_credit_days_remaining(self):
        credit = gates_by_id(check_gates(today=date(2026, 12, 31),
                                         probe=lambda: 404))["CREDIT"]
        self.assertEqual(credit["expires"], "2027-01-21")
        self.assertEqual(credit["days_remaining"], 21)
        on_the_day = gates_by_id(check_gates(today=date(2027, 1, 21),
                                             probe=lambda: 404))["CREDIT"]
        self.assertEqual(on_the_day["days_remaining"], 0)


if __name__ == "__main__":
    unittest.main()
