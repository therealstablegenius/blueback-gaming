'use strict';

/**
 * PeerPay recipient onboarding — how someone becomes a verified
 * recipientId without PeerPay ever touching their bank details.
 *
 * Flow:
 *  1. inviteRecipient({email, displayName, invitedBy}) creates the
 *     recipient record (status 'invited') and a signed, expiring,
 *     single-use invite token.
 *  2. acceptInvite(token) consumes the token and returns a
 *     provider-hosted onboarding session URL. Identity, tax, and
 *     payout destination are collected on the provider's page.
 *  3. syncStatus(recipientId) pulls the provider's verdict:
 *     verified / pending_verification / restricted / rejected, plus
 *     outstanding requirements and a destination fingerprint.
 *  4. assertEligible(recipientId, amountCents) gates payouts:
 *     verified only, first payout capped, destination changes held
 *     for re-verification + a cooling-off period.
 *
 * PeerPay stores only: recipientId, email, display name, status,
 * requirements, destination *fingerprint* (opaque, from provider),
 * and payout counts. Raw bank/tax/identity fields are rejected if
 * anyone tries to pass them in — they belong with the provider.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

class OnboardingError extends Error {
  constructor(message, { code } = {}) {
    super(message);
    this.name = 'OnboardingError';
    this.code = code || 'PEERPAY_ONBOARDING_ERROR';
  }
}

function fail(message, code) {
  throw new OnboardingError(message, { code });
}

const FORBIDDEN_FIELDS = [
  'bankAccount',
  'accountNumber',
  'routingNumber',
  'iban',
  'ssn',
  'taxId',
  'ein',
  'dateOfBirth',
  'dob',
];

function rejectSensitiveFields(input) {
  if (!input || typeof input !== 'object') return;
  for (const field of FORBIDDEN_FIELDS) {
    if (input[field] != null) {
      fail(
        `Field "${field}" must never be sent to PeerPay; identity, tax, ` +
          'and payout destination are collected by the provider only.',
        'PEERPAY_SENSITIVE_FIELD'
      );
    }
  }
}

const DEFAULT_POLICY = Object.freeze({
  firstPayoutMaxCents: 25000, // $250 cap on a recipient's first payout
  destinationChangeHoldMs: 72 * 60 * 60 * 1000, // 3-day cooling-off
  inviteTtlMs: 7 * 24 * 60 * 60 * 1000,
});

/* ------------------------------------------------------------------ */
/* Stores                                                              */
/* ------------------------------------------------------------------ */

class MemoryRecipientStore {
  constructor() {
    this.recipients = new Map();
  }
  get(recipientId) {
    const record = this.recipients.get(recipientId);
    return record ? structuredClone(record) : null;
  }
  getByEmail(email) {
    for (const record of this.recipients.values()) {
      if (record.email === email) return structuredClone(record);
    }
    return null;
  }
  put(record) {
    this.recipients.set(record.recipientId, structuredClone(record));
    return structuredClone(record);
  }
  all() {
    return [...this.recipients.values()].map((r) => structuredClone(r));
  }
}

class FileRecipientStore {
  constructor(filePath) {
    if (!filePath) fail('FileRecipientStore needs a file path.');
    this.filePath = path.resolve(filePath);
    this.recipients = new Map();
    if (fs.existsSync(this.filePath)) {
      let parsed;
      try {
        parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      } catch {
        fail(
          `PeerPay recipient store at ${this.filePath} is unreadable; ` +
            'refusing to start empty.',
          'PEERPAY_ONBOARDING_STORE_CORRUPT'
        );
      }
      for (const record of parsed.recipients || []) {
        this.recipients.set(record.recipientId, record);
      }
    }
  }
  get(recipientId) {
    const record = this.recipients.get(recipientId);
    return record ? structuredClone(record) : null;
  }
  getByEmail(email) {
    for (const record of this.recipients.values()) {
      if (record.email === email) return structuredClone(record);
    }
    return null;
  }
  put(record) {
    this.recipients.set(record.recipientId, structuredClone(record));
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp-${process.pid}`;
    fs.writeFileSync(
      tmp,
      JSON.stringify(
        { version: 1, recipients: [...this.recipients.values()] },
        null,
        2
      )
    );
    fs.renameSync(tmp, this.filePath);
    return structuredClone(record);
  }
  all() {
    return [...this.recipients.values()].map((r) => structuredClone(r));
  }
}

/* ------------------------------------------------------------------ */
/* Onboarding service                                                  */
/* ------------------------------------------------------------------ */

class RecipientOnboarding {
  /**
   * @param {object} options
   * @param {object} options.provider payout provider with
   *   createOnboardingSession(recipientId) and
   *   getRecipientStatus(recipientId).
   * @param {string} options.secret invite-token signing secret >= 32.
   * @param {object} [options.policy] overrides for DEFAULT_POLICY.
   * @param {object} [options.store] recipient store (memory default).
   * @param {Function} [options.now] clock returning epoch ms (tests).
   */
  constructor({ provider, secret, policy = {}, store, now } = {}) {
    if (
      !provider ||
      typeof provider.createOnboardingSession !== 'function' ||
      typeof provider.getRecipientStatus !== 'function'
    ) {
      fail(
        'RecipientOnboarding needs a provider with ' +
          'createOnboardingSession() and getRecipientStatus().'
      );
    }
    if (typeof secret !== 'string' || secret.length < 32) {
      fail(
        'RecipientOnboarding needs a signing secret of at least 32 ' +
          'characters (from the environment; there is no default).',
        'PEERPAY_ONBOARDING_SECRET_REQUIRED'
      );
    }
    this.provider = provider;
    this.secret = secret;
    this.policy = { ...DEFAULT_POLICY, ...policy };
    this.store = store || new MemoryRecipientStore();
    this.now = typeof now === 'function' ? now : () => Date.now();
  }

  sign(payload) {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.secret)
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${signature}`;
  }

