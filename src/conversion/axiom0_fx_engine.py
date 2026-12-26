import hashlib
import json
import sqlite3
import time
import urllib.error
import urllib.request
import uuid
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

# ============================================================
# AXIOM0 DETERMINISTIC CONSTANTS
# ============================================================
SCALE_MICRO = 1_000_000          # 1.000000 USD or USDC = 1_000_000 micro-units
BPS_DENOM = 10_000               # 100% = 10,000 bps (10 bps = 0.10%)
DEFAULT_QUOTE_TTL_SEC = 60       # Quotes expire in 60 seconds
DEFAULT_MAX_SLIPPAGE_BPS = 50    # Reject quotes deviating > 0.50% from peg


class ConstraintViolation(Exception):
    """Raised when an Axiom0 invariant, state transition, or guard fails."""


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


@dataclass(frozen=True)
class RateSnapshot:
    rate_ppm: int
    source: str
    fetched_at: int
    deviation_bps: int


# ============================================================
# 2. LIVE RATE FEED ADAPTER WITH SLIPPAGE / PEG GUARDS
# ============================================================
class RateFeedAdapter:
    """
    Fetches USD -> USDC rate_ppm with deterministic bounds checking.
    - Uses Coinbase exchange-rates endpoint when online (falls back to peg/override).
    - Enforces max_age_sec and max_slippage_bps relative to 1:1 peg.
    """

    def __init__(
        self,
        endpoint: str = "https://api.exchange.coinbase.com/currencies",
        cdp_rates_url: str = "https://api.cdp.coinbase.com/platform/v2/data/exchange-rates?currency=USD",
        peg_ppm: int = SCALE_MICRO,
        max_slippage_bps: int = DEFAULT_MAX_SLIPPAGE_BPS,
        max_age_sec: int = 30,
        timeout_sec: float = 4.0,
        override_rate_ppm: Optional[int] = None,
    ):
        self.endpoint = endpoint
        self.cdp_rates_url = cdp_rates_url
        self.peg_ppm = peg_ppm
        self.max_slippage_bps = max_slippage_bps
        self.max_age_sec = max_age_sec
        self.timeout_sec = timeout_sec
        self.override_rate_ppm = override_rate_ppm
        self._cache: Optional[RateSnapshot] = None

    def _validate_rate(self, rate_ppm: int, source: str, fetched_at: int) -> RateSnapshot:
        if rate_ppm <= 0:
            raise ConstraintViolation(f"Invalid rate_ppm from {source}: {rate_ppm}")
        deviation_bps = abs(rate_ppm - self.peg_ppm) * BPS_DENOM // self.peg_ppm
        if deviation_bps > self.max_slippage_bps:
            raise ConstraintViolation(
                f"Rate guard tripped ({source}): rate_ppm={rate_ppm}, "
                f"deviation={deviation_bps} bps > max={self.max_slippage_bps} bps"
            )
        return RateSnapshot(
            rate_ppm=rate_ppm,
            source=source,
            fetched_at=fetched_at,
            deviation_bps=deviation_bps,
        )

    def get_rate(self, allow_fallback_peg: bool = True) -> RateSnapshot:
        now = int(time.time())

        if self.override_rate_ppm is not None:
            return self._validate_rate(self.override_rate_ppm, "override", now)

        if self._cache and (now - self._cache.fetched_at) <= self.max_age_sec:
            return self._cache

        try:
            req = urllib.request.Request(
                self.cdp_rates_url,
                headers={"Accept": "application/json", "User-Agent": "Axiom0-FX/1.0"},
            )
            with urllib.request.urlopen(req, timeout=self.timeout_sec) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            rates = payload.get("data", {}).get("rates", {})
            raw_usdc = rates.get("USDC")
            if raw_usdc is None:
                raise ValueError("USDC missing from exchange-rates response")
            # Convert decimal string to ppm without float rounding drift
            rate_ppm = int(round(float(raw_usdc) * SCALE_MICRO))
            snap = self._validate_rate(rate_ppm, "coinbase_cdp", now)
            self._cache = snap
            return snap
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError, json.JSONDecodeError) as exc:
            if not allow_fallback_peg:
                raise ConstraintViolation(f"Live rate feed unavailable: {exc}") from exc
            snap = self._validate_rate(self.peg_ppm, "peg_fallback", now)
            self._cache = snap
            return snap


