'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  RecipientOnboarding,
  FileRecipientStore,
} = require('./onboarding');
const {
  PeerPayClient,
  prepareIntent,
  SandboxProvider,
  MemoryStore,
} = require('./peer-pay');
const { createProcessPayout } = require('./process-payout');

const SECRET = 'test-only-secret-at-least-32-characters-long';
const LIMITS = { minCents: 1000, maxCents: 100000 };

function setup(overrides = {}) {
  const provider = new SandboxProvider();
  const onboarding = new RecipientOnboarding({
    provider,
    secret: SECRET,
    ...overrides,
  });
  return { provider, onboarding };
}

async function onboardVerified(provider, onboarding, email = 'artist@example.com') {
  const { recipient, inviteToken } = onboarding.inviteRecipient({
    email,
    displayName: 'Test Artist',
    invitedBy: 'howard',
  });
  const { onboardingUrl } = await onboarding.acceptInvite(inviteToken);
  assert.match(onboardingUrl, /^https:\/\/sandbox\.peerpay\.local\/onboard\//);
  provider.completeOnboarding(recipient.recipientId, {
    outcome: 'verified',
    destination: 'bank-a',
  });
  const synced = await onboarding.syncStatus(recipient.recipientId);
  assert.equal(synced.status, 'verified');
  return recipient.recipientId;
}

test('invite -> provider-hosted onboarding -> verified -> eligible', async () => {
  const { provider, onboarding } = setup();
  const recipientId = await onboardVerified(provider, onboarding);
  assert.equal(await onboarding.assertEligible(recipientId, 10000), true);
  // No sensitive fields anywhere in our record.
  const stored = JSON.stringify(onboarding.listRecipients());
  assert.equal(/bank|routing|ssn|taxId/i.test(stored), false);
});

test('sensitive fields are rejected, never stored', () => {
  const { onboarding } = setup();
  assert.throws(
    () =>
      onboarding.inviteRecipient({
        email: 'a@example.com',
        invitedBy: 'howard',
        bankAccount: '123456789',
      }),
    (err) => err.code === 'PEERPAY_SENSITIVE_FIELD'
  );
});

test('invite tokens are single-use, signed, and expiring', async () => {
  let now = 1_700_000_000_000;
  const { onboarding } = setup({ now: () => now });
  const { inviteToken } = onboarding.inviteRecipient({
    email: 'a@example.com',
    invitedBy: 'howard',
  });
  await onboarding.acceptInvite(inviteToken);
  await assert.rejects(
    () => onboarding.acceptInvite(inviteToken),
    (err) => err.code === 'PEERPAY_INVITE_CONSUMED'
  );

  const second = onboarding.inviteRecipient({
    email: 'b@example.com',
    invitedBy: 'howard',
  });
  const [encoded, signature] = second.inviteToken.split('.');
  const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
  payload.email = 'attacker@example.com';
  const forged = `${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${signature}`;
  await assert.rejects(
    () => onboarding.acceptInvite(forged),
    (err) => err.code === 'PEERPAY_INVITE_INVALID'
  );

  now += 8 * 24 * 60 * 60 * 1000; // past 7-day invite TTL
  await assert.rejects(
    () => onboarding.acceptInvite(second.inviteToken),
    (err) => err.code === 'PEERPAY_INVITE_EXPIRED'
  );
});

test('duplicate email invites are refused; resume works', async () => {
  const { provider, onboarding } = setup();
  const { recipient, inviteToken } = onboarding.inviteRecipient({
    email: 'Artist@Example.com',
    invitedBy: 'howard',
  });
  assert.throws(
    () =>
      onboarding.inviteRecipient({
        email: 'artist@example.com',
        invitedBy: 'howard',
      }),
    (err) => err.code === 'PEERPAY_RECIPIENT_EXISTS'
  );
  await onboarding.acceptInvite(inviteToken);
  const resumed = await onboarding.resumeOnboarding(recipient.recipientId);
  assert.match(resumed.onboardingUrl, /onboard/);
  provider.completeOnboarding(recipient.recipientId, { outcome: 'restricted' });
  const synced = await onboarding.syncStatus(recipient.recipientId);
  assert.equal(synced.status, 'restricted');
  await assert.rejects(
    () => onboarding.assertEligible(recipient.recipientId, 10000),
    (err) => err.code === 'PEERPAY_RECIPIENT_NOT_VERIFIED'
  );
});

test('end to end: first-payout cap, then full range', async () => {
  const { provider, onboarding } = setup();
  const recipientId = await onboardVerified(provider, onboarding);
  const peer = new PeerPayClient({
    provider,
    store: new MemoryStore(),
    onboarding,
  });
  const processPayout = createProcessPayout({ peer, prepareIntent });

  // First payout above the $250 cap: refused before the key burns.
  await assert.rejects(
    () =>
      processPayout({
        amountCents: 50000,
        recipientId,
        idempotencyKey: 'onb-1',
      }),
    (err) => err.code === 'PEERPAY_FIRST_PAYOUT_LIMIT'
  );
  assert.equal(peer.listPayouts().length, 0);

  const first = await processPayout({
    amountCents: 25000,
    recipientId,
    idempotencyKey: 'onb-2',
  });
  assert.equal(first.status, 'pending');
  assert.equal(onboarding.getRecipient(recipientId).payoutCount, 1);

  // Second payout: full range.
  const second = await processPayout({
    amountCents: 50000,
    recipientId,
    idempotencyKey: 'onb-3',
  });
  assert.equal(second.status, 'pending');
});

test('destination change triggers re-verification + cooling-off hold', async () => {
  let now = 1_700_000_000_000;
  const { provider, onboarding } = setup({ now: () => now });
  const recipientId = await onboardVerified(provider, onboarding);
  await onboarding.recordPayout(recipientId, 10000, 'pay_first');

  // Attacker (or recipient) changes where money lands at the provider.
  provider.changeDestination(recipientId, 'bank-b');
  await assert.rejects(
    () => onboarding.assertEligible(recipientId, 10000),
    (err) => err.code === 'PEERPAY_RECIPIENT_NOT_VERIFIED'
  );

  // Provider re-verifies the new destination, but the hold still runs.
  provider.completeOnboarding(recipientId, {
    outcome: 'verified',
    destination: 'bank-b',
  });
  await assert.rejects(
    () => onboarding.assertEligible(recipientId, 10000),
    (err) => err.code === 'PEERPAY_DESTINATION_HOLD'
  );

  now += 73 * 60 * 60 * 1000; // past the 72-hour hold
  assert.equal(await onboarding.assertEligible(recipientId, 10000), true);
});

test('unverified recipient cannot be paid through the client', async () => {
  const { provider, onboarding } = setup();
  const { recipient, inviteToken } = onboarding.inviteRecipient({
    email: 'pending@example.com',
    invitedBy: 'howard',
  });
  await onboarding.acceptInvite(inviteToken); // started, not verified
  const peer = new PeerPayClient({
    provider,
    store: new MemoryStore(),
    onboarding,
  });
  const processPayout = createProcessPayout({ peer, prepareIntent });
  await assert.rejects(
    () =>
      processPayout({
        amountCents: 10000,
        recipientId: recipient.recipientId,
        idempotencyKey: 'onb-pending',
      }),
    (err) =>
      err.code === 'PEERPAY_RECIPIENT_NOT_ONBOARDED' ||
      err.code === 'PEERPAY_RECIPIENT_NOT_VERIFIED'
  );
});

test('file recipient store survives restart', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peerpay-onb-'));
  const storePath = path.join(dir, 'recipients.json');
  try {
    const provider = new SandboxProvider();
    const first = new RecipientOnboarding({
      provider,
      secret: SECRET,
      store: new FileRecipientStore(storePath),
    });
    const recipientId = await onboardVerified(provider, first);

    const restarted = new RecipientOnboarding({
      provider,
      secret: SECRET,
      store: new FileRecipientStore(storePath),
    });
    assert.equal(restarted.getRecipient(recipientId).status, 'verified');
    assert.equal(await restarted.assertEligible(recipientId, 10000), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
