"""
AXIOM0 Multi-Asset Provision — "allow any crypto on the market for use."

Extends Howard's Axiom0ConversionEngine from the hard-coded USD/USDC pair to
any registered asset, without rewriting his engine:

  1. AssetRegistry — a registry table any market asset can be listed in
     (symbol, name, kind, scale, network, contract). Registering an asset is
     data, not permission: an asset must also be ENABLED before it can trade.
  2. migrate_ledger_for_multi_asset() — an explicit, opt-in migration. His
     core schema pins accounts.asset and ledger_entries.asset to
     CHECK (asset IN ('USD','USDC')); SQLite cannot widen a CHECK in place,
     so the migration rebuilds both tables with asset REFERENCES
     asset_registry(symbol), copying every row with entry_id preserved so
     the hash chain replays identically (verified after migration).
  3. MultiAssetEngine — quote / execute / reverse for ANY registered pair,
     settled in-ledger through his _post_balanced_tx, integer micro math,
     fee on the input side in the input asset (mirroring his USD/USDC flow).

SETTLEMENT REALITY (unchanged from the base engine): conversions settle as
ledger postings inside Axiom0. No processor adapter, no mainnet path, and no
real-funds movement exists in this codebase. Live market use stays behind
the standing gates: ATTORNEY_OPINION, MONEY_TRANSMITTER_LICENSING,
LICENSED_PROCESSOR_ACCOUNT, HOWARD_LIVE_GO_AHEAD.
"""
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

from axiom0_fx_engine import (
    Axiom0ConversionEngine,
    BPS_DENOM,
    ConstraintViolation,
    SCALE_MICRO,
)

MARKET_GATES = (
    "ATTORNEY_OPINION",
    "MONEY_TRANSMITTER_LICENSING",
    "LICENSED_PROCESSOR_ACCOUNT",
    "HOWARD_LIVE_GO_AHEAD",
)


# --------------------------------------------------------------------------
# Rate feeds for arbitrary pairs. rate_ppm = micro-units of asset_out per
# micro-unit of asset_in, scaled by 1e6 (same convention as the base engine).
# --------------------------------------------------------------------------
class PairRateFeed:
    """Static feed for tests and offline operation: direct pair rates, with
    optional USD-hub derivation from per-asset USD prices."""

    def __init__(
        self,
        pair_rates_ppm: Optional[Dict[Tuple[str, str], int]] = None,
        usd_price_ppm: Optional[Dict[str, int]] = None,
    ):
        self.pair_rates_ppm = dict(pair_rates_ppm or {})
        # usd_price_ppm[symbol] = micro-USD per micro-unit of asset, x1e6.
        self.usd_price_ppm = dict(usd_price_ppm or {"USD": SCALE_MICRO, "USDC": SCALE_MICRO})

    def set_pair_rate(self, asset_in: str, asset_out: str, rate_ppm: int) -> None:
        if rate_ppm <= 0:
            raise ConstraintViolation("rate_ppm must be > 0.")
        self.pair_rates_ppm[(asset_in, asset_out)] = rate_ppm

    def get_rate_ppm(self, asset_in: str, asset_out: str) -> Tuple[int, str]:
        if asset_in == asset_out:
            return SCALE_MICRO, "identity"
        direct = self.pair_rates_ppm.get((asset_in, asset_out))
        if direct:
            return direct, "static_pair"
        inv = self.pair_rates_ppm.get((asset_out, asset_in))
        if inv:
            return (SCALE_MICRO * SCALE_MICRO) // inv, "static_pair_inverse"
        pin = self.usd_price_ppm.get(asset_in)
        pout = self.usd_price_ppm.get(asset_out)
        if pin and pout:
            return (pin * SCALE_MICRO) // pout, "usd_hub_static"
        raise ConstraintViolation(f"No rate available for {asset_in}->{asset_out}.")


