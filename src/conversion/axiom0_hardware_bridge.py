import json
import threading
import time
import uuid
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional

from axiom0_fx_engine import ConstraintViolation, SCALE_MICRO
from axiom0_kiosk_engine import Axiom0BillChangerEngine


@dataclass(frozen=True)
class HardwareFrame:
    device_id: str
    protocol: str          # 'PULSE' | 'ID003' | 'CCNET' | 'CCTALK' | 'SIM'
    event_type: str        # 'PULSE' | 'ESCROW' | 'STACKED' | 'RETURNED' | 'JAM' | 'CASSETTE_FULL' | 'HEARTBEAT'
    event_seq: str
    bill_cents: int = 0
    pulse_weight_cents: int = 100
    user_id: str = "walkup"
    credit_asset: str = "USDC"
    fee_bps: int = 0
    timestamp: Optional[int] = None


@dataclass(frozen=True)
class ShiftReport:
    shift_id: str
    device_id: str
    operator_id: str
    closed_at: int
    ledger_healthy: bool
    chain_valid: bool
    stacked_bill_cents: int
    expected_cassette_usd_micro: int
    actual_cassette_usd_micro: int
    cassette_variance_micro: int
    expected_hopper_usd_micro: int
    actual_hopper_usd_micro: int
    hopper_variance_micro: int
    dispensed_usd_micro: int
    fee_revenue_usd_micro: int
    open_escrow_count: int
    notes: str = ""
    supervisor_id: str = ""