  verifyToken(token) {
    if (typeof token !== 'string' || !token.includes('.')) {
      fail('Missing or malformed invite token.', 'PEERPAY_INVITE_INVALID');
    }
    const [encoded, signature] = token.split('.');
    const expected = crypto
      .createHmac('sha256', this.secret)
      .update(encoded)
      .digest();
    const provided = Buffer.from(signature, 'base64url');
    if (
      provided.length !== expected.length ||
      !crypto.timingSafeEqual(provided, expected)
    ) {
      fail('Invite token signature does not verify.', 'PEERPAY_INVITE_INVALID');
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    if (this.now() > Date.parse(payload.expiresAt)) {
      fail('Invite has expired; send a fresh invite.', 'PEERPAY_INVITE_EXPIRED');
    }
    return payload;
  }

  inviteRecipient(input = {}) {
    rejectSensitiveFields(input);
    const { email, displayName, invitedBy } = input;
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      fail('A valid recipient email is required to invite.');
    }
    if (typeof invitedBy !== 'string' || invitedBy.trim() === '') {
      fail('invitedBy is required: every invite has a named sender.');
    }
    if (this.store.getByEmail(normalizedEmail)) {
      fail(
        `A recipient with email ${normalizedEmail} already exists; ` +
          'resume their onboarding instead of re-inviting.',
        'PEERPAY_RECIPIENT_EXISTS'
      );
    }

    const now = this.now();
    const record = {
      recipientId: `rcpt_${crypto.randomBytes(12).toString('hex')}`,
      email: normalizedEmail,
      displayName: displayName ? String(displayName).slice(0, 128) : null,
      invitedBy: invitedBy.trim(),
      status: 'invited',
      requirements: [],
      destinationFingerprint: null,
      destinationChangedAt: null,
      inviteNonce: crypto.randomBytes(12).toString('hex'),
      inviteConsumedAt: null,
      payoutCount: 0,
      firstPayoutAt: null,
      lastPayoutAt: null,
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    };
    this.store.put(record);

    const inviteToken = this.sign({
      v: 1,
      recipientId: record.recipientId,
      email: record.email,
      nonce: record.inviteNonce,
      expiresAt: new Date(now + this.policy.inviteTtlMs).toISOString(),
    });
    return Object.freeze({ recipient: publicRecipient(record), inviteToken });
  }

  /**
   * Consume an invite (single-use) and hand back the provider-hosted
   * onboarding session URL. Re-accepting a consumed invite fails;
   * an interrupted onboarding resumes via resumeOnboarding().
   */
  async acceptInvite(inviteToken, { returnUrl } = {}) {
    const payload = this.verifyToken(inviteToken);
    const record = this.store.get(payload.recipientId);
    if (!record || record.inviteNonce !== payload.nonce) {
      fail('Invite does not match any recipient.', 'PEERPAY_INVITE_INVALID');
    }
    if (record.inviteConsumedAt) {
      fail(
        'Invite already used; resume onboarding instead.',
        'PEERPAY_INVITE_CONSUMED'
      );
    }
    record.inviteConsumedAt = new Date(this.now()).toISOString();
    record.status = 'onboarding_started';
    record.updatedAt = record.inviteConsumedAt;
    this.store.put(record);

    const session = await this.provider.createOnboardingSession(
      record.recipientId,
      { returnUrl }
    );
    return Object.freeze({
      recipient: publicRecipient(record),
      onboardingUrl: session.url,
      sessionExpiresAt: session.expiresAt || null,
    });
  }

