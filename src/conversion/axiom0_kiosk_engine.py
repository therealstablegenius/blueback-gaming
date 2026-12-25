import sqlite3
import time
import uuid
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

from axiom0_fx_engine import (
    Axiom0ConversionEngine,
    BPS_DENOM,
    ConstraintViolation,
    SCALE_MICRO,
)


@dataclass(frozen=True)
class HopperReserve:
    device_id: str
    asset: str
    balance_micro: int
    low_cutoff_micro: int
    accept_enabled: bool


class Axiom0BillChangerEngine(Axiom0ConversionEngine):
    """
    Sweepstakes / Kiosk Bill-Changer extension for Axiom0.
    Adds:
      - Escrow lifecycle (ESCROWED -> STACKING -> COMPLETED | RETURNED)
      - Cassette & Hopper accounts with low-float inhibit checks
      - Hardware event idempotency (device_id + event_seq)
      - Cash-to-sweepstakes-entry / USDC credit separation
      - Meter snapshots for drop/shift reconciliation
    """

    def __init__(self, db_path: str = "axiom0_kiosk.db", **kwargs: Any):
        super().__init__(db_path=db_path, **kwargs)
        self._init_kiosk_tables()

    def _init_kiosk_tables(self) -> None:
        cur = self.conn.cursor()
        cur.executescript("""
            CREATE TABLE IF NOT EXISTS devices (
                device_id           TEXT PRIMARY KEY,
                protocol            TEXT NOT NULL CHECK (protocol IN ('PULSE','ID003','CCNET','CCTALK','MDB','SIM')),
                hopper_low_micro    INTEGER NOT NULL DEFAULT 0,
                max_bill_cents      INTEGER NOT NULL DEFAULT 10000,
                inhibited           INTEGER NOT NULL DEFAULT 0,
                last_heartbeat_at   INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS escrow_sessions (
                escrow_id           TEXT PRIMARY KEY,
                device_id           TEXT NOT NULL REFERENCES devices(device_id),
                user_id             TEXT NOT NULL,
                event_seq           TEXT NOT NULL,
                bill_cents          INTEGER NOT NULL CHECK (bill_cents > 0),
                denom_micro         INTEGER NOT NULL CHECK (denom_micro > 0),
                credit_asset        TEXT NOT NULL CHECK (credit_asset IN ('USDC','PROMO_ENTRY')),
                fee_bps             INTEGER NOT NULL DEFAULT 0,
                state               TEXT NOT NULL CHECK (state IN ('ESCROWED','STACKING','COMPLETED','RETURNED','FAULTED')),
                ledger_tx_id        TEXT,
                created_at          INTEGER NOT NULL,
                updated_at          INTEGER NOT NULL,
                UNIQUE(device_id, event_seq)
            );

            CREATE TABLE IF NOT EXISTS hopper_dispenses (
                dispense_id         TEXT PRIMARY KEY,
                device_id           TEXT NOT NULL REFERENCES devices(device_id),
                user_id             TEXT NOT NULL,
                idempotency_key     TEXT UNIQUE NOT NULL,
                amount_micro        INTEGER NOT NULL CHECK (amount_micro > 0),
                asset               TEXT NOT NULL CHECK (asset IN ('USD','USDC')),
                state               TEXT NOT NULL CHECK (state IN ('REQUESTED','DISPENSED','JAMMED')),
                ledger_tx_id        TEXT,
                created_at          INTEGER NOT NULL
            );
        """)

        now = int(time.time())
        for acc_id, asset, acc_type in [
            ("sys_cassette_usd", "USD", "TREASURY"),
            ("sys_hopper_usd", "USD", "TREASURY"),
            ("sys_promo_pool", "USD", "CLEARING"),
        ]:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, 'KIOSK', ?, ?, ?)
                """,
                (acc_id, asset, acc_type, now),
            )

        # External clearing contra-accounts (same rows fund_account creates on
        # demand) — seeded here so a cold-start stack cannot hit a foreign-key
        # failure on sys_external_clearing_usd / _usdc.
        for acc_id, asset in [
            ("sys_external_clearing_usd", "USD"),
            ("sys_external_clearing_usdc", "USDC"),
        ]:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, 'EXTERNAL', ?, 'CLEARING', ?)
                """,
                (acc_id, asset, now),
            )

    def register_device(
        self,
        device_id: str,
        protocol: str = "ID003",
        hopper_low_cents: int = 20_000,
        max_bill_cents: int = 10_000,
    ) -> None:
        now = int(time.time())
        self.conn.execute(
            """
            INSERT OR REPLACE INTO devices
                (device_id, protocol, hopper_low_micro, max_bill_cents, inhibited, last_heartbeat_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (device_id, protocol, hopper_low_cents * 10_000, max_bill_cents, now),
        )
        for asset in ("USD", "USDC"):
            acc_id = f"dev_{device_id}_hopper_{asset.lower()}"
            self.conn.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, ?, ?, 'TREASURY', ?)
                """,
                (acc_id, device_id, asset, now),
            )

    def should_inhibit_acceptor(self, device_id: str, incoming_bill_cents: int) -> bool:
        dev = self.conn.execute("SELECT * FROM devices WHERE device_id = ?", (device_id,)).fetchone()
        if not dev:
            raise ConstraintViolation(f"Unknown device: {device_id}")
        if dev["inhibited"]:
            return True
        if incoming_bill_cents > dev["max_bill_cents"]:
            return True
        hopper_bal = self.get_balance_micro(f"dev_{device_id}_hopper_usd")
        return hopper_bal < dev["hopper_low_micro"]

    def bill_in_escrow(
        self,
        device_id: str,
        event_seq: str,
        user_id: str,
        bill_cents: int,
        credit_asset: str = "USDC",
        fee_bps: int = 0,
    ) -> Dict[str, Any]:
        if self.should_inhibit_acceptor(device_id, bill_cents):
            raise ConstraintViolation(f"Device {device_id} inhibited for bill_cents={bill_cents}")

        self.ensure_user_accounts(user_id)
        denom_micro = bill_cents * 10_000
        now = int(time.time())
        escrow_id = f"esc_{uuid.uuid4().hex[:16]}"

        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            existing = cur.execute(
                "SELECT * FROM escrow_sessions WHERE device_id = ? AND event_seq = ?",
                (device_id, event_seq),
            ).fetchone()
            if existing:
                cur.execute("COMMIT;")
                return dict(existing)

            cur.execute(
                """
                INSERT INTO escrow_sessions
                    (escrow_id, device_id, user_id, event_seq, bill_cents, denom_micro,
                     credit_asset, fee_bps, state, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ESCROWED', ?, ?)
                """,
                (escrow_id, device_id, user_id, event_seq, bill_cents, denom_micro, credit_asset, fee_bps, now, now),
            )
            row = dict(cur.execute("SELECT * FROM escrow_sessions WHERE escrow_id = ?", (escrow_id,)).fetchone())
            cur.execute("COMMIT;")
            return row
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def stack_escrow_bill(self, escrow_id: str, rate_ppm: int = SCALE_MICRO) -> Dict[str, Any]:
        now = int(time.time())
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            s = cur.execute("SELECT * FROM escrow_sessions WHERE escrow_id = ?", (escrow_id,)).fetchone()
            if not s:
                raise ConstraintViolation(f"Escrow not found: {escrow_id}")
            if s["state"] == "COMPLETED":
                cur.execute("COMMIT;")
                return dict(s)
            if s["state"] != "ESCROWED":
                raise ConstraintViolation(f"Cannot stack escrow in state={s['state']}")

            cur.execute(
                "UPDATE escrow_sessions SET state='STACKING', updated_at=? WHERE escrow_id=?",
                (now, escrow_id),
            )

            denom_micro = s["denom_micro"]
            fee_micro = (denom_micro * s["fee_bps"]) // BPS_DENOM
            net_micro = denom_micro - fee_micro
            credit_micro = (net_micro * rate_ppm) // SCALE_MICRO

            user_usdc_acc = f"user_{s['user_id']}_usdc"
            entries: List[tuple] = [
                ("sys_external_clearing_usd", "USD", -denom_micro),
                ("sys_cassette_usd", "USD", net_micro),
            ]
            if fee_micro > 0:
                entries.append(("sys_fee_usd", "USD", fee_micro))

            if s["credit_asset"] == "USDC":
                if self.get_balance_micro("sys_treasury_usdc") < credit_micro:
                    cur.execute("ROLLBACK;")
                    raise ConstraintViolation("Insufficient treasury USDC liquidity for stack.")
                entries.extend([
                    ("sys_treasury_usdc", "USDC", -credit_micro),
                    (user_usdc_acc, "USDC", credit_micro),
                ])
            else:
                # Promotional sweepstakes entry allocation (non-cash pool)
                entries.extend([
                    ("sys_promo_pool", "USD", -net_micro),
                    (f"user_{s['user_id']}_usd", "USD", credit_micro),
                ])

            tx_id = self._post_balanced_tx(
                idempotency_key=f"stack_{escrow_id}",
                description=f"Stacked ${s['bill_cents']/100:.2f} on {s['device_id']} -> {s['credit_asset']}",
                entries=entries,
                ref_quote_id=escrow_id,
            )
            cur.execute(
                "UPDATE escrow_sessions SET state='COMPLETED', ledger_tx_id=?, updated_at=? WHERE escrow_id=?",
                (tx_id, now, escrow_id),
            )
            updated = dict(cur.execute("SELECT * FROM escrow_sessions WHERE escrow_id = ?", (escrow_id,)).fetchone())
            cur.execute("COMMIT;")
            return updated
        except ConstraintViolation:
            raise
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def return_escrow_bill(self, escrow_id: str) -> Dict[str, Any]:
        now = int(time.time())
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            s = cur.execute("SELECT * FROM escrow_sessions WHERE escrow_id = ?", (escrow_id,)).fetchone()
            if not s:
                raise ConstraintViolation(f"Escrow not found: {escrow_id}")
            if s["state"] == "RETURNED":
                cur.execute("COMMIT;")
                return dict(s)
            if s["state"] != "ESCROWED":
                raise ConstraintViolation(f"Only ESCROWED bills can be returned (state={s['state']}).")
            cur.execute(
                "UPDATE escrow_sessions SET state='RETURNED', updated_at=? WHERE escrow_id=?",
                (now, escrow_id),
            )
            updated = dict(cur.execute("SELECT * FROM escrow_sessions WHERE escrow_id = ?", (escrow_id,)).fetchone())
            cur.execute("COMMIT;")
            return updated
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def dispense_hopper_change(
        self,
        device_id: str,
        user_id: str,
        amount_micro: int,
        idempotency_key: str,
    ) -> Dict[str, Any]:
        if amount_micro <= 0:
            raise ConstraintViolation("Dispense amount must be positive.")
        hopper_acc = f"dev_{device_id}_hopper_usd"
        user_usdc_acc = f"user_{user_id}_usdc"
        now = int(time.time())

        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            existing = cur.execute(
                "SELECT * FROM hopper_dispenses WHERE idempotency_key = ?", (idempotency_key,)
            ).fetchone()
            if existing:
                cur.execute("COMMIT;")
                return dict(existing)

            if self.get_balance_micro(hopper_acc) < amount_micro:
                raise ConstraintViolation(f"Hopper float low on {device_id}.")
            if self.get_balance_micro(user_usdc_acc) < amount_micro:
                raise ConstraintViolation("Insufficient user USDC balance for cash-out.")

            tx_id = self._post_balanced_tx(
                idempotency_key=f"disp_{idempotency_key}",
                description=f"Hopper payout {amount_micro} micro-USD on {device_id}",
                entries=[
                    (hopper_acc, "USD", -amount_micro),
                    ("sys_external_clearing_usd", "USD", amount_micro),
                    (user_usdc_acc, "USDC", -amount_micro),
                    ("sys_treasury_usdc", "USDC", amount_micro),
                ],
            )
            disp_id = f"dsp_{uuid.uuid4().hex[:16]}"
            cur.execute(
                """
                INSERT INTO hopper_dispenses
                    (dispense_id, device_id, user_id, idempotency_key, amount_micro, asset, state, ledger_tx_id, created_at)
                VALUES (?, ?, ?, ?, ?, 'USD', 'DISPENSED', ?, ?)
                """,
                (disp_id, device_id, user_id, idempotency_key, amount_micro, tx_id, now),
            )
            row = dict(cur.execute("SELECT * FROM hopper_dispenses WHERE dispense_id = ?", (disp_id,)).fetchone())
            cur.execute("COMMIT;")
            return row
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def reverse_conversion(self, quote_id: str, reason: str = "MANUAL_REVERSAL") -> Dict[str, Any]:
        raise ConstraintViolation(
            "Direct clawback disabled for physical bill-changer sessions; post an operator-approved adjustment."
        )

    def meter_snapshot(self, device_id: str) -> Dict[str, Any]:
        hopper_acc = f"dev_{device_id}_hopper_usd"
        stacked_cents = self.conn.execute(
            """
            SELECT COALESCE(SUM(bill_cents), 0) AS c
            FROM escrow_sessions
            WHERE device_id = ? AND state = 'COMPLETED'
            """,
            (device_id,),
        ).fetchone()["c"]
        dispensed_micro = self.conn.execute(
            """
            SELECT COALESCE(SUM(amount_micro), 0) AS m
            FROM hopper_dispenses
            WHERE device_id = ? AND state = 'DISPENSED'
            """,
            (device_id,),
        ).fetchone()["m"]
        return {
            "device_id": device_id,
            "stacked_bill_cents": int(stacked_cents),
            "hopper_balance_micro": self.get_balance_micro(hopper_acc),
            "dispensed_micro": int(dispensed_micro),
            "cassette_usd_micro": self.get_balance_micro("sys_cassette_usd"),
        }


# ============================================================
# HARDWARE BRIDGE NOTES FOR REAL CABINETS (Howard, 2026-12-24)
# ============================================================
# - Serial / ID-003 / CCNET / ccTalk: Run a dedicated serial worker process
#   that translates hardware frames (ESCROW, STACKED, RETURNED, JAM,
#   CASSETTE_FULL) into bill_in_escrow() / stack_escrow_bill() calls.
# - Pulse Mode: Apply hardware/software debounce and aggregate pulses within
#   a short settle window (e.g., 150-300 ms after the last pulse) before
#   opening an escrow/credit event, and disable INHIBIT whenever
#   should_inhibit_acceptor() returns True.
# - Shift Drops: Reconcile meter_snapshot(device_id) against physical
#   cassette counts and hopper weigh-outs at shift close; keep
#   audit_ledger() hash-chain checks passing before zeroing shift reports.