class BillAcceptorBridge:
    """
    Translates bill-acceptor hardware frames into deterministic Axiom0 calls.
    - Debounces & aggregates pulse trains inside a settle window.
    - Maps ESCROW / STACKED / RETURNED / JAM / CASSETTE_FULL to escrow_sessions.
    - Emits inhibit commands back to the cabinet controller via on_inhibit_change.
    """

    def __init__(
        self,
        engine: Axiom0BillChangerEngine,
        pulse_settle_sec: float = 0.25,
        pulse_debounce_sec: float = 0.03,
        on_inhibit_change: Optional[Callable[[str, bool, str], None]] = None,
    ):
        self.engine = engine
        self.pulse_settle_sec = pulse_settle_sec
        self.pulse_debounce_sec = pulse_debounce_sec
        self.on_inhibit_change = on_inhibit_change

        self._lock = threading.Lock()
        self._pulse_buffers: Dict[str, Dict[str, Any]] = {}
        self._timers: Dict[str, threading.Timer] = {}
        self._active_escrow_by_device: Dict[str, str] = {}

    def _set_device_inhibit(self, device_id: str, inhibited: bool, reason: str) -> None:
        self.engine.conn.execute(
            "UPDATE devices SET inhibited = ? WHERE device_id = ?",
            (1 if inhibited else 0, device_id),
        )
        if self.on_inhibit_change:
            self.on_inhibit_change(device_id, inhibited, reason)

    def ingest_frame(self, frame: HardwareFrame) -> Optional[Dict[str, Any]]:
        now = frame.timestamp or int(time.time())
        self.engine.conn.execute(
            "UPDATE devices SET last_heartbeat_at = ? WHERE device_id = ?",
            (now, frame.device_id),
        )

        ev = frame.event_type.upper()

        if ev == "HEARTBEAT":
            return {"status": "heartbeat_ok", "device_id": frame.device_id, "ts": now}

        if ev == "JAM":
            self._set_device_inhibit(frame.device_id, True, "BILL_JAM")
            return {"status": "inhibited", "reason": "BILL_JAM"}

        if ev == "CASSETTE_FULL":
            self._set_device_inhibit(frame.device_id, True, "CASSETTE_FULL")
            return {"status": "inhibited", "reason": "CASSETTE_FULL"}

        if ev == "PULSE":
            self._handle_pulse(frame)
            return {"status": "pulse_buffered", "device_id": frame.device_id, "seq": frame.event_seq}

        if ev == "ESCROW":
            esc = self.engine.bill_in_escrow(
                device_id=frame.device_id,
                event_seq=frame.event_seq,
                user_id=frame.user_id,
                bill_cents=frame.bill_cents,
                credit_asset=frame.credit_asset,
                fee_bps=frame.fee_bps,
            )
            with self._lock:
                self._active_escrow_by_device[frame.device_id] = esc["escrow_id"]
            return {"status": "escrowed", "escrow": esc}

        if ev == "STACKED":
            escrow_id = self._resolve_escrow_id(frame.device_id, frame.event_seq)
            stacked = self.engine.stack_escrow_bill(escrow_id)
            with self._lock:
                if self._active_escrow_by_device.get(frame.device_id) == escrow_id:
                    del self._active_escrow_by_device[frame.device_id]
            return {"status": "stacked", "escrow": stacked}

        if ev == "RETURNED":
            escrow_id = self._resolve_escrow_id(frame.device_id, frame.event_seq)
            returned = self.engine.return_escrow_bill(escrow_id)
            with self._lock:
                if self._active_escrow_by_device.get(frame.device_id) == escrow_id:
                    del self._active_escrow_by_device[frame.device_id]
            return {"status": "returned", "escrow": returned}

        raise ConstraintViolation(f"Unsupported hardware event_type: {frame.event_type}")

    def _resolve_escrow_id(self, device_id: str, event_seq: str) -> str:
        row = self.engine.conn.execute(
            "SELECT escrow_id FROM escrow_sessions WHERE device_id = ? AND event_seq = ?",
            (device_id, event_seq),
        ).fetchone()
        if row:
            return row["escrow_id"]
        with self._lock:
            active = self._active_escrow_by_device.get(device_id)
        if not active:
            raise ConstraintViolation(f"No active escrow found for device={device_id}, seq={event_seq}")
        return active

    def _handle_pulse(self, frame: HardwareFrame) -> None:
        key = f"{frame.device_id}:{frame.user_id}"
        mono_now = time.monotonic()

        with self._lock:
            buf = self._pulse_buffers.get(key)
            if buf and (mono_now - buf["last_pulse_mono"]) < self.pulse_debounce_sec:
                # Ignore contact bounce within debounce window
                return

            if not buf:
                buf = {
                    "device_id": frame.device_id,
                    "user_id": frame.user_id,
                    "credit_asset": frame.credit_asset,
                    "fee_bps": frame.fee_bps,
                    "pulse_count": 0,
                    "total_cents": 0,
                    "seqs": [],
                    "last_pulse_mono": mono_now,
                }
                self._pulse_buffers[key] = buf

            buf["pulse_count"] += 1
            buf["total_cents"] += frame.pulse_weight_cents
            buf["seqs"].append(frame.event_seq)
            buf["last_pulse_mono"] = mono_now

            old_timer = self._timers.get(key)
            if old_timer:
                old_timer.cancel()

            timer = threading.Timer(self.pulse_settle_sec, self._flush_pulse_train, args=(key,))
            timer.daemon = True
            self._timers[key] = timer
            timer.start()

    def _flush_pulse_train(self, key: str) -> None:
        with self._lock:
            buf = self._pulse_buffers.pop(key, None)
            self._timers.pop(key, None)
        if not buf or buf["total_cents"] <= 0:
            return

        batch_seq = f"pulse_{buf['seqs'][0]}_{buf['pulse_count']}"
        esc = self.engine.bill_in_escrow(
            device_id=buf["device_id"],
            event_seq=batch_seq,
            user_id=buf["user_id"],
            bill_cents=buf["total_cents"],
            credit_asset=buf["credit_asset"],
            fee_bps=buf["fee_bps"],
        )
        self.engine.stack_escrow_bill(esc["escrow_id"])