# --------------------------------------------------------------------------
# The multi-asset engine.
# --------------------------------------------------------------------------
class MultiAssetEngine(Axiom0ConversionEngine):
    def __init__(self, db_path: str = "axiom0_multi.db", pair_feed: Optional[PairRateFeed] = None, **kwargs: Any):
        super().__init__(db_path=db_path, **kwargs)
        self.pair_feed = pair_feed or PairRateFeed()
        self._init_registry_tables()

    # -- registry -----------------------------------------------------------
    def _init_registry_tables(self) -> None:
        cur = self.conn.cursor()
        cur.executescript("""
            CREATE TABLE IF NOT EXISTS asset_registry (
                symbol            TEXT PRIMARY KEY,
                display_name      TEXT NOT NULL,
                kind              TEXT NOT NULL CHECK (kind IN ('FIAT','STABLE','CRYPTO')),
                scale_micro       INTEGER NOT NULL DEFAULT 1000000,
                network           TEXT NOT NULL DEFAULT '',
                contract_address  TEXT NOT NULL DEFAULT '',
                enabled           INTEGER NOT NULL DEFAULT 0,
                created_at        INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS pair_quotes (
                quote_id         TEXT PRIMARY KEY,
                user_id          TEXT NOT NULL,
                idempotency_key  TEXT UNIQUE NOT NULL,
                asset_in         TEXT NOT NULL,
                asset_out        TEXT NOT NULL,
                input_micro      INTEGER NOT NULL CHECK (input_micro > 0),
                fee_micro        INTEGER NOT NULL CHECK (fee_micro >= 0),
                net_input_micro  INTEGER NOT NULL CHECK (net_input_micro > 0),
                output_micro     INTEGER NOT NULL CHECK (output_micro > 0),
                rate_ppm         INTEGER NOT NULL CHECK (rate_ppm > 0),
                rate_source      TEXT NOT NULL,
                fee_bps          INTEGER NOT NULL CHECK (fee_bps >= 0),
                state            TEXT NOT NULL CHECK (state IN ('QUOTED','COMPLETED','FAILED','REVERSED')),
                ledger_tx_id     TEXT,
                reversal_tx_id   TEXT,
                created_at       INTEGER NOT NULL,
                expires_at       INTEGER NOT NULL,
                updated_at       INTEGER NOT NULL
            );
        """)
        now = int(time.time())
        for symbol, name, kind in [("USD", "US Dollar", "FIAT"), ("USDC", "USD Coin", "STABLE")]:
            cur.execute(
                """
                INSERT OR IGNORE INTO asset_registry
                    (symbol, display_name, kind, scale_micro, network, contract_address, enabled, created_at)
                VALUES (?, ?, ?, ?, '', '', 1, ?)
                """,
                (symbol, name, kind, SCALE_MICRO, now),
            )

    def register_asset(
        self,
        symbol: str,
        display_name: str,
        kind: str = "CRYPTO",
        scale_micro: int = SCALE_MICRO,
        network: str = "",
        contract_address: str = "",
        enabled: bool = False,
    ) -> Dict[str, Any]:
        symbol = symbol.strip().upper()
        if not symbol or len(symbol) > 12 or not symbol.replace("_", "").isalnum():
            raise ConstraintViolation(f"Invalid asset symbol: {symbol!r}")
        if kind not in ("FIAT", "STABLE", "CRYPTO"):
            raise ConstraintViolation(f"Invalid asset kind: {kind!r}")
        now = int(time.time())
        self.conn.execute(
            """
            INSERT INTO asset_registry
                (symbol, display_name, kind, scale_micro, network, contract_address, enabled, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(symbol) DO UPDATE SET
                display_name=excluded.display_name, kind=excluded.kind,
                scale_micro=excluded.scale_micro, network=excluded.network,
                contract_address=excluded.contract_address
            """,
            (symbol, display_name, kind, scale_micro, network, contract_address, 1 if enabled else 0, now),
        )
        return self.get_asset(symbol)

    def get_asset(self, symbol: str) -> Dict[str, Any]:
        row = self.conn.execute(
            "SELECT * FROM asset_registry WHERE symbol = ?", (symbol.strip().upper(),)
        ).fetchone()
        if not row:
            raise ConstraintViolation(f"Asset not registered: {symbol}")
        return dict(row)

    def list_assets(self) -> List[Dict[str, Any]]:
        return [dict(r) for r in self.conn.execute("SELECT * FROM asset_registry ORDER BY symbol").fetchall()]

    def set_asset_enabled(self, symbol: str, enabled: bool) -> None:
        self.get_asset(symbol)
        self.conn.execute(
            "UPDATE asset_registry SET enabled = ? WHERE symbol = ?",
            (1 if enabled else 0, symbol.strip().upper()),
        )

    def _require_tradable(self, symbol: str) -> Dict[str, Any]:
        asset = self.get_asset(symbol)
        if not asset["enabled"]:
            raise ConstraintViolation(f"Asset registered but not enabled for use: {symbol}")
        return asset

    # -- accounts -------------------------------------------------------------
    def _asset_accounts(self, user_id: str, symbol: str) -> Dict[str, str]:
        sym = symbol.lower()
        now = int(time.time())
        accts = {
            "user": f"user_{user_id}_{sym}",
            "treasury": f"sys_treasury_{sym}",
            "fee": f"sys_fee_{sym}",
        }
        cur = self.conn.cursor()
        for acc_id, owner, acc_type in [
            (accts["user"], user_id, "USER"),
            (accts["treasury"], "SYSTEM", "TREASURY"),
            (accts["fee"], "SYSTEM", "FEE_REVENUE"),
        ]:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts (account_id, owner_id, asset, account_type, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (acc_id, owner, symbol, acc_type, now),
            )
        return accts

    # -- pair conversion ------------------------------------------------------
    def quote_pair(
        self,
        user_id: str,
        asset_in: str,
        asset_out: str,
        amount_in_micro: int,
        idempotency_key: str,
        fee_bps: int = 0,
        ttl_sec: int = 60,
    ) -> Dict[str, Any]:
        asset_in = asset_in.strip().upper()
        asset_out = asset_out.strip().upper()
        if asset_in == asset_out:
            raise ConstraintViolation("asset_in and asset_out must differ.")
        if amount_in_micro <= 0:
            raise ConstraintViolation("amount_in_micro must be > 0.")
        if fee_bps < 0 or fee_bps >= BPS_DENOM:
            raise ConstraintViolation("fee_bps out of bounds.")
        self._require_tradable(asset_in)
        self._require_tradable(asset_out)

        existing = self.conn.execute(
            "SELECT * FROM pair_quotes WHERE idempotency_key = ?", (idempotency_key,)
        ).fetchone()
        if existing:
            return dict(existing)

        rate_ppm, rate_source = self.pair_feed.get_rate_ppm(asset_in, asset_out)
        fee_micro = (amount_in_micro * fee_bps) // BPS_DENOM
        net_input = amount_in_micro - fee_micro
        output_micro = (net_input * rate_ppm) // SCALE_MICRO
        if output_micro <= 0:
            raise ConstraintViolation("Quoted output is zero at the current rate.")

        now = int(time.time())
        quote_id = f"pq_{uuid.uuid4().hex[:16]}"
        self.conn.execute(
            """
            INSERT INTO pair_quotes (
                quote_id, user_id, idempotency_key, asset_in, asset_out,
                input_micro, fee_micro, net_input_micro, output_micro,
                rate_ppm, rate_source, fee_bps, state, created_at, expires_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'QUOTED', ?, ?, ?)
            """,
            (quote_id, user_id, idempotency_key, asset_in, asset_out,
             amount_in_micro, fee_micro, net_input, output_micro,
             rate_ppm, rate_source, fee_bps, now, now + ttl_sec, now),
        )
        return dict(self.conn.execute("SELECT * FROM pair_quotes WHERE quote_id = ?", (quote_id,)).fetchone())

    def execute_pair_quote(self, quote_id: str) -> Dict[str, Any]:
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            row = cur.execute("SELECT * FROM pair_quotes WHERE quote_id = ?", (quote_id,)).fetchone()
            if not row:
                raise ConstraintViolation(f"Unknown pair quote: {quote_id}")
            q = dict(row)
            if q["state"] == "COMPLETED":
                cur.execute("COMMIT;")
                return q
            if q["state"] != "QUOTED":
                raise ConstraintViolation(f"Pair quote not executable in state {q['state']}")
            if int(time.time()) > q["expires_at"]:
                cur.execute("UPDATE pair_quotes SET state='FAILED', updated_at=? WHERE quote_id=?",
                            (int(time.time()), quote_id))
                cur.execute("COMMIT;")
                raise ConstraintViolation("Pair quote expired.")

            in_accts = self._asset_accounts(q["user_id"], q["asset_in"])
            out_accts = self._asset_accounts(q["user_id"], q["asset_out"])

            if self.get_balance_micro(in_accts["user"]) < q["input_micro"]:
                raise ConstraintViolation(f"Insufficient user {q['asset_in']} balance.")
            if self.get_balance_micro(out_accts["treasury"]) < q["output_micro"]:
                raise ConstraintViolation(f"Insufficient treasury {q['asset_out']} liquidity.")

            entries = [
                (in_accts["user"], q["asset_in"], -q["input_micro"]),
                (in_accts["treasury"], q["asset_in"], q["net_input_micro"]),
                (out_accts["treasury"], q["asset_out"], -q["output_micro"]),
                (out_accts["user"], q["asset_out"], q["output_micro"]),
            ]
            if q["fee_micro"] > 0:
                entries.append((in_accts["fee"], q["asset_in"], q["fee_micro"]))

            tx_id = self._post_balanced_tx(
                idempotency_key=f"pair_exec_{q['idempotency_key']}",
                description=f"Pair conversion {q['asset_in']}->{q['asset_out']} for {q['user_id']}",
                entries=entries,
                ref_quote_id=quote_id,
            )
            cur.execute(
                "UPDATE pair_quotes SET state='COMPLETED', ledger_tx_id=?, updated_at=? WHERE quote_id=?",
                (tx_id, int(time.time()), quote_id),
            )
            cur.execute("COMMIT;")
            return dict(cur.execute("SELECT * FROM pair_quotes WHERE quote_id = ?", (quote_id,)).fetchone())
        except ConstraintViolation:
            raise
        except Exception:
            cur.execute("ROLLBACK;")
            raise

    def reverse_pair_conversion(self, quote_id: str, reason: str = "MANUAL_REVERSAL") -> Dict[str, Any]:
        cur = self.conn.cursor()
        cur.execute("BEGIN IMMEDIATE;")
        try:
            row = cur.execute("SELECT * FROM pair_quotes WHERE quote_id = ?", (quote_id,)).fetchone()
            if not row:
                raise ConstraintViolation(f"Unknown pair quote: {quote_id}")
            q = dict(row)
            if q["state"] != "COMPLETED":
                raise ConstraintViolation(f"Only COMPLETED pair conversions can be reversed (state={q['state']})")
            in_accts = self._asset_accounts(q["user_id"], q["asset_in"])
            out_accts = self._asset_accounts(q["user_id"], q["asset_out"])
            if self.get_balance_micro(out_accts["user"]) < q["output_micro"]:
                raise ConstraintViolation(f"User no longer holds the {q['asset_out']} to reverse.")
            entries = [
                (out_accts["user"], q["asset_out"], -q["output_micro"]),
                (out_accts["treasury"], q["asset_out"], q["output_micro"]),
                (in_accts["treasury"], q["asset_in"], -q["net_input_micro"]),
                (in_accts["user"], q["asset_in"], q["net_input_micro"]),
            ]
            if q["fee_micro"] > 0:
                entries.append((in_accts["fee"], q["asset_in"], -q["fee_micro"]))
                entries.append((in_accts["user"], q["asset_in"], q["fee_micro"]))
            tx_id = self._post_balanced_tx(
                idempotency_key=f"pair_rev_{q['idempotency_key']}",
                description=f"Reversal of {q['asset_in']}->{q['asset_out']} ({reason})",
                entries=entries,
                ref_quote_id=quote_id,
            )
            cur.execute(
                "UPDATE pair_quotes SET state='REVERSED', reversal_tx_id=?, updated_at=? WHERE quote_id=?",
                (tx_id, int(time.time()), quote_id),
            )
            cur.execute("COMMIT;")
            return dict(cur.execute("SELECT * FROM pair_quotes WHERE quote_id = ?", (quote_id,)).fetchone())
        except ConstraintViolation:
            raise
        except Exception:
            cur.execute("ROLLBACK;")
            raise


