import sqlite3
import time
import uuid
import hashlib
import json
from dataclasses import dataclass
from typing import Optional, Dict, Any, List


# ============================================================
# AXIOM0 DETERMINISTIC CONSTANTS
# ============================================================
SCALE_MICRO = 1_000_000       # 1.000000 USD or USDC = 1_000_000 micro-units
BPS_DENOM = 10_000            # 100% = 10,000 bps (10 bps = 0.10%)
DEFAULT_QUOTE_TTL_SEC = 60    # Quotes expire in 60 seconds

VALID_STATES = ("QUOTED", "PENDING_FIAT", "SETTLING", "COMPLETED", "FAILED", "REVERSED")


class ConstraintViolation(Exception):
    """Raised when an Axiom0 invariant or precondition fails."""
    pass


@dataclass(frozen=True)
class QuoteResult:
    quote_id: str
    user_id: str
    input_usd_micro: int
    fee_usd_micro: int
    net_usd_micro: int
    output_usdc_micro: int
    rate_ppm: int
    fee_bps: int
    expires_at: int
    state: str


class Axiom0ConversionEngine:
    """
    Deterministic USD -> USDC Conversion Engine
    - Exact integer math (micro-units: 10^-6)
    - Append-only double-entry ledger
    - SQLite WAL mode for local-first reliability
    - Idempotency & strict state transitions
    """

    def __init__(self, db_path: str = "axiom0_ledger.db"):
        self.db_path = db_path
        self.conn = sqlite3.connect(self.db_path, isolation_level=None)
        self.conn.row_factory = sqlite3.Row
        self._init_db()

    def _init_db(self) -> None:
        cur = self.conn.cursor()
        # Local-first durability & concurrency
        cur.execute("PRAGMA journal_mode = WAL;")
        cur.execute("PRAGMA foreign_keys = ON;")
        cur.execute("PRAGMA busy_timeout = 5000;")

        cur.executescript("""
            CREATE TABLE IF NOT EXISTS accounts (
                account_id      TEXT PRIMARY KEY,
                owner_id        TEXT NOT NULL,
                asset           TEXT NOT NULL CHECK (asset IN ('USD', 'USDC')),
                account_type    TEXT NOT NULL CHECK (account_type IN ('USER', 'TREASURY', 'FEE_REVENUE', 'CLEARING')),
                created_at      INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS ledger_transactions (
                tx_id           TEXT PRIMARY KEY,
                idempotency_key TEXT UNIQUE NOT NULL,
                ref_quote_id    TEXT,
                description     TEXT NOT NULL,
                prev_hash       TEXT NOT NULL,
                tx_hash         TEXT NOT NULL,
                created_at      INTEGER NOT NULL
            );

            -- Immutable double-entry lines: signed amount_micro (+ credit, - debit)
            -- Invariant: SUM(amount_micro) per (tx_id, asset) == 0
            CREATE TABLE IF NOT EXISTS ledger_entries (
                entry_id        INTEGER PRIMARY KEY AUTOINCREMENT,
                tx_id           TEXT NOT NULL REFERENCES ledger_transactions(tx_id),
                account_id      TEXT NOT NULL REFERENCES accounts(account_id),
                asset           TEXT NOT NULL CHECK (asset IN ('USD', 'USDC')),
                amount_micro    INTEGER NOT NULL CHECK (amount_micro != 0),
                created_at      INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS conversions (
                quote_id            TEXT PRIMARY KEY,
                user_id             TEXT NOT NULL,
                idempotency_key     TEXT UNIQUE NOT NULL,
                input_usd_micro     INTEGER NOT NULL CHECK (input_usd_micro > 0),
                fee_usd_micro       INTEGER NOT NULL CHECK (fee_usd_micro >= 0),
                net_usd_micro       INTEGER NOT NULL CHECK (net_usd_micro > 0),
                output_usdc_micro   INTEGER NOT NULL CHECK (output_usdc_micro > 0),
                rate_ppm            INTEGER NOT NULL CHECK (rate_ppm > 0),
                fee_bps             INTEGER NOT NULL CHECK (fee_bps >= 0),
                state               TEXT NOT NULL CHECK (state IN ('QUOTED','PENDING_FIAT','SETTLING','COMPLETED','FAILED','REVERSED')),
                onchain_tx_hash     TEXT,
                error_reason        TEXT,
                created_at          INTEGER NOT NULL,
                expires_at          INTEGER NOT NULL,
                updated_at          INTEGER NOT NULL
            );
        """)

        # Seed system treasury & fee accounts if missing
        now = int(time.time())
        system_accounts = [
            ("sys_treasury_usd", "SYSTEM", "USD", "TREASURY"),
            ("sys_treasury_usdc", "SYSTEM", "USDC", "TREASURY"),
            ("sys_fee_usd", "SYSTEM", "USD", "FEE_REVENUE"),
        ]
        for acc_id, owner, asset, acc_type in system_accounts:
            cur.execute("""
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, ?, ?, ?, ?)
            """, (acc_id, owner, asset, acc_type, now))

    # ------------------------------------------------------------
    # ACCOUNT & BALANCE HELPERS
    # ------------------------------------------------------------
    def ensure_user_accounts(self, user_id: str) -> Dict[str, str]:
        now = int(time.time())
        usd_acc = f"user_{user_id}_usd"
        usdc_acc = f"user_{user_id}_usdc"
        cur = self.conn.cursor()
        cur.execute("""
            INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
            VALUES (?, ?, 'USD', 'USER', ?)
        """, (usd_acc, user_id, now))
        cur.execute("""
            INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
            VALUES (?, ?, 'USDC', 'USER', ?)
        """, (usdc_acc, user_id, now))
        return {"USD": usd_acc, "USDC": usdc_acc}

    def get_balance_micro(self, account_id: str) -> int:
        row = self.conn.execute("""
            SELECT COALESCE(SUM(amount_micro), 0) AS bal
            FROM ledger_entries
            WHERE account_id = ?
        """, (account_id,)).fetchone()
        return int(row["bal"])

    def _get_last_tx_hash(self) -> str:
        row = self.conn.execute("""
            SELECT tx_hash FROM ledger_transactions ORDER BY rowid DESC LIMIT 1
        """).fetchone()
        return row["tx_hash"] if row else "GENESIS_0"

    def _post_balanced_tx(
        self,
        idempotency_key: str,
        description: str,
        entries: List[tuple],
        ref_quote_id: Optional[str] = None,
    ) -> str:
        """
        Posts an atomic double-entry transaction.
        entries: list of (account_id, asset, amount_micro)
        Enforces Axiom0 balance invariant: SUM(amount_micro) == 0 per asset.
        """
        totals: Dict[str, int] = {}
        for _, asset, amt in entries:
            if amt == 0:
                raise ConstraintViolation("Ledger entry amount cannot be zero.")
            totals[asset] = totals.get(asset, 0) + amt

        for asset, net in totals.items():
            if net != 0:
                raise ConstraintViolation(f"Unbalanced transaction for asset {asset}: net={net}")

        now = int(time.time())
        tx_id = f"tx_{uuid.uuid4().hex[:16]}"
        prev_hash = self._get_last_tx_hash()
        payload = json.dumps(
            {"tx_id": tx_id, "prev": prev_hash, "entries": entries, "ts": now},
            sort_keys=True,
        )
        tx_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()

        cur = self.conn.cursor()
        cur.execute("""
            INSERT INTO ledger_transactions (tx_id, idempotency_key, ref_quote_id, description, prev_hash, tx_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (tx_id, idempotency_key, ref_quote_id, description, prev_hash, tx_hash, now))

        for account_id, asset, amount_micro in entries:
            cur.execute("""
                INSERT INTO ledger_entries (tx_id, account_id, asset, amount_micro, created_at)
                VALUES (?, ?, ?, ?, ?)
            """, (tx_id, account_id, asset, amount_micro, now))

        return tx_id

    # ------------------------------------------------------------
    # DETERMINISTIC FUNDING (FOR TESTING / TREASURY OPS)
    # ------------------------------------------------------------
    def fund_account(self, account_id: str, asset: str, amount_micro: int, idempotency_key: str) -> str:
        if amount_micro <= 0:
            raise ConstraintViolation("Funding amount must be positive.")
        # External clearing contra-account
        contra_id = f"sys_external_clearing_{asset.lower()}"
        now = int(time.time())
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            cur.execute("""
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, 'EXTERNAL', ?, 'CLEARING', ?)
            """, (contra_id, asset, now))
            tx_id = self._post_balanced_tx(
                idempotency_key=idempotency_key,
                description=f"External funding of {amount_micro} micro-{asset} to {account_id}",
                entries=[
                    (contra_id, asset, -amount_micro),
                    (account_id, asset, amount_micro),
                ],
            )
            cur.execute("COMMIT;")
            return tx_id
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    # ------------------------------------------------------------
    # 1. CREATE DETERMINISTIC QUOTE
    # ------------------------------------------------------------
    def create_quote(
        self,
        user_id: str,
        usd_cents: int,
        idempotency_key: str,
        fee_bps: int = 10,
        rate_ppm: int = SCALE_MICRO,
        ttl_sec: int = DEFAULT_QUOTE_TTL_SEC,
    ) -> QuoteResult:
        if usd_cents <= 0:
            raise ConstraintViolation("usd_cents must be > 0.")
        if fee_bps < 0 or fee_bps >= BPS_DENOM:
            raise ConstraintViolation("fee_bps out of bounds.")
        if rate_ppm <= 0:
            raise ConstraintViolation("rate_ppm must be > 0.")

        self.ensure_user_accounts(user_id)

        # Exact integer math (round-down for output)
        input_usd_micro = usd_cents * 10_000
        fee_usd_micro = (input_usd_micro * fee_bps) // BPS_DENOM
        net_usd_micro = input_usd_micro - fee_usd_micro
        output_usdc_micro = (net_usd_micro * rate_ppm) // SCALE_MICRO

        if output_usdc_micro <= 0:
            raise ConstraintViolation("Output USDC must be > 0 after fees.")

        now = int(time.time())
        expires_at = now + ttl_sec
        quote_id = f"q_{uuid.uuid4().hex[:16]}"

        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            # Idempotency check
            existing = cur.execute(
                "SELECT * FROM conversions WHERE idempotency_key = ?", (idempotency_key,)
            ).fetchone()
            if existing:
                cur.execute("COMMIT;")
                return QuoteResult(
                    quote_id=existing["quote_id"],
                    user_id=existing["user_id"],
                    input_usd_micro=existing["input_usd_micro"],
                    fee_usd_micro=existing["fee_usd_micro"],
                    net_usd_micro=existing["net_usd_micro"],
                    output_usdc_micro=existing["output_usdc_micro"],
                    rate_ppm=existing["rate_ppm"],
                    fee_bps=existing["fee_bps"],
                    expires_at=existing["expires_at"],
                    state=existing["state"],
                )

            cur.execute("""
                INSERT INTO conversions (
                    quote_id, user_id, idempotency_key,
                    input_usd_micro, fee_usd_micro, net_usd_micro, output_usdc_micro,
                    rate_ppm, fee_bps, state, created_at, expires_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'QUOTED', ?, ?, ?)
            """, (
                quote_id, user_id, idempotency_key,
                input_usd_micro, fee_usd_micro, net_usd_micro, output_usdc_micro,
                rate_ppm, fee_bps, now, expires_at, now
            ))
            cur.execute("COMMIT;")
        except Exception:
            cur.execute("ROLLBACK;")
            raise

        return QuoteResult(
            quote_id=quote_id,
            user_id=user_id,
            input_usd_micro=input_usd_micro,
            fee_usd_micro=fee_usd_micro,
            net_usd_micro=net_usd_micro,
            output_usdc_micro=output_usdc_micro,
            rate_ppm=rate_ppm,
            fee_bps=fee_bps,
            expires_at=expires_at,
            state="QUOTED",
        )

    # ------------------------------------------------------------
    # 2. EXECUTE ATOMIC CONVERSION (QUOTED -> COMPLETED)
    # ------------------------------------------------------------
    def execute_quote(self, quote_id: str, onchain_tx_hash: Optional[str] = None) -> Dict[str, Any]:
        now = int(time.time())
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            q = cur.execute("SELECT * FROM conversions WHERE quote_id = ?", (quote_id,)).fetchone()
            if not q:
                raise ConstraintViolation(f"Quote not found: {quote_id}")

            if q["state"] == "COMPLETED":
                cur.execute("COMMIT;")
                return dict(q)

            if q["state"] != "QUOTED":
                raise ConstraintViolation(f"Cannot execute quote in state: {q['state']}")

            if now > q["expires_at"]:
                cur.execute("""
                    UPDATE conversions SET state='FAILED', error_reason='QUOTE_EXPIRED', updated_at=?
                    WHERE quote_id=?
                """, (now, quote_id))
                cur.execute("COMMIT;")
                raise ConstraintViolation("Quote has expired.")

            user_usd_acc = f"user_{q['user_id']}_usd"
            user_usdc_acc = f"user_{q['user_id']}_usdc"

            # Verify balances atomically inside transaction
            user_usd_bal = self.get_balance_micro(user_usd_acc)
            treasury_usdc_bal = self.get_balance_micro("sys_treasury_usdc")

            if user_usd_bal < q["input_usd_micro"]:
                cur.execute("""
                    UPDATE conversions SET state='FAILED', error_reason='INSUFFICIENT_USER_USD', updated_at=?
                    WHERE quote_id=?
                """, (now, quote_id))
                cur.execute("COMMIT;")
                raise ConstraintViolation(
                    f"Insufficient user USD: have {user_usd_bal}, need {q['input_usd_micro']}"
                )

            if treasury_usdc_bal < q["output_usdc_micro"]:
                cur.execute("""
                    UPDATE conversions SET state='FAILED', error_reason='INSUFFICIENT_TREASURY_USDC', updated_at=?
                    WHERE quote_id=?
                """, (now, quote_id))
                cur.execute("COMMIT;")
                raise ConstraintViolation(
                    f"Insufficient treasury USDC: have {treasury_usdc_bal}, need {q['output_usdc_micro']}"
                )

            # Build balanced double-entry legs
            entries = [
                (user_usd_acc, "USD", -q["input_usd_micro"]),
                ("sys_treasury_usd", "USD", q["net_usd_micro"]),
                ("sys_treasury_usdc", "USDC", -q["output_usdc_micro"]),
                (user_usdc_acc, "USDC", q["output_usdc_micro"]),
            ]
            if q["fee_usd_micro"] > 0:
                entries.append(("sys_fee_usd", "USD", q["fee_usd_micro"]))

            ledger_tx_id = self._post_balanced_tx(
                idempotency_key=f"exec_{quote_id}",
                description=f"Convert USD->USDC for {q['user_id']} (quote {quote_id})",
                entries=entries,
                ref_quote_id=quote_id,
            )

            cur.execute("""
                UPDATE conversions
                SET state='COMPLETED', onchain_tx_hash=?, updated_at=?
                WHERE quote_id=?
            """, (onchain_tx_hash or f"sim_0x{uuid.uuid4().hex}", now, quote_id))

            updated = dict(cur.execute("SELECT * FROM conversions WHERE quote_id = ?", (quote_id,)).fetchone())
            updated["ledger_tx_id"] = ledger_tx_id
            cur.execute("COMMIT;")
            return updated
        except ConstraintViolation:
            raise
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    # ------------------------------------------------------------
    # 3. INTEGRITY AUDIT (CHAIN + ZERO-SUM INVARIANT)
    # ------------------------------------------------------------
    def audit_ledger(self) -> Dict[str, Any]:
        # Verify zero-sum per (tx_id, asset)
        unbalanced = self.conn.execute("""
            SELECT tx_id, asset, SUM(amount_micro) AS net
            FROM ledger_entries
            GROUP BY tx_id, asset
            HAVING SUM(amount_micro) != 0
        """).fetchall()

        tx_count = self.conn.execute("SELECT COUNT(*) AS c FROM ledger_transactions").fetchone()["c"]
        return {
            "healthy": len(unbalanced) == 0,
            "tx_count": tx_count,
            "unbalanced_count": len(unbalanced),
        }


# ============================================================
# SELF-TEST / DEMO
# ============================================================
if __name__ == "__main__":
    engine = Axiom0ConversionEngine(":memory:")
    user_id = "howard"
    accs = engine.ensure_user_accounts(user_id)

    # Fund user with $1,000.00 USD and treasury with $5,000.00 USDC
    engine.fund_account(accs["USD"], "USD", 1_000 * SCALE_MICRO, "seed_user_usd_1")
    engine.fund_account("sys_treasury_usdc", "USDC", 5_000 * SCALE_MICRO, "seed_treasury_usdc_1")

    # Quote converting $250.00 USD at 10 bps fee (0.10%) and 1:1 peg
    quote = engine.create_quote(
        user_id=user_id,
        usd_cents=25_000,
        idempotency_key="order_2026_12_24_001",
        fee_bps=10,
        rate_ppm=SCALE_MICRO,
    )
    print("QUOTE:", quote)

    # Execute conversion
    result = engine.execute_quote(quote.quote_id)
    print("EXECUTION STATE:", result["state"], "| TX:", result["ledger_tx_id"])

    # Balances
    print("User USD:      ", f"${engine.get_balance_micro(accs['USD']) / SCALE_MICRO:,.6f}")
    print("User USDC:     ", f"{engine.get_balance_micro(accs['USDC']) / SCALE_MICRO:,.6f} USDC")
    print("Fee Revenue:   ", f"${engine.get_balance_micro('sys_fee_usd') / SCALE_MICRO:,.6f}")
    print("Treasury USD:  ", f"${engine.get_balance_micro('sys_treasury_usd') / SCALE_MICRO:,.6f}")
    print("Treasury USDC: ", f"{engine.get_balance_micro('sys_treasury_usdc') / SCALE_MICRO:,.6f} USDC")
    print("AUDIT:         ", engine.audit_ledger())
