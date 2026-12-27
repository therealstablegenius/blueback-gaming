"""Offline fictional EMS exercises. Never a real dispatch or production build stub."""

from dataclasses import dataclass, field, replace
from enum import Enum
import re
from typing import Callable, Dict, List, Optional


class ModuleStatus(str, Enum):
    ACTIVE = "active"
    DEFERRED = "deferred"


@dataclass(frozen=True)
class BuildTriageEntry:
    module: str
    status: ModuleStatus
    reason: str
    ticket: Optional[str] = None


@dataclass(frozen=True)
class EmsIncident:
    incident_id: str
    priority: int
    location: str
    status: str = "QUEUED"
    assigned_unit: Optional[str] = None
    source: str = field(default="SIM", init=False)
    asset: str = field(default="ambulance", init=False)


@dataclass
class EmsDispatchState:
    units: Dict[str, str] = field(default_factory=dict)
    incidents: Dict[str, EmsIncident] = field(default_factory=dict)
    deferred_modules: List[BuildTriageEntry] = field(default_factory=list)


class DeferredModuleError(RuntimeError):
    """A local exercise attempted to invoke a deferred module."""


def make_deferred_stub(module_name: str, ticket: str = "UNTRACKED") -> Callable[..., None]:
    def _stub(*_args, **_kwargs) -> None:
        raise DeferredModuleError(
            f"Module '{module_name}' is outside EMS exercise scope (ticket: {ticket})."
        )
    return _stub


_DEFERRED = (
    BuildTriageEntry("aerospace_engine", ModuleStatus.DEFERRED,
                     "Duplicate wx declaration; separate full-build repair needed", "#267"),
    BuildTriageEntry("court", ModuleStatus.DEFERRED,
                     "Missing court-cases.js and court-people.js build imports", "#267"),
    BuildTriageEntry("airport_scenario", ModuleStatus.DEFERRED,
                     "Missing kmkc-scenarios.js build import", "#267"),
    BuildTriageEntry("vehicle_simulation", ModuleStatus.DEFERRED,
                     "Missing simkit-dynamics.js build import", "#267"),
)
_ID = re.compile(r"[A-Z][A-Z0-9_-]{0,39}")
_SECTOR = re.compile(r"Sector [A-Z]")
_UNIT_STATES = {"available", "en_route", "off_duty"}
_INCIDENT_STATES = {"QUEUED", "ASSIGNED_SIM", "COMPLETE_SIM"}


def _validate_id(value: str) -> None:
    if not isinstance(value, str) or not _ID.fullmatch(value):
        raise ValueError("Use a fictional identifier (e.g. ALS-1 or INC-104)")


def _validate_incident(incident: EmsIncident) -> None:
    _validate_id(incident.incident_id)
    if type(incident.priority) is not int or not 1 <= incident.priority <= 5:
        raise ValueError("Exercise priority must be an integer between 1 and 5")
    if not isinstance(incident.location, str) or not _SECTOR.fullmatch(incident.location):
        raise ValueError("Only fictional sectors A-Z are allowed; no addresses or GPS")
    if incident.status not in _INCIDENT_STATES or incident.source != "SIM" or incident.asset != "ambulance":
        raise ValueError("Invalid fictional exercise state")
    if incident.status == "QUEUED" and incident.assigned_unit is not None:
        raise ValueError("Queued exercise cannot have a unit")
    if incident.status != "QUEUED":
        _validate_id(incident.assigned_unit)