# --------------------------------------------------------------------------
# Opt-in schema migration: widen the asset columns from the hard-coded
# CHECK (asset IN ('USD','USDC')) to a registry foreign key. Row-preserving:
# ledger_entries are copied WITH their entry_id values, so the hash chain
# replays identically afterwards (the caller verifies).
# --------------------------------------------------------------------------
def migrate_ledger_for_multi_asset(engine: Axiom0ConversionEngine) -> Dict[str, Any]:
    conn = engine.conn
    sql_row = conn.execute(
        "SELECT sql FROM sqlite_master WHERE type='table' AND name='accounts'"
    ).fetchone()
    if sql_row and "CHECK (asset IN" not in (sql_row["sql"] or ""):
        return {"migrated": False, "reason": "already_multi_asset"}

    # Registry must exist with at least USD/USDC before the FK can hold.
    conn.execute("""
        CREATE TABLE IF NOT EXISTS asset_registry (
            symbol            TEXT PRIMARY KEY,
            display_name      TEXT NOT NULL,
            kind              TEXT NOT NULL CHECK (kind IN ('FIAT','STABLE','CRYPTO')),
            scale_micro       INTEGER NOT NULL DEFAULT 1000000,
            network           TEXT NOT NULL DEFAULT '',
            contract_address  TEXT NOT NULL DEFAULT '',
            enabled           INTEGER NOT NULL DEFAULT 0,
            created_at        INTEGER NOT NULL
        );
    """)
    now = int(time.time())
    for symbol, name, kind in [("USD", "US Dollar", "FIAT"), ("USDC", "USD Coin", "STABLE")]:
        conn.execute(
            "INSERT OR IGNORE INTO asset_registry (symbol, display_name, kind, scale_micro, enabled, created_at) VALUES (?, ?, ?, ?, 1, ?)",
            (symbol, name, kind, SCALE_MICRO, now),
        )

    before_accounts = conn.execute("SELECT COUNT(*) AS c FROM accounts").fetchone()["c"]
    before_entries = conn.execute("SELECT COUNT(*) AS c FROM ledger_entries").fetchone()["c"]

    conn.execute("PRAGMA foreign_keys = OFF;")
    try:
        conn.execute("BEGIN IMMEDIATE;")
        conn.execute("""
            CREATE TABLE accounts_new (
                account_id      TEXT PRIMARY KEY,
                owner_id        TEXT NOT NULL,
                asset           TEXT NOT NULL REFERENCES asset_registry(symbol),
                account_type    TEXT NOT NULL CHECK (account_type IN ('USER', 'TREASURY', 'FEE_REVENUE', 'CLEARING')),
                created_at      INTEGER NOT NULL
            );
        """)
        conn.execute("""
            CREATE TABLE ledger_entries_new (
                entry_id        INTEGER PRIMARY KEY AUTOINCREMENT,
                tx_id           TEXT NOT NULL REFERENCES ledger_transactions(tx_id),
                account_id      TEXT NOT NULL REFERENCES accounts_new(account_id),
                asset           TEXT NOT NULL REFERENCES asset_registry(symbol),
                amount_micro    INTEGER NOT NULL CHECK (amount_micro != 0),
                created_at      INTEGER NOT NULL
            );
        """)
        conn.execute("INSERT INTO accounts_new SELECT * FROM accounts;")
        conn.execute("INSERT INTO ledger_entries_new (entry_id, tx_id, account_id, asset, amount_micro, created_at) "
                     "SELECT entry_id, tx_id, account_id, asset, amount_micro, created_at FROM ledger_entries;")
        conn.execute("DROP TABLE ledger_entries;")
        conn.execute("DROP TABLE accounts;")
        conn.execute("ALTER TABLE accounts_new RENAME TO accounts;")
        conn.execute("ALTER TABLE ledger_entries_new RENAME TO ledger_entries;")
        violations = conn.execute("PRAGMA foreign_key_check;").fetchall()
        if violations:
            raise ConstraintViolation(f"foreign_key_check failed after migration: {len(violations)} violation(s)")
        conn.execute("COMMIT;")
    except Exception:
        try:
            conn.execute("ROLLBACK;")
        except Exception:
            pass
        raise
    finally:
        conn.execute("PRAGMA foreign_keys = ON;")

    after_accounts = conn.execute("SELECT COUNT(*) AS c FROM accounts").fetchone()["c"]
    after_entries = conn.execute("SELECT COUNT(*) AS c FROM ledger_entries").fetchone()["c"]
    if (before_accounts, before_entries) != (after_accounts, after_entries):
        raise ConstraintViolation("Migration row-count mismatch — ledger copy is incomplete.")
    return {"migrated": True, "accounts": after_accounts, "entries": after_entries}


