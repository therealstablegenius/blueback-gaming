'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { Authorizer, FileRequestStore } = require('./authorization');
const {
  PeerPayClient,
  prepareIntent,
  SandboxProvider,
  MemoryStore,
} = require('./peer-pay');
const { createProcessPayout } = require('./process-payout');

const SECRET = 'test-only-secret-at-least-32-characters-long';
const RECIPIENT = 'acct_artist_1';
const LIMITS = { minCents: 1000, maxCents: 100000 };

function makeAuthorizer(overrides = {}) {
  return new Authorizer({
    secret: SECRET,
    approvers: [
      { approverId: 'howard', maxAmountCents: 100000 },
      { approverId: 'second', maxAmountCents: 100000 },
      { approverId: 'limited', maxAmountCents: 10000 },
      {
        approverId: 'scoped',
        maxAmountCents: 100000,
        recipientAllowlist: ['acct_someone_else'],
      },
      { approverId: 'inactive', maxAmountCents: 100000, active: false },
    ],
    ...overrides,
  });
}

function request(authorizer, overrides = {}) {
  return authorizer.requestPayout({
    amountCents: 5000,
    recipientId: RECIPIENT,
    purpose: 'Artist payout',
    requestedBy: 'howard',
    idempotencyKey: 'auth-200',
    ...overrides,
  });
}

test('single approval under the dual-control threshold issues a token', () => {
  const authorizer = makeAuthorizer();
  const req = request(authorizer);
  const approved = authorizer.approve(req.requestId, 'howard');
  assert.equal(approved.status, 'approved');

  const authorized = authorizer.issueAuthorizedPayout(req.requestId);
  assert.equal(authorized.amountCents, 5000);
  assert.equal(authorized.recipientId, RECIPIENT);
  const payload = authorizer.verify(authorized.authorizationToken);
  assert.deepEqual(payload.approverIds, ['howard']);
  assert.equal(payload.requestedBy, 'howard');
});

test('above $500 needs two distinct approvers, requester cannot be second', () => {
  const authorizer = makeAuthorizer();
  const req = request(authorizer, { amountCents: 75000 });

  let record = authorizer.approve(req.requestId, 'second');
  assert.equal(record.status, 'pending'); // one of two

  assert.throws(
    () => authorizer.approve(req.requestId, 'howard'), // requester as second
    (err) => err.code === 'PEERPAY_AUTH_DUAL_CONTROL'
  );
  assert.throws(
    () => authorizer.approve(req.requestId, 'second'),
    (err) => err.code === 'PEERPAY_AUTH_DUPLICATE'
  );
  assert.throws(
    () => authorizer.issueAuthorizedPayout(req.requestId),
    (err) => err.code === 'PEERPAY_AUTH_NOT_APPROVED'
  );

  // Clean dual-control path: requester is ops, two other approvers sign.
  const req2 = request(authorizer, {
    amountCents: 75000,
    idempotencyKey: 'auth-201',
    requestedBy: 'ops',
  });
  authorizer.approve(req2.requestId, 'howard');
  record = authorizer.approve(req2.requestId, 'second');
  assert.equal(record.status, 'approved');
  const payload = authorizer.verify(
    authorizer.issueAuthorizedPayout(req2.requestId).authorizationToken
  );
  assert.deepEqual(payload.approverIds, ['howard', 'second']);
});

test('approver limits, allowlist, inactive, and unknown are enforced', () => {
  const authorizer = makeAuthorizer();
  const req = request(authorizer, { amountCents: 20000 });
  assert.throws(
    () => authorizer.approve(req.requestId, 'limited'),
    (err) => err.code === 'PEERPAY_APPROVER_LIMIT'
  );
  assert.throws(
    () => authorizer.approve(req.requestId, 'scoped'),
    (err) => err.code === 'PEERPAY_APPROVER_RECIPIENT'
  );
  assert.throws(
    () => authorizer.approve(req.requestId, 'inactive'),
    (err) => err.code === 'PEERPAY_APPROVER_INACTIVE'
  );
  assert.throws(
    () => authorizer.approve(req.requestId, 'nobody'),
    (err) => err.code === 'PEERPAY_APPROVER_UNKNOWN'
  );
});

test('tampered or expired tokens do not verify', () => {
  let now = 1_700_000_000_000;
  const authorizer = makeAuthorizer({ now: () => now });
  const req = request(authorizer);
  authorizer.approve(req.requestId, 'howard');
  const { authorizationToken } = authorizer.issueAuthorizedPayout(req.requestId);

  const [encoded, signature] = authorizationToken.split('.');
  const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
  payload.amountCents = 100000; // try to inflate the approval
  const forged = `${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${signature}`;
  assert.throws(
    () => authorizer.verify(forged),
    (err) => err.code === 'PEERPAY_AUTH_TOKEN_INVALID'
  );

  now += 16 * 60 * 1000; // past the 15-minute authorization TTL
  assert.throws(
    () => authorizer.verify(authorizationToken),
    (err) => err.code === 'PEERPAY_AUTH_EXPIRED'
  );
});