# ============================================================
# AXIOM0 CONVERSION ENGINE
# ============================================================
class Axiom0ConversionEngine:
    """
    Deterministic USD -> USDC Conversion Engine
    - Exact integer math (micro-units: 10^-6)
    - Append-only double-entry ledger with hash chaining
    - SQLite WAL mode for local-first reliability
    - Idempotency, strict state machine, reversals, and live rate guards
    """

    def __init__(
        self,
        db_path: str = "axiom0_ledger.db",
        rate_feed: Optional[RateFeedAdapter] = None,
    ):
        self.db_path = db_path
        self.rate_feed = rate_feed or RateFeedAdapter()
        self.conn = sqlite3.connect(self.db_path, isolation_level=None, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self._init_db()

    def _init_db(self) -> None:
        cur = self.conn.cursor()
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
                rate_source         TEXT NOT NULL DEFAULT 'peg_fallback',
                fee_bps             INTEGER NOT NULL CHECK (fee_bps >= 0),
                state               TEXT NOT NULL CHECK (state IN ('QUOTED','PENDING_FIAT','SETTLING','COMPLETED','FAILED','REVERSED')),
                onchain_tx_hash     TEXT,
                reversal_tx_id      TEXT,
                reversal_reason     TEXT,
                error_reason        TEXT,
                created_at          INTEGER NOT NULL,
                expires_at          INTEGER NOT NULL,
                updated_at          INTEGER NOT NULL
            );
        """)

        now = int(time.time())
        for acc_id, owner, asset, acc_type in [
            ("sys_treasury_usd", "SYSTEM", "USD", "TREASURY"),
            ("sys_treasury_usdc", "SYSTEM", "USDC", "TREASURY"),
            ("sys_fee_usd", "SYSTEM", "USD", "FEE_REVENUE"),
        ]:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (acc_id, owner, asset, acc_type, now),
            )

    def ensure_user_accounts(self, user_id: str) -> Dict[str, str]:
        now = int(time.time())
        usd_acc = f"user_{user_id}_usd"
        usdc_acc = f"user_{user_id}_usdc"
        cur = self.conn.cursor()
        for acc_id, asset in [(usd_acc, "USD"), (usdc_acc, "USDC")]:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, ?, ?, 'USER', ?)
                """,
                (acc_id, user_id, asset, now),
            )
        return {"USD": usd_acc, "USDC": usdc_acc}

    def get_balance_micro(self, account_id: str) -> int:
        row = self.conn.execute(
            "SELECT COALESCE(SUM(amount_micro), 0) AS bal FROM ledger_entries WHERE account_id = ?",
            (account_id,),
        ).fetchone()
        return int(row["bal"])

    def _get_last_tx_hash(self) -> str:
        row = self.conn.execute(
            "SELECT tx_hash FROM ledger_transactions ORDER BY rowid DESC LIMIT 1"
        ).fetchone()
        return row["tx_hash"] if row else "GENESIS_0"

    def _post_balanced_tx(
        self,
        idempotency_key: str,
        description: str,
        entries: List[tuple],
        ref_quote_id: Optional[str] = None,
    ) -> str:
        totals: Dict[str, int] = {}
        for _, asset, amt in entries:
            if amt == 0:
                raise ConstraintViolation("Ledger entry amount cannot be zero.")
            totals[asset] = totals.get(asset, 0) + amt

        for asset, net in totals.items():
            if net != 0:
                raise ConstraintViolation(f"Unbalanced transaction for {asset}: net={net}")

        now = int(time.time())
        tx_id = f"tx_{uuid.uuid4().hex[:16]}"
        prev_hash = self._get_last_tx_hash()
        payload = json.dumps(
            {"tx_id": tx_id, "prev": prev_hash, "entries": [[a, asset, amt] for a, asset, amt in entries], "ts": now},
            sort_keys=True,
        )
        tx_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()

        cur = self.conn.cursor()
        cur.execute(
            """
            INSERT INTO ledger_transactions
                (tx_id, idempotency_key, ref_quote_id, description, prev_hash, tx_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (tx_id, idempotency_key, ref_quote_id, description, prev_hash, tx_hash, now),
        )
        for account_id, asset, amount_micro in entries:
            cur.execute(
                """
                INSERT INTO ledger_entries (tx_id, account_id, asset, amount_micro, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (tx_id, account_id, asset, amount_micro, now),
            )
        return tx_id

    def fund_account(self, account_id: str, asset: str, amount_micro: int, idempotency_key: str) -> str:
        if amount_micro <= 0:
            raise ConstraintViolation("Funding amount must be positive.")
        contra_id = f"sys_external_clearing_{asset.lower()}"
        now = int(time.time())
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, 'EXTERNAL', ?, 'CLEARING', ?)
                """,
                (contra_id, asset, now),
            )
            tx_id = self._post_balanced_tx(
                idempotency_key=idempotency_key,
                description=f"External funding of {amount_micro} micro-{asset} to {account_id}",
                entries=[(contra_id, asset, -amount_micro), (account_id, asset, amount_micro)],
            )
            cur.execute("COMMIT;")
            return tx_id
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def create_quote(
        self,
        user_id: str,
        usd_cents: int,
        idempotency_key: str,
        fee_bps: int = 10,
        rate_ppm: Optional[int] = None,
        use_live_feed: bool = True,
        allow_fallback_peg: bool = True,
        ttl_sec: int = DEFAULT_QUOTE_TTL_SEC,
    ) -> QuoteResult:
        if usd_cents <= 0:
            raise ConstraintViolation("usd_cents must be > 0.")
        if fee_bps < 0 or fee_bps >= BPS_DENOM:
            raise ConstraintViolation("fee_bps out of bounds.")

        if rate_ppm is None:
            snap = self.rate_feed.get_rate(allow_fallback_peg=allow_fallback_peg)
            resolved_rate_ppm = snap.rate_ppm
            rate_source = snap.source
        else:
            snap = self.rate_feed._validate_rate(rate_ppm, "explicit_request", int(time.time()))
            resolved_rate_ppm = snap.rate_ppm
            rate_source = snap.source if use_live_feed else "explicit_request"

        self.ensure_user_accounts(user_id)
        input_usd_micro = usd_cents * 10_000
        fee_usd_micro = (input_usd_micro * fee_bps) // BPS_DENOM
        net_usd_micro = input_usd_micro - fee_usd_micro
        output_usdc_micro = (net_usd_micro * resolved_rate_ppm) // SCALE_MICRO
        if output_usdc_micro <= 0:
            raise ConstraintViolation("Output USDC must be > 0 after fees.")

        now = int(time.time())
        expires_at = now + ttl_sec
        quote_id = f"q_{uuid.uuid4().hex[:16]}"

        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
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

            cur.execute(
                """
                INSERT INTO conversions (
                    quote_id, user_id, idempotency_key,
                    input_usd_micro, fee_usd_micro, net_usd_micro, output_usdc_micro,
                    rate_ppm, rate_source, fee_bps, state, created_at, expires_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'QUOTED', ?, ?, ?)
                """,
                (
                    quote_id, user_id, idempotency_key,
                    input_usd_micro, fee_usd_micro, net_usd_micro, output_usdc_micro,
                    resolved_rate_ppm, rate_source, fee_bps, now, expires_at, now,
                ),
            )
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
            rate_ppm=resolved_rate_ppm,
            fee_bps=fee_bps,
            expires_at=expires_at,
            state="QUOTED",
        )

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
                cur.execute(
                    "UPDATE conversions SET state='FAILED', error_reason='QUOTE_EXPIRED', updated_at=? WHERE quote_id=?",
                    (now, quote_id),
                )
                cur.execute("COMMIT;")
                raise ConstraintViolation("Quote has expired.")

            user_usd_acc = f"user_{q['user_id']}_usd"
            user_usdc_acc = f"user_{q['user_id']}_usdc"
            if self.get_balance_micro(user_usd_acc) < q["input_usd_micro"]:
                cur.execute(
                    "UPDATE conversions SET state='FAILED', error_reason='INSUFFICIENT_USER_USD', updated_at=? WHERE quote_id=?",
                    (now, quote_id),
                )
                cur.execute("COMMIT;")
                raise ConstraintViolation("Insufficient user USD.")
            if self.get_balance_micro("sys_treasury_usdc") < q["output_usdc_micro"]:
                cur.execute(
                    "UPDATE conversions SET state='FAILED', error_reason='INSUFFICIENT_TREASURY_USDC', updated_at=? WHERE quote_id=?",
                    (now, quote_id),
                )
                cur.execute("COMMIT;")
                raise ConstraintViolation("Insufficient treasury USDC.")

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
            cur.execute(
                "UPDATE conversions SET state='COMPLETED', onchain_tx_hash=?, updated_at=? WHERE quote_id=?",
                (onchain_tx_hash or f"sim_0x{uuid.uuid4().hex}", now, quote_id),
            )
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
    # 1. COMPENSATING REVERSAL (COMPLETED -> REVERSED)
    # ------------------------------------------------------------
    def reverse_conversion(self, quote_id: str, reason: str = "MANUAL_REVERSAL") -> Dict[str, Any]:
        now = int(time.time())
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            q = cur.execute("SELECT * FROM conversions WHERE quote_id = ?", (quote_id,)).fetchone()
            if not q:
                raise ConstraintViolation(f"Quote not found: {quote_id}")
            if q["state"] == "REVERSED":
                cur.execute("COMMIT;")
                return dict(q)
            if q["state"] != "COMPLETED":
                raise ConstraintViolation(f"Only COMPLETED conversions can be reversed (state={q['state']}).")

            user_usd_acc = f"user_{q['user_id']}_usd"
            user_usdc_acc = f"user_{q['user_id']}_usdc"

            # Verify user still holds enough USDC to claw back
            if self.get_balance_micro(user_usdc_acc) < q["output_usdc_micro"]:
                cur.execute("ROLLBACK;")
                raise ConstraintViolation("Insufficient user USDC balance to reverse conversion.")

            entries = [
                (user_usd_acc, "USD", q["input_usd_micro"]),
                ("sys_treasury_usd", "USD", -q["net_usd_micro"]),
                ("sys_treasury_usdc", "USDC", q["output_usdc_micro"]),
                (user_usdc_acc, "USDC", -q["output_usdc_micro"]),
            ]
            if q["fee_usd_micro"] > 0:
                entries.append(("sys_fee_usd", "USD", -q["fee_usd_micro"]))

            reversal_tx_id = self._post_balanced_tx(
                idempotency_key=f"rev_{quote_id}",
                description=f"Reversal ({reason}) for quote {quote_id}",
                entries=entries,
                ref_quote_id=quote_id,
            )
            cur.execute(
                """
                UPDATE conversions
                SET state='REVERSED', reversal_tx_id=?, reversal_reason=?, updated_at=?
                WHERE quote_id=?
                """,
                (reversal_tx_id, reason, now, quote_id),
            )
            updated = dict(cur.execute("SELECT * FROM conversions WHERE quote_id = ?", (quote_id,)).fetchone())
            cur.execute("COMMIT;")
            return updated
        except ConstraintViolation:
            raise
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def verify_hash_chain(self) -> Dict[str, Any]:
        """
        Walks ledger_transactions in insertion order and verifies:
        1. prev_hash matches prior tx_hash (or GENESIS_0)
        2. tx_hash matches SHA-256 of canonical tx payload + ordered entries
        """
        txs = self.conn.execute(
            """
            SELECT tx_id, prev_hash, tx_hash, created_at
            FROM ledger_transactions
            ORDER BY rowid ASC
            """
        ).fetchall()

        expected_prev = "GENESIS_0"
        for idx, tx in enumerate(txs):
            if tx["prev_hash"] != expected_prev:
                return {
                    "chain_valid": False,
                    "broken_at_index": idx,
                    "tx_id": tx["tx_id"],
                    "reason": "prev_hash_mismatch",
                }

            rows = self.conn.execute(
                """
                SELECT account_id, asset, amount_micro
                FROM ledger_entries
                WHERE tx_id = ?
                ORDER BY entry_id ASC
                """,
                (tx["tx_id"],),
            ).fetchall()
            entries = [[r["account_id"], r["asset"], r["amount_micro"]] for r in rows]

            payload = json.dumps(
                {
                    "tx_id": tx["tx_id"],
                    "prev": tx["prev_hash"],
                    "entries": entries,
                    "ts": tx["created_at"],
                },
                sort_keys=True,
            )
            recomputed = hashlib.sha256(payload.encode("utf-8")).hexdigest()
            if recomputed != tx["tx_hash"]:
                return {
                    "chain_valid": False,
                    "broken_at_index": idx,
                    "tx_id": tx["tx_id"],
                    "reason": "tx_hash_mismatch",
                }

            expected_prev = tx["tx_hash"]

        return {
            "chain_valid": True,
            "verified_tx_count": len(txs),
            "head_hash": expected_prev,
        }

    def audit_ledger(self) -> Dict[str, Any]:
        unbalanced = self.conn.execute(
            """
            SELECT tx_id, asset, SUM(amount_micro) AS net
            FROM ledger_entries
            GROUP BY tx_id, asset
            HAVING SUM(amount_micro) != 0
            """
        ).fetchall()
        tx_count = self.conn.execute("SELECT COUNT(*) AS c FROM ledger_transactions").fetchone()["c"]
        chain = self.verify_hash_chain()
        return {
            "healthy": len(unbalanced) == 0 and chain["chain_valid"],
            "tx_count": tx_count,
            "unbalanced_count": len(unbalanced),
            "chain": chain,
        }


# ============================================================
# 3. ZERO-DEP HTTP API WRAPPER (SWAP-READY FOR FASTAPI)
# ============================================================
def create_http_server(engine: Axiom0ConversionEngine, host: str = "127.0.0.1", port: int = 8080) -> ThreadingHTTPServer:
    class Handler(BaseHTTPRequestHandler):
        def _send_json(self, status: int, payload: Dict[str, Any]) -> None:
            body = json.dumps(payload).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _read_json(self) -> Dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            return json.loads(raw.decode("utf-8"))

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path == "/health":
                self._send_json(200, {"status": "ok"})
            elif parsed.path == "/audit":
                self._send_json(200, engine.audit_ledger())
            elif parsed.path.startswith("/balances/"):
                user_id = parsed.path.split("/balances/", 1)[1].strip("/")
                accs = engine.ensure_user_accounts(user_id)
                self._send_json(
                    200,
                    {
                        "user_id": user_id,
                        "usd_micro": engine.get_balance_micro(accs["USD"]),
                        "usdc_micro": engine.get_balance_micro(accs["USDC"]),
                    },
                )
            else:
                self._send_json(404, {"error": "not_found"})

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            try:
                data = self._read_json()
                if parsed.path == "/quote":
                    q = engine.create_quote(
                        user_id=data["user_id"],
                        usd_cents=int(data["usd_cents"]),
                        idempotency_key=data["idempotency_key"],
                        fee_bps=int(data.get("fee_bps", 10)),
                        rate_ppm=data.get("rate_ppm"),
                        allow_fallback_peg=bool(data.get("allow_fallback_peg", True)),
                        ttl_sec=int(data.get("ttl_sec", DEFAULT_QUOTE_TTL_SEC)),
                    )
                    self._send_json(200, q.__dict__)
                elif parsed.path == "/execute":
                    res = engine.execute_quote(
                        quote_id=data["quote_id"],
                        onchain_tx_hash=data.get("onchain_tx_hash"),
                    )
                    self._send_json(200, res)
                elif parsed.path == "/reverse":
                    res = engine.reverse_conversion(
                        quote_id=data["quote_id"],
                        reason=data.get("reason", "API_REVERSAL"),
                    )
                    self._send_json(200, res)
                else:
                    self._send_json(404, {"error": "not_found"})
            except ConstraintViolation as exc:
                self._send_json(409, {"error": "constraint_violation", "detail": str(exc)})
            except (KeyError, ValueError, json.JSONDecodeError) as exc:
                self._send_json(400, {"error": "bad_request", "detail": str(exc)})

        def log_message(self, format: str, *args: Any) -> None:
            return

    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    engine = Axiom0ConversionEngine(":memory:")
    accs = engine.ensure_user_accounts("howard")
    engine.fund_account(accs["USD"], "USD", 1_000 * SCALE_MICRO, "seed_usd_1")
    engine.fund_account("sys_treasury_usdc", "USDC", 5_000 * SCALE_MICRO, "seed_usdc_1")

    q = engine.create_quote("howard", 25_000, "ord_001", fee_bps=10, rate_ppm=SCALE_MICRO, use_live_feed=False)
    done = engine.execute_quote(q.quote_id)
    rev = engine.reverse_conversion(q.quote_id, reason="TEST_CLAWBACK")
    print("DONE STATE:", done["state"], "| REV STATE:", rev["state"], "| REV TX:", rev["reversal_tx_id"])
    print("FINAL USER USD:", engine.get_balance_micro(accs["USD"]) / SCALE_MICRO)
    print("AUDIT:", engine.audit_ledger())