if __name__ == "__main__":
    from axiom0_fx_engine import RateFeedAdapter

    feed = RateFeedAdapter(override_rate_ppm=SCALE_MICRO)
    pair_feed = PairRateFeed(usd_price_ppm={
        "USD": SCALE_MICRO, "USDC": SCALE_MICRO,
        "BTC": 50_000 * SCALE_MICRO,   # $50,000 per BTC (test price)
        "ETH": 3_000 * SCALE_MICRO,    # $3,000 per ETH (test price)
    })
    eng = MultiAssetEngine(":memory:", rate_feed=feed, pair_feed=pair_feed)

    # 1) Base pair still works pre-migration
    eng.ensure_user_accounts("alice")
    eng.fund_account("user_alice_usd", "USD", 1_000 * SCALE_MICRO, "seed_usd")
    eng.fund_account("sys_treasury_usdc", "USDC", 5_000 * SCALE_MICRO, "seed_usdc")
    q0 = eng.create_quote("alice", 10_000, "base_q1", fee_bps=0)
    eng.execute_quote(q0.quote_id)
    head_before = eng.verify_hash_chain()

    # 2) Migrate, prove nothing moved
    mig = migrate_ledger_for_multi_asset(eng)
    head_after = eng.verify_hash_chain()
    assert head_before["head_hash"] == head_after["head_hash"], "chain head changed in migration!"

    # 3) Register the market: BTC + ETH enabled, DOGE listed but NOT enabled
    eng.register_asset("BTC", "Bitcoin", network="bitcoin", enabled=True)
    eng.register_asset("ETH", "Ethereum", network="ethereum", enabled=True)
    eng.register_asset("DOGE", "Dogecoin", network="dogecoin", enabled=False)
    eng._asset_accounts("alice", "BTC")
    eng._asset_accounts("alice", "ETH")
    eng.fund_account("sys_treasury_btc", "BTC", 10 * SCALE_MICRO, "seed_btc")
    eng.fund_account("sys_treasury_eth", "ETH", 100 * SCALE_MICRO, "seed_eth")

    # 4) USD -> BTC ($100 at the $50k test price = 0.002 BTC, 10 bps fee)
    q1 = eng.quote_pair("alice", "USD", "BTC", 100 * SCALE_MICRO, "pq_1", fee_bps=10)
    r1 = eng.execute_pair_quote(q1["quote_id"])
    btc_bal = eng.get_balance_micro("user_alice_btc")
    print("USD->BTC:", r1["state"], "| alice BTC micro:", btc_bal)

    # 5) BTC -> ETH through the USD hub, then reverse the USD->BTC leg
    q2 = eng.quote_pair("alice", "BTC", "ETH", btc_bal // 2, "pq_2", fee_bps=0)
    r2 = eng.execute_pair_quote(q2["quote_id"])
    print("BTC->ETH:", r2["state"], "| alice ETH micro:", eng.get_balance_micro("user_alice_eth"))
    rev2 = eng.reverse_pair_conversion(q2["quote_id"])
    rev = eng.reverse_pair_conversion(q1["quote_id"])
    print("REVERSED:", rev2["state"], "then", rev["state"])

    # 6) Gates: registered-but-disabled and never-registered assets refuse
    for sym in ("DOGE", "LTC"):
        try:
            eng.quote_pair("alice", "USD", sym, 10 * SCALE_MICRO, f"pq_{sym}")
            print(sym, ": NOT BLOCKED (bad)")
        except ConstraintViolation as e:
            print(sym, "blocked:", str(e)[:60])

    audit = eng.audit_ledger()
    print("MIGRATION:", mig, "| AUDIT healthy:", audit["healthy"], "| chain:", audit["chain"]["chain_valid"])
    print("ASSETS:", [(a["symbol"], bool(a["enabled"])) for a in eng.list_assets()])