  async resumeOnboarding(recipientId, { returnUrl } = {}) {
    const record = this.mustGet(recipientId);
    if (record.status === 'verified') {
      fail(`Recipient ${recipientId} is already verified.`);
    }
    if (record.status === 'rejected') {
      fail(
        `Recipient ${recipientId} was rejected by the provider; ` +
          'a new invite requires a human decision.',
        'PEERPAY_RECIPIENT_REJECTED'
      );
    }
    const session = await this.provider.createOnboardingSession(recipientId, {
      returnUrl,
    });
    record.status = 'onboarding_started';
    record.updatedAt = new Date(this.now()).toISOString();
    this.store.put(record);
    return Object.freeze({
      recipient: publicRecipient(record),
      onboardingUrl: session.url,
      sessionExpiresAt: session.expiresAt || null,
    });
  }

  /**
   * Pull the provider's verdict into our record. A destination
   * fingerprint change on a verified recipient starts the
   * re-verification + cooling-off hold — the classic account-takeover
   * move is changing where the money lands.
   */
  async syncStatus(recipientId) {
    const record = this.mustGet(recipientId);
    const providerStatus = await this.provider.getRecipientStatus(recipientId);
    if (!providerStatus) {
      fail(
        `Provider has no record of recipient ${recipientId}.`,
        'PEERPAY_RECIPIENT_UNKNOWN'
      );
    }

    const previousFingerprint = record.destinationFingerprint;
    const newFingerprint = providerStatus.destinationFingerprint || null;
    const destinationChanged =
      previousFingerprint &&
      newFingerprint &&
      previousFingerprint !== newFingerprint;

    record.status = providerStatus.status;
    record.requirements = providerStatus.requirements || [];
    record.destinationFingerprint = newFingerprint;
    if (destinationChanged) {
      record.destinationChangedAt = new Date(this.now()).toISOString();
      if (record.status === 'verified') {
        record.status = 'pending_reverification';
      }
    }
    record.updatedAt = new Date(this.now()).toISOString();
    this.store.put(record);
    return publicRecipient(record);
  }

  /**
   * Gate called by PeerPayClient before money moves. Throws with a
   * specific code for every ineligible state; returns true if eligible.
   */
  async assertEligible(recipientId, amountCents) {
    const record = this.store.get(recipientId);
    if (!record) {
      // Recipients registered directly at the provider (pre-onboarding
      // era) are the client's getRecipient check's business, not ours.
      return true;
    }
    // Fresh provider verdict before judging.
    await this.syncStatus(recipientId);
    const fresh = this.store.get(recipientId);

    if (fresh.status !== 'verified') {
      fail(
        `Recipient ${recipientId} is ${fresh.status}, not verified` +
          (fresh.requirements.length
            ? ` (outstanding: ${fresh.requirements.join(', ')})`
            : '') +
          '.',
        'PEERPAY_RECIPIENT_NOT_VERIFIED'
      );
    }
    if (fresh.destinationChangedAt) {
      const holdUntil =
        Date.parse(fresh.destinationChangedAt) +
        this.policy.destinationChangeHoldMs;
      if (this.now() < holdUntil) {
        fail(
          `Recipient ${recipientId} changed payout destination; ` +
            `payouts held until ${new Date(holdUntil).toISOString()} ` +
            'for re-verification cooling-off.',
          'PEERPAY_DESTINATION_HOLD'
        );
      }
    }
    if (
      fresh.payoutCount === 0 &&
      amountCents > this.policy.firstPayoutMaxCents
    ) {
      fail(
        `First payout to ${recipientId} is capped at ` +
          `${this.policy.firstPayoutMaxCents} cents; requested ` +
          `${amountCents}.`,
        'PEERPAY_FIRST_PAYOUT_LIMIT'
      );
    }
    return true;
  }

  async recordPayout(recipientId, amountCents, payoutId) {
    const record = this.store.get(recipientId);
    if (!record) return null;
    const nowIso = new Date(this.now()).toISOString();
    record.payoutCount += 1;
    if (!record.firstPayoutAt) record.firstPayoutAt = nowIso;
    record.lastPayoutAt = nowIso;
    record.lastPayoutId = payoutId;
    record.updatedAt = nowIso;
    this.store.put(record);
    return publicRecipient(record);
  }

  getRecipient(recipientId) {
    const record = this.store.get(recipientId);
    return record ? publicRecipient(record) : null;
  }

  listRecipients() {
    return this.store.all().map(publicRecipient);
  }

  mustGet(recipientId) {
    const record = this.store.get(recipientId);
    if (!record) {
      fail(`No recipient ${recipientId}.`, 'PEERPAY_RECIPIENT_UNKNOWN');
    }
    return record;
  }
}

function publicRecipient(record) {
  return Object.freeze({
    recipientId: record.recipientId,
    email: record.email,
    displayName: record.displayName,
    status: record.status,
    requirements: Object.freeze([...(record.requirements || [])]),
    payoutCount: record.payoutCount,
    firstPayoutAt: record.firstPayoutAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}

module.exports = {
  RecipientOnboarding,
  OnboardingError,
  MemoryRecipientStore,
  FileRecipientStore,
  DEFAULT_POLICY,
};