class EmsUpdateService:
    """One in-process simulation clock; no feeds, persistence, networking or actual dispatch."""

    def __init__(self, state: Optional[EmsDispatchState] = None) -> None:
        initial = state if state is not None else EmsDispatchState()
        self._units = dict(initial.units)
        self._incidents = dict(initial.incidents)
        # A restored snapshot cannot mark a known deferred module as active.
        self._validate_state()
        self.deferred_stubs = {
            entry.module: make_deferred_stub(entry.module, entry.ticket or "UNTRACKED")
            for entry in _DEFERRED
        }

    def _validate_state(self) -> None:
        for unit_id, status in self._units.items():
            _validate_id(unit_id)
            if status not in _UNIT_STATES:
                raise ValueError("Unknown fictional unit status")
        active = set()
        for key, incident in self._incidents.items():
            if not isinstance(incident, EmsIncident) or key != incident.incident_id:
                raise ValueError("Incident key does not match fixture")
            _validate_incident(incident)
            if incident.assigned_unit is not None and incident.assigned_unit not in self._units:
                raise ValueError("Incident refers to an unknown unit")
            if incident.status == "ASSIGNED_SIM":
                if incident.assigned_unit in active or self._units[incident.assigned_unit] != "en_route":
                    raise ValueError("Conflicting active assignment")
                active.add(incident.assigned_unit)
        if active != {unit for unit, status in self._units.items() if status == "en_route"}:
            raise ValueError("Assigned incidents and en-route units must agree")

    @property
    def state(self) -> EmsDispatchState:
        """Return an independent snapshot; mutating it cannot change the service."""
        return EmsDispatchState(dict(self._units), dict(self._incidents), list(_DEFERRED))

    def register_unit(self, unit_id: str, status: str = "available") -> None:
        _validate_id(unit_id)
        if unit_id in self._units:
            raise ValueError(f"Duplicate SIM unit: {unit_id}")
        if status not in {"available", "off_duty"}:
            raise ValueError("Register an available or off-duty fictional unit")
        self._units[unit_id] = status

    def create_incident(self, incident_id: str, priority: int, location: str) -> EmsIncident:
        incident = EmsIncident(incident_id, priority, location)
        _validate_incident(incident)
        if incident_id in self._incidents:
            raise ValueError(f"Duplicate SIM incident: {incident_id}")
        self._incidents[incident_id] = incident
        return incident

    def dispatch(self, incident_id: str, unit_id: str) -> EmsIncident:
        """Assign only a registered, available fictional ambulance to a queued exercise."""
        incident = self._incident(incident_id)
        if incident.status != "QUEUED":
            raise ValueError("Only QUEUED exercises can be assigned")
        if self._units.get(unit_id) != "available":
            raise ValueError(f"SIM unit '{unit_id}' is not available")
        assigned = replace(incident, status="ASSIGNED_SIM", assigned_unit=unit_id)
        self._incidents[incident_id] = assigned
        self._units[unit_id] = "en_route"
        return assigned

    def _incident(self, incident_id: str) -> EmsIncident:
        if incident_id not in self._incidents:
            raise KeyError(f"Unknown SIM incident: {incident_id}")
        return self._incidents[incident_id]

    def complete(self, incident_id: str) -> EmsIncident:
        incident = self._incident(incident_id)
        if incident.status != "ASSIGNED_SIM":
            raise ValueError("Only ASSIGNED_SIM exercises can be completed")
        completed = replace(incident, status="COMPLETE_SIM")
        self._incidents[incident_id] = completed
        self._units[incident.assigned_unit] = "available"
        return completed

    def clear_completed(self) -> int:
        ids = [key for key, incident in self._incidents.items()
               if incident.status == "COMPLETE_SIM"]
        for key in ids:
            del self._incidents[key]
        return len(ids)

    def advance(self) -> Optional[EmsIncident]:
        """One deterministic fictional queue transition; 1 is highest exercise priority."""
        for incident in self._incidents.values():
            if incident.status == "ASSIGNED_SIM":
                return self.complete(incident.incident_id)
        queued = sorted(
            (i for i in self._incidents.values() if i.status == "QUEUED"),
            key=lambda i: i.priority,  # Stable sort preserves insertion order on ties.
        )
        available = sorted(unit for unit, status in self._units.items() if status == "available")
        if not queued or not available:
            return None
        return self.dispatch(queued[0].incident_id, available[0])

    def triage_report(self) -> List[Dict[str, str]]:
        return [
            {"module": entry.module, "status": entry.status.value,
             "reason": entry.reason, "ticket": entry.ticket or ""}
            for entry in _DEFERRED
        ]


if __name__ == "__main__":
    ems = EmsUpdateService()
    ems.register_unit("ALS-1")
    inc = ems.create_incident("INC-104", priority=1, location="Sector B")
    print("Fictional assigned:", ems.dispatch(inc.incident_id, "ALS-1"))
    print("Fictional completed:", ems.complete(inc.incident_id))
    print("Cleared:", ems.clear_completed())
    print("Deferred:", ems.triage_report())
    print("Full release gates: NOT RUN by this exercise harness")
