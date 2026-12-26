import pytest

from axiom0_fx_engine import (
    Axiom0ConversionEngine,
    ConstraintViolation,
    RateFeedAdapter,
    SCALE_MICRO,
)


def _seeded_engine(max_slippage_bps: int = 50, override_rate_ppm: int | None = SCALE_MICRO):
    feed = RateFeedAdapter(
        max_slippage_bps=max_slippage_bps,
        override_rate_ppm=override_rate_ppm,
    )
    eng = Axiom0ConversionEngine(":memory:", rate_feed=feed)
    accs = eng.ensure_user_accounts("howard")
    eng.fund_account(accs["USD"], "USD", 1_000 * SCALE_MICRO, "seed_usd_1")
    eng.fund_account("sys_treasury_usdc", "USDC", 5_000 * SCALE_MICRO, "seed_usdc_1")
    return eng, accs


def test_quote_execute_and_hash_chain_audit():
    eng, accs = _seeded_engine()

    q = eng.create_quote("howard", 25_000, "idem_001", fee_bps=10, use_live_feed=False)
    res = eng.execute_quote(q.quote_id, onchain_tx_hash="0xabc123")

    assert res["state"] == "COMPLETED"
    assert eng.get_balance_micro(accs["USD"]) == 750 * SCALE_MICRO
    assert eng.get_balance_micro(accs["USDC"]) == int(249.75 * SCALE_MICRO)

    audit = eng.audit_ledger()
    assert audit["healthy"] is True
    assert audit["unbalanced_count"] == 0
    assert audit["chain"]["chain_valid"] is True
    assert audit["chain"]["verified_tx_count"] == 3


def test_idempotent_quote_returns_same_quote_id():
    eng, _ = _seeded_engine()

    q1 = eng.create_quote("howard", 10_000, "idem_dup", fee_bps=10, use_live_feed=False)
    q2 = eng.create_quote("howard", 10_000, "idem_dup", fee_bps=10, use_live_feed=False)

    assert q1.quote_id == q2.quote_id


def test_compensating_reversal_restores_balances_and_keeps_chain_valid():
    eng, accs = _seeded_engine()

    q = eng.create_quote("howard", 25_000, "idem_rev", fee_bps=10, use_live_feed=False)
    eng.execute_quote(q.quote_id)

    rev = eng.reverse_conversion(q.quote_id, reason="CHARGEBACK_TEST")
    assert rev["state"] == "REVERSED"
    assert rev["reversal_tx_id"] is not None

    assert eng.get_balance_micro(accs["USD"]) == 1_000 * SCALE_MICRO
    assert eng.get_balance_micro(accs["USDC"]) == 0
    assert eng.get_balance_micro("sys_fee_usd") == 0

    audit = eng.audit_ledger()
    assert audit["healthy"] is True
    assert audit["chain"]["chain_valid"] is True


def test_reversal_blocked_if_user_spent_usdc():
    eng, accs = _seeded_engine()

    q = eng.create_quote("howard", 10_000, "idem_spend", fee_bps=0, use_live_feed=False)
    eng.execute_quote(q.quote_id)

    # Simulate user moving USDC out of ledger
    eng._post_balanced_tx(
        idempotency_key="spend_usdc_1",
        description="Outbound transfer",
        entries=[
            (accs["USDC"], "USDC", -100 * SCALE_MICRO),
            ("sys_treasury_usdc", "USDC", 100 * SCALE_MICRO),
        ],
    )

    with pytest.raises(ConstraintViolation, match="Insufficient user USDC"):
        eng.reverse_conversion(q.quote_id)


def test_slippage_guard_rejects_excess_peg_deviation():
    # 2% deviation (20_000 ppm) exceeds 50 bps (0.50%) guard
    eng, _ = _seeded_engine(max_slippage_bps=50, override_rate_ppm=980_000)

    with pytest.raises(ConstraintViolation, match="Rate guard tripped"):
        eng.create_quote("howard", 10_000, "idem_slip", fee_bps=10)


def test_hash_chain_detects_tampered_ledger_entry():
    eng, _ = _seeded_engine()

    q = eng.create_quote("howard", 10_000, "idem_tamper", fee_bps=10, use_live_feed=False)
    eng.execute_quote(q.quote_id)

    # Temporarily disable trigger-free mutation check by updating a row directly
    eng.conn.execute("UPDATE ledger_entries SET amount_micro = amount_micro + 1 WHERE entry_id = 1")

    chain = eng.verify_hash_chain()
    assert chain["chain_valid"] is False
    assert chain["reason"] == "tx_hash_mismatch"
