"""Synthetic regression fixtures only; no actual agency information."""
from dataclasses import FrozenInstanceError
import unittest
from ems_update_service import (EmsUpdateService, EmsDispatchState, EmsIncident,
                               BuildTriageEntry, ModuleStatus, DeferredModuleError)


class EmsExercisesTest(unittest.TestCase):
    def setUp(self):
        self.ems = EmsUpdateService()
        self.ems.register_unit("ALS-1")

    def test_lifecycle_and_reuse(self):
        call = self.ems.create_incident("INC-104", 1, "Sector B")
        self.assertEqual((call.status, call.source, call.asset), ("QUEUED", "SIM", "ambulance"))
        assigned = self.ems.dispatch(call.incident_id, "ALS-1")
        self.assertEqual(assigned.status, "ASSIGNED_SIM")
        self.assertEqual(self.ems.state.units["ALS-1"], "en_route")
        self.assertEqual(self.ems.complete(call.incident_id).status, "COMPLETE_SIM")
        self.assertEqual(self.ems.state.units["ALS-1"], "available")
        self.assertEqual(self.ems.clear_completed(), 1)
        self.assertEqual(self.ems.state.incidents, {})
        self.ems.create_incident("INC-105", 2, "Sector C")
        self.assertEqual(self.ems.advance().assigned_unit, "ALS-1")

    def test_double_assignment_blocked(self):
        self.ems.register_unit("ALS-2")
        self.ems.create_incident("INC-1", 1, "Sector A")
        self.ems.create_incident("INC-2", 2, "Sector B")
        self.ems.dispatch("INC-1", "ALS-1")
        with self.assertRaises(ValueError):
            self.ems.dispatch("INC-1", "ALS-2")
        with self.assertRaises(ValueError):
            self.ems.dispatch("INC-2", "ALS-1")
        self.assertEqual(self.ems.state.units["ALS-2"], "available")
        self.assertEqual(self.ems.state.incidents["INC-2"].status, "QUEUED")

    def test_invalid_transitions_and_missing_units(self):
        self.ems.create_incident("INC-1", 1, "Sector A")
        self.ems.register_unit("ALS-2", "off_duty")
        with self.assertRaises(KeyError):
            self.ems.dispatch("INC-99", "ALS-1")
        with self.assertRaises(ValueError):
            self.ems.complete("INC-1")
        for unit in ("ALS-99", "ALS-2"):
            with self.assertRaises(ValueError):
                self.ems.dispatch("INC-1", unit)
        self.ems.dispatch("INC-1", "ALS-1")
        self.ems.complete("INC-1")
        with self.assertRaises(ValueError):
            self.ems.dispatch("INC-1", "ALS-1")
        with self.assertRaises(ValueError):
            self.ems.complete("INC-1")

    def test_duplicate_ids_and_status_validation(self):
        for status in ("en_route", "unknown"):
            with self.assertRaises(ValueError):
                self.ems.register_unit("ALS-2", status)
        with self.assertRaises(ValueError):
            self.ems.register_unit("ALS-1")
        self.ems.create_incident("INC-1", 1, "Sector A")
        with self.assertRaises(ValueError):
            self.ems.create_incident("INC-1", 2, "Sector B")

    def test_reject_nonfictional_locations_and_bad_priorities(self):
        for location in ("123 Example Street", "39.1,-94.5", "Sector B, real address", ""):
            with self.assertRaises(ValueError):
                self.ems.create_incident("INC-1", 1, location)
        for priority in (0, 6, True, 1.5, "1"):
            with self.assertRaises(ValueError):
                self.ems.create_incident("INC-1", priority, "Sector A")
        self.assertEqual(self.ems.state.incidents, {})

    def test_deterministic_priority_and_fifo(self):
        for id, priority in (("INC-LOW", 5), ("INC-FIRST", 1), ("INC-SECOND", 1)):
            self.ems.create_incident(id, priority, "Sector A")
        self.assertEqual(self.ems.advance().incident_id, "INC-FIRST")
        self.assertEqual(self.ems.advance().status, "COMPLETE_SIM")
        self.assertEqual(self.ems.advance().incident_id, "INC-SECOND")
        self.ems.advance()
        self.assertEqual(self.ems.advance().incident_id, "INC-LOW")

    def test_unavailable_queue_remains_pending(self):
        ems = EmsUpdateService()
        ems.register_unit("ALS-1", "off_duty")
        ems.create_incident("INC-1", 1, "Sector B")
        self.assertIsNone(ems.advance())
        self.assertEqual(ems.state.incidents["INC-1"].status, "QUEUED")
        self.assertEqual(ems.clear_completed(), 0)

    def test_snapshot_immutable_and_restore(self):
        inc = self.ems.create_incident("INC-1", 1, "Sector A")
        with self.assertRaises(FrozenInstanceError):
            inc.status = "COMPLETE_SIM"
        snapshot = self.ems.state
        snapshot.units["ALS-1"] = "off_duty"
        snapshot.incidents.clear()
        self.assertEqual(self.ems.state.units["ALS-1"], "available")
        self.ems.advance()
        restored = EmsUpdateService(self.ems.state)
        self.assertEqual(restored.advance().status, "COMPLETE_SIM")
        self.assertEqual(restored.state.units["ALS-1"], "available")

    def test_inconsistent_restored_state_rejected(self):
        invalid = EmsDispatchState(units={"ALS-1": "en_route"})
        with self.assertRaises(ValueError):
            EmsUpdateService(invalid)
        duplicate = EmsDispatchState(
            units={"ALS-1": "en_route"},
            incidents={key: EmsIncident(key, 1, "Sector B", "ASSIGNED_SIM", "ALS-1")
                       for key in ("INC-1", "INC-2")})
        with self.assertRaises(ValueError):
            EmsUpdateService(duplicate)

    def test_deferred_modules_fail_closed(self):
        # A user-supplied snapshot cannot override the known deferred modules.
        ems = EmsUpdateService(EmsDispatchState(deferred_modules=[
            BuildTriageEntry("court", ModuleStatus.ACTIVE, "fixture override")]))
        self.assertEqual(len(ems.triage_report()), 4)
        for entry in ems.triage_report():
            self.assertEqual(entry["status"], "deferred")
            self.assertTrue(entry["ticket"])
            with self.assertRaises(DeferredModuleError):
                ems.deferred_stubs[entry["module"]]()


if __name__ == "__main__":
    unittest.main()