class ShiftReconciler:
    """
    Produces and persists shift-close drop & meter reconciliation reports.
    """

    def __init__(self, engine: Axiom0BillChangerEngine):
        self.engine = engine
        self._init_shift_table()

    def _init_shift_table(self) -> None:
        self.engine.conn.execute("""
            CREATE TABLE IF NOT EXISTS shift_reports (
                shift_id                        TEXT PRIMARY KEY,
                device_id                       TEXT NOT NULL,
                operator_id                     TEXT NOT NULL,
                closed_at                       INTEGER NOT NULL,
                ledger_healthy                  INTEGER NOT NULL,
                chain_valid                     INTEGER NOT NULL,
                stacked_bill_cents              INTEGER NOT NULL,
                expected_cassette_usd_micro     INTEGER NOT NULL,
                actual_cassette_usd_micro       INTEGER NOT NULL,
                cassette_variance_micro         INTEGER NOT NULL,
                expected_hopper_usd_micro       INTEGER NOT NULL,
                actual_hopper_usd_micro         INTEGER NOT NULL,
                hopper_variance_micro           INTEGER NOT NULL,
                dispensed_usd_micro             INTEGER NOT NULL,
                fee_revenue_usd_micro           INTEGER NOT NULL,
                open_escrow_count               INTEGER NOT NULL,
                notes                           TEXT NOT NULL DEFAULT '',
                supervisor_id                   TEXT NOT NULL DEFAULT '',
                report_json                     TEXT NOT NULL
            );
        """)

    def close_shift(
        self,
        device_id: str,
        operator_id: str,
        actual_cassette_usd_micro: int,
        actual_hopper_usd_micro: int,
        notes: str = "",
        supervisor_id: str = "",
        allow_open_escrows: bool = False,
    ) -> ShiftReport:
        audit = self.engine.audit_ledger()
        meter = self.engine.meter_snapshot(device_id)
        hopper_acc = f"dev_{device_id}_hopper_usd"

        expected_cassette = meter["cassette_usd_micro"]
        expected_hopper = self.engine.get_balance_micro(hopper_acc)
        fee_revenue = self.engine.get_balance_micro("sys_fee_usd")

        open_escrows = self.engine.conn.execute(
            """
            SELECT COUNT(*) AS c
            FROM escrow_sessions
            WHERE device_id = ? AND state IN ('ESCROWED', 'STACKING')
            """,
            (device_id,),
        ).fetchone()["c"]

        # OPERATIONAL RULE — Open Escrows: a cabinet with a bill mid-stack
        # blocks shift close unless a supervisor explicitly allows the flag.
        if int(open_escrows) > 0 and not allow_open_escrows:
            raise ConstraintViolation(
                f"OPEN_ESCROW_BLOCKS_SHIFT_CLOSE: {int(open_escrows)} escrow(s) still open on {device_id}"
            )

        # OPERATIONAL RULE — Zero-Variance: any non-zero cassette or hopper
        # variance is an exception requiring dual-control supervisor sign-off.
        # The ledger is never silently overwritten to make a variance disappear.
        cassette_variance = expected_cassette - actual_cassette_usd_micro
        hopper_variance = expected_hopper - actual_hopper_usd_micro
        if cassette_variance != 0 or hopper_variance != 0:
            if not supervisor_id:
                raise ConstraintViolation(
                    "VARIANCE_EXCEPTION_REQUIRES_DUAL_CONTROL: "
                    f"cassette_variance_micro={cassette_variance}, hopper_variance_micro={hopper_variance}"
                )
            notes = (notes + " " if notes else "") + f"VARIANCE_EXCEPTION dual-control sign-off by {supervisor_id}"

        now = int(time.time())
        shift_id = f"shf_{uuid.uuid4().hex[:14]}"

        report = ShiftReport(
            shift_id=shift_id,
            device_id=device_id,
            operator_id=operator_id,
            closed_at=now,
            ledger_healthy=bool(audit["healthy"]),
            chain_valid=bool(audit["chain"]["chain_valid"]),
            stacked_bill_cents=meter["stacked_bill_cents"],
            expected_cassette_usd_micro=expected_cassette,
            actual_cassette_usd_micro=actual_cassette_usd_micro,
            cassette_variance_micro=cassette_variance,
            expected_hopper_usd_micro=expected_hopper,
            actual_hopper_usd_micro=actual_hopper_usd_micro,
            hopper_variance_micro=hopper_variance,
            dispensed_usd_micro=meter["dispensed_micro"],
            fee_revenue_usd_micro=fee_revenue,
            open_escrow_count=int(open_escrows),
            notes=notes,
            supervisor_id=supervisor_id,
        )

        self.engine.conn.execute(
            """
            INSERT INTO shift_reports (
                shift_id, device_id, operator_id, closed_at,
                ledger_healthy, chain_valid, stacked_bill_cents,
                expected_cassette_usd_micro, actual_cassette_usd_micro, cassette_variance_micro,
                expected_hopper_usd_micro, actual_hopper_usd_micro, hopper_variance_micro,
                dispensed_usd_micro, fee_revenue_usd_micro, open_escrow_count, notes, supervisor_id, report_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report.shift_id, report.device_id, report.operator_id, report.closed_at,
                int(report.ledger_healthy), int(report.chain_valid), report.stacked_bill_cents,
                report.expected_cassette_usd_micro, report.actual_cassette_usd_micro, report.cassette_variance_micro,
                report.expected_hopper_usd_micro, report.actual_hopper_usd_micro, report.hopper_variance_micro,
                report.dispensed_usd_micro, report.fee_revenue_usd_micro, report.open_escrow_count,
                report.notes, report.supervisor_id, json.dumps(report.__dict__, sort_keys=True),
            ),
        )
        return report


if __name__ == "__main__":
    from axiom0_fx_engine import RateFeedAdapter

    feed = RateFeedAdapter(override_rate_ppm=SCALE_MICRO)
    eng = Axiom0BillChangerEngine(":memory:", rate_feed=feed)
    eng.register_device("kiosk_01", protocol="ID003", hopper_low_cents=20_000, max_bill_cents=10_000)

    # Seed hopper & treasury USDC liquidity
    eng.fund_account("dev_kiosk_01_hopper_usd", "USD", 500 * SCALE_MICRO, "hop_seed_1")
    eng.fund_account("sys_treasury_usdc", "USDC", 5_000 * SCALE_MICRO, "usdc_seed_1")

    alerts: List[str] = []
    bridge = BillAcceptorBridge(
        eng,
        on_inhibit_change=lambda dev, inh, reason: alerts.append(f"{dev}:inhibit={inh}:{reason}"),
    )

    # Two-phase escrow + stack
    bridge.ingest_frame(HardwareFrame("kiosk_01", "ID003", "ESCROW", "seq_101", bill_cents=5_000, user_id="player_1"))
    bridge.ingest_frame(HardwareFrame("kiosk_01", "ID003", "STACKED", "seq_101", bill_cents=5_000, user_id="player_1"))

    # Shift close with exact physical drop counts
    reconciler = ShiftReconciler(eng)
    meter = eng.meter_snapshot("kiosk_01")
    report = reconciler.close_shift(
        device_id="kiosk_01",
        operator_id="attendant_04",
        actual_cassette_usd_micro=meter["cassette_usd_micro"],
        actual_hopper_usd_micro=eng.get_balance_micro("dev_kiosk_01_hopper_usd"),
        notes="Clean shift drop",
    )
    print("SHIFT REPORT:", report)
    print("ALERTS:", alerts)


# ============================================================
# OPERATIONAL NOTES FOR FLOOR DEPLOYMENT (Howard, 2026-12-24)
# ============================================================
# - Zero-Variance Rule: Treat non-zero cassette_variance_micro or
#   hopper_variance_micro as an exception requiring dual-control supervisor
#   sign-off - never silently overwrite ledger_entries.
#   [Enforced in ShiftReconciler.close_shift: variance without a
#   supervisor_id raises VARIANCE_EXCEPTION_REQUIRES_DUAL_CONTROL; a signed
#   exception is persisted on the shift report.]
# - Open Escrows: Block shift close (or flag open_escrow_count > 0) if a
#   cabinet still has a bill mid-stack when power drops.
#   [Enforced in close_shift: open escrows raise
#   OPEN_ESCROW_BLOCKS_SHIFT_CLOSE unless allow_open_escrows=True.]
# - Serial Framing: Pair BillAcceptorBridge with a pyserial reader loop that
#   verifies CRC/checksums before constructing HardwareFrame, and drop any
#   frame whose event_seq already exists in escrow_sessions.
#   [Implemented in axiom0_serial_reader.py.]