test('expired requests cannot be approved; rejected stay rejected', () => {
  let now = 1_700_000_000_000;
  const authorizer = makeAuthorizer({ now: () => now });
  const req = request(authorizer);
  now += 16 * 60 * 1000;
  assert.throws(
    () => authorizer.approve(req.requestId, 'howard'),
    (err) => err.code === 'PEERPAY_AUTH_EXPIRED'
  );

  const req2 = request(authorizer, { idempotencyKey: 'auth-202' });
  const rejected = authorizer.reject(req2.requestId, 'howard', 'Wrong amount');
  assert.equal(rejected.status, 'rejected');
  assert.throws(() => authorizer.approve(req2.requestId, 'howard'), /rejected/);
});

test('secret is required and has no default', () => {
  assert.throws(
    () => new Authorizer({ approvers: [{ approverId: 'a', maxAmountCents: 1 }] }),
    (err) => err.code === 'PEERPAY_AUTH_SECRET_REQUIRED'
  );
  assert.throws(
    () =>
      new Authorizer({
        secret: 'short',
        approvers: [{ approverId: 'a', maxAmountCents: 1 }],
      }),
    (err) => err.code === 'PEERPAY_AUTH_SECRET_REQUIRED'
  );
});

test('end to end: client with authorizer pays only with a matching token', async () => {
  const authorizer = makeAuthorizer();
  const provider = new SandboxProvider({ recipients: [RECIPIENT] });
  const peer = new PeerPayClient({
    provider,
    store: new MemoryStore(),
    authorizer,
  });
  const processPayout = createProcessPayout({ peer, prepareIntent });

  // No token: refused.
  await assert.rejects(
    () =>
      processPayout({
        amountCents: 5000,
        recipientId: RECIPIENT,
        idempotencyKey: 'auth-200',
      }),
    (err) => err.code === 'PEERPAY_AUTH_REQUIRED'
  );

  // Approved token: pays, ledger records approvers, token not stored.
  const req = request(authorizer);
  authorizer.approve(req.requestId, 'howard');
  const authorized = authorizer.issueAuthorizedPayout(req.requestId);
  const result = await processPayout(authorized);
  assert.equal(result.status, 'pending');
  assert.equal(result.checkoutUrl, null);

  const ledger = peer.store.all();
  assert.equal(ledger.length, 1);
  assert.deepEqual(ledger[0].authorization.approverIds, ['howard']);
  assert.equal(JSON.stringify(ledger).includes(authorized.authorizationToken), false);

  // Same token replayed: same payout, not a second one.
  const replay = await processPayout(authorized);
  assert.equal(replay.payoutId, result.payoutId);
  assert.equal((await provider.listPayouts()).length, 1);

  // Token stretched to a different amount: mismatch, refused.
  await assert.rejects(
    () => processPayout({ ...authorized, amountCents: 6000 }),
    (err) => err.code === 'PEERPAY_AUTH_MISMATCH'
  );
});

test('environment wiring is fail-closed on half configuration', () => {
  assert.throws(
    () =>
      PeerPayClient.fromEnvironment({
        PEERPAY_SANDBOX_RECIPIENTS: RECIPIENT,
        PEERPAY_AUTH_SECRET: SECRET,
      }),
    (err) => err.code === 'PEERPAY_AUTH_NOT_CONFIGURED'
  );
  const peer = PeerPayClient.fromEnvironment({
    PEERPAY_SANDBOX_RECIPIENTS: RECIPIENT,
    PEERPAY_AUTH_SECRET: SECRET,
    PEERPAY_APPROVERS: 'howard:100000,second:50000',
  });
  assert.ok(peer.authorizer);
});

test('file request store survives restart with approvals intact', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peerpay-auth-'));
  const storePath = path.join(dir, 'auth.json');
  try {
    const first = makeAuthorizer({ store: new FileRequestStore(storePath) });
    const req = request(first, { amountCents: 75000, requestedBy: 'ops' });
    first.approve(req.requestId, 'howard');

    const restarted = makeAuthorizer({
      store: new FileRequestStore(storePath),
    });
    const record = restarted.approve(req.requestId, 'second');
    assert.equal(record.status, 'approved');
    assert.equal(record.approvals.length, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('confirmed roster: Howard-only, single approval across full range', () => {
  const cfg = require('./config/approvers.json');
  assert.match(cfg.status, /^CONFIRMED by Howard/);
  assert.equal(cfg.approvers.length, 1);
  assert.equal(cfg.approvers[0].approverId, 'howard');
  assert.equal(cfg.approvers[0].maxAmountCents, 100000);
  assert.equal(cfg.policy.dualControlAboveCents, 100000);

  const authorizer = new Authorizer({
    secret: SECRET,
    approvers: cfg.approvers,
    policy: cfg.policy,
  });
  // $750 and $1,000 both issue on Howard's single approval.
  for (const [amountCents, key] of [[75000, 'roster-1'], [100000, 'roster-2']]) {
    const req = authorizer.requestPayout({
      amountCents,
      recipientId: RECIPIENT,
      requestedBy: 'howard',
      idempotencyKey: key,
    });
    assert.equal(authorizer.approve(req.requestId, 'howard').status, 'approved');
    assert.ok(authorizer.issueAuthorizedPayout(req.requestId).authorizationToken);
  }
});
