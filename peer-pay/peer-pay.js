'use strict';

/**
 * PeerPay — built from the ground up (Howard's call, 2026-12-18).
 *
 * Ledger-first payout core behind the interface in Howard's snippet:
 *   const { PeerPayClient, prepareIntent, fundingPlan, reconcile }
 *     = require('./peer-pay');
 *
 * Layers:
 *  - prepareIntent: pure validation/bounding of an authorized payout.
 *  - fundingPlan:   pure check that available funds cover an intent.
 *  - reconcile:     pure comparison of local ledger vs provider records.
 *  - PeerPayClient: idempotent createPayout over a provider adapter,
 *                   with a durable local ledger record per payout.
 *  - Providers:     SandboxProvider ships today (fake money, direct
 *                   payout to a verified onboarded recipient account).
 *                   Howard decided 2026-12-18: direct payout only —
 *                   no checkout-claim links, checkoutUrl is always null.
 *                   A live provider adapter is a separate, gated unit —
 *                   fromEnvironment() refuses live mode until one exists
 *                   and Howard clears authorization + semantics.
 *
 * Invariants (context/02-architecture.md):
 *  1. Same idempotencyKey never creates two provider payouts.
 *  2. Provider error after send = outcomeUnknown; reconcile, don't retry new.
 *  3. Amounts are integer cents, bounded before any provider call.
 *  4. Direct only: recipient must be a verified onboarded account;
 *     checkoutUrl is always null and a provider returning one is a
 *     contract violation. PeerPay never stores raw bank details.
 *  5. Importing this module reads no secrets and opens no connections.
 *  6. No live key touches this code before a sandbox run passes.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_MIN_CENTS = 1000; // $10.00
const DEFAULT_MAX_CENTS = 100000; // $1,000.00
const SUPPORTED_CURRENCIES = new Set(['USD']);
const PAYOUT_MODE = 'direct';
const PAYOUT_STATUSES = Object.freeze([
  'creating',
  'pending',
  'paid',
  'failed',
  'returned',
  'outcome_unknown',
]);

class PeerPayError extends Error {
  constructor(message, { code, outcomeUnknown = false, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'PeerPayError';
    this.code = code || 'PEERPAY_ERROR';
    this.outcomeUnknown = outcomeUnknown;
  }
}

function inputError(message) {
  return new PeerPayError(message, { code: 'PEERPAY_INPUT_INVALID' });
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function requireIntegerCents(value, field) {
  if (!Number.isInteger(value)) {
    throw inputError(`${field} must be an integer number of cents.`);
  }
  return value;
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/* ------------------------------------------------------------------ */
/* prepareIntent                                                       */
/* ------------------------------------------------------------------ */

function normalizeRecipient(authorizedPayout) {
  const recipientId =
    typeof authorizedPayout.recipientId === 'string'
      ? authorizedPayout.recipientId.trim()
      : '';
  const recipientEmail =
    typeof authorizedPayout.recipientEmail === 'string'
      ? authorizedPayout.recipientEmail.trim().toLowerCase()
      : '';
  const recipientName =
    typeof authorizedPayout.recipientName === 'string'
      ? authorizedPayout.recipientName.trim()
      : '';

  if (!recipientId) {
    throw inputError(
      'Direct payout only: authorizedPayout.recipientId must name a ' +
        'verified onboarded recipient account. An email alone cannot ' +
        'receive a payout.'
    );
  }
  if (recipientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    throw inputError('authorizedPayout.recipientEmail is not a valid email.');
  }
  if (recipientId.length > 128 || recipientName.length > 128) {
    throw inputError('Recipient id/name must be at most 128 characters.');
  }

  return Object.freeze({
    id: recipientId || null,
    email: recipientEmail || null,
    name: recipientName || null,
  });
}

function normalizeMetadata(metadata) {
  if (metadata == null) return Object.freeze({});
  if (!isPlainObject(metadata)) {
    throw inputError('authorizedPayout.metadata must be a plain object.');
  }
  const entries = Object.entries(metadata);
  if (entries.length > 10) {
    throw inputError('authorizedPayout.metadata allows at most 10 keys.');
  }
  const normalized = {};
  for (const [key, value] of entries) {
    if (!['string', 'number', 'boolean'].includes(typeof value)) {
      throw inputError(`metadata.${key} must be a string, number, or boolean.`);
    }
    normalized[key] = String(value).slice(0, 256);
  }
  return Object.freeze(normalized);
}

/**
 * Validate an already-authorized payout and freeze it into an intent.
 * Authorization itself is upstream: this function trusts that the caller
 * was allowed to construct `authorizedPayout`, and checks everything else.
 */
function prepareIntent(authorizedPayout, limits = {}) {
  if (!isPlainObject(authorizedPayout)) {
    throw inputError('authorizedPayout must be an object.');
  }

  const minCents =
    limits.minCents == null ? DEFAULT_MIN_CENTS : limits.minCents;
  const maxCents =
    limits.maxCents == null ? DEFAULT_MAX_CENTS : limits.maxCents;
  requireIntegerCents(minCents, 'limits.minCents');
  requireIntegerCents(maxCents, 'limits.maxCents');
  if (minCents < 0 || maxCents < minCents) {
    throw inputError('Intent limits must satisfy 0 <= minCents <= maxCents.');
  }

  const amountCents = requireIntegerCents(
    authorizedPayout.amountCents,
    'authorizedPayout.amountCents'
  );
  if (amountCents < minCents || amountCents > maxCents) {
    throw inputError(
      `Payout amount ${amountCents} cents is outside the allowed ` +
        `${minCents}-${maxCents} cent range.`
    );
  }

  const currency = String(authorizedPayout.currency || 'USD').toUpperCase();
  if (!SUPPORTED_CURRENCIES.has(currency)) {
    throw inputError(`Currency ${currency} is not supported yet (USD only).`);
  }

  const idempotencyKey = authorizedPayout.idempotencyKey;
  if (
    typeof idempotencyKey !== 'string' ||
    idempotencyKey.trim() === '' ||
    idempotencyKey.length > 255
  ) {
    throw inputError(
      'authorizedPayout.idempotencyKey must be a non-empty string ' +
        '(max 255 chars), stable across retries of the same payout.'
    );
  }

  if (authorizedPayout.mode != null && authorizedPayout.mode !== PAYOUT_MODE) {
    throw inputError(
      `Payout mode "${authorizedPayout.mode}" is not supported: ` +
        'PeerPay is direct payout only.'
    );
  }

  const purpose =
    authorizedPayout.purpose == null
      ? null
      : String(authorizedPayout.purpose).trim().slice(0, 140) || null;

  const recipient = normalizeRecipient(authorizedPayout);
  const metadata = normalizeMetadata(authorizedPayout.metadata);

  // Fingerprint binds the key to one exact payout: reusing the key for a
  // different amount/recipient is a conflict, never a second payout.
  const fingerprint = sha256Hex(
    JSON.stringify({ mode: PAYOUT_MODE, amountCents, currency, recipient })
  );

  return Object.freeze({
    intentId: `intent_${sha256Hex(idempotencyKey).slice(0, 24)}`,
    mode: PAYOUT_MODE,
    idempotencyKey,
    amountCents,
    currency,
    recipient,
    purpose,
    metadata,
    // Signed approval from authorization.js, when present. Carried on
    // the intent for client verification; never stored in the ledger.
    authorizationToken:
      typeof authorizedPayout.authorizationToken === 'string'
        ? authorizedPayout.authorizationToken
        : null,
    limits: Object.freeze({ minCents, maxCents }),
    fingerprint,
  });
}

function validateIntent(intent) {
  if (!isPlainObject(intent)) throw inputError('intent must be an object.');
  // Re-running prepareIntent on the intent's own fields re-checks every
  // bound; a hand-rolled intent cannot skip validation.
  const rebuilt = prepareIntent(
    {
      mode: intent.mode,
      amountCents: intent.amountCents,
      currency: intent.currency,
      idempotencyKey: intent.idempotencyKey,
      recipientId: intent.recipient?.id || undefined,
      recipientEmail: intent.recipient?.email || undefined,
      recipientName: intent.recipient?.name || undefined,
      purpose: intent.purpose || undefined,
      metadata: intent.metadata,
      authorizationToken: intent.authorizationToken || undefined,
    },
    intent.limits || {}
  );
  if (intent.fingerprint && intent.fingerprint !== rebuilt.fingerprint) {
    throw inputError('intent fingerprint does not match its contents.');
  }
  return rebuilt;
}

/* ------------------------------------------------------------------ */
/* fundingPlan                                                         */
/* ------------------------------------------------------------------ */

/**
 * Pure funding check: can available funds cover this intent while keeping
 * `reserveCents` untouched? No provider call, no side effects.
 */
function fundingPlan(intent, { availableCents, reserveCents = 0 } = {}) {
  const checked = validateIntent(intent);
  requireIntegerCents(availableCents, 'availableCents');
  requireIntegerCents(reserveCents, 'reserveCents');
  if (availableCents < 0 || reserveCents < 0) {
    throw inputError('availableCents and reserveCents cannot be negative.');
  }

  const requiredCents = checked.amountCents + reserveCents;
  const shortfallCents = Math.max(0, requiredCents - availableCents);

  return Object.freeze({
    funded: shortfallCents === 0,
    source: 'balance',
    amountCents: checked.amountCents,
    currency: checked.currency,
    availableCents,
    reserveCents,
    requiredCents,
    shortfallCents,
  });
}

/* ------------------------------------------------------------------ */
/* reconcile                                                           */
/* ------------------------------------------------------------------ */

function indexRecords(records, side) {
  if (!Array.isArray(records)) {
    throw inputError(`${side} records must be an array.`);
  }
  const byKey = new Map();
  for (const record of records) {
    const key = record?.idempotencyKey || record?.payoutId;
    if (!key) {
      throw inputError(
        `${side} record is missing both idempotencyKey and payoutId.`
      );
    }
    byKey.set(key, record);
  }
  return byKey;
}

/**
 * Pure comparison of the local ledger against provider records.
 * Matches on idempotencyKey (falling back to payoutId) and reports every
 * disagreement instead of silently picking a winner.
 */
function reconcile(localRecords, providerRecords) {
  const local = indexRecords(localRecords, 'local');
  const provider = indexRecords(providerRecords, 'provider');

  const matched = [];
  const statusMismatches = [];
  const amountMismatches = [];
  const missingAtProvider = [];
  const missingLocally = [];

  for (const [key, localRecord] of local) {
    const providerRecord = provider.get(key);
    if (!providerRecord) {
      // A local record that never reached the provider (still creating /
      // outcome unknown) is exactly what reconciliation must surface.
      missingAtProvider.push(key);
      continue;
    }
    matched.push(key);
    if (localRecord.status !== providerRecord.status) {
      statusMismatches.push({
        key,
        payoutId: providerRecord.payoutId || localRecord.payoutId || null,
        localStatus: localRecord.status || null,
        providerStatus: providerRecord.status || null,
      });
    }
    if (
      Number.isInteger(localRecord.amountCents) &&
      Number.isInteger(providerRecord.amountCents) &&
      localRecord.amountCents !== providerRecord.amountCents
    ) {
      amountMismatches.push({
        key,
        payoutId: providerRecord.payoutId || localRecord.payoutId || null,
        localAmountCents: localRecord.amountCents,
        providerAmountCents: providerRecord.amountCents,
      });
    }
  }
  for (const key of provider.keys()) {
    if (!local.has(key)) missingLocally.push(key);
  }

  const clean =
    statusMismatches.length === 0 &&
    amountMismatches.length === 0 &&
    missingAtProvider.length === 0 &&
    missingLocally.length === 0;

  return Object.freeze({
    clean,
    matched: Object.freeze(matched),
    statusMismatches: Object.freeze(statusMismatches),
    amountMismatches: Object.freeze(amountMismatches),
    missingAtProvider: Object.freeze(missingAtProvider),
    missingLocally: Object.freeze(missingLocally),
  });
}

/* ------------------------------------------------------------------ */
/* Ledger stores                                                       */
/* ------------------------------------------------------------------ */

class MemoryStore {
  constructor() {
    this.records = new Map(); // idempotencyKey -> record
  }
  all() {
    return [...this.records.values()].map((r) => ({ ...r }));
  }
  getByKey(idempotencyKey) {
    const record = this.records.get(idempotencyKey);
    return record ? { ...record } : null;
  }
  getById(payoutId) {
    for (const record of this.records.values()) {
      if (record.payoutId === payoutId) return { ...record };
    }
    return null;
  }
  put(record) {
    this.records.set(record.idempotencyKey, { ...record });
    return { ...record };
  }
}

/**
 * JSON file ledger with atomic replace (write temp + rename), so a crash
 * mid-write cannot truncate the only record of a payout. A corrupt file
 * throws — money records are never silently wiped and restarted empty.
 */
class FileStore {
  constructor(filePath) {
    if (!filePath) throw inputError('FileStore needs a file path.');
    this.filePath = path.resolve(filePath);
    this.records = new Map();
    if (fs.existsSync(this.filePath)) {
      let parsed;
      try {
        parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      } catch (err) {
        throw new PeerPayError(
          `PeerPay ledger at ${this.filePath} is unreadable; refusing to ` +
            'start with an empty ledger.',
          { code: 'PEERPAY_LEDGER_CORRUPT', cause: err }
        );
      }
      for (const record of parsed.records || []) {
        this.records.set(record.idempotencyKey, record);
      }
    }
  }
  all() {
    return [...this.records.values()].map((r) => ({ ...r }));
  }
  getByKey(idempotencyKey) {
    const record = this.records.get(idempotencyKey);
    return record ? { ...record } : null;
  }
  getById(payoutId) {
    for (const record of this.records.values()) {
      if (record.payoutId === payoutId) return { ...record };
    }
    return null;
  }
  put(record) {
    this.records.set(record.idempotencyKey, { ...record });
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp-${process.pid}`;
    fs.writeFileSync(
      tmp,
      JSON.stringify(
        { version: 1, records: [...this.records.values()] },
        null,
        2
      )
    );
    fs.renameSync(tmp, this.filePath);
    return { ...record };
  }
}

/* ------------------------------------------------------------------ */
/* Sandbox provider (fake money)                                       */
/* ------------------------------------------------------------------ */

/**
 * Deterministic in-memory provider for development and tests.
 * Payout ids derive from the idempotency key, the claim URL is a
 * non-routable sandbox address, and no real funds exist anywhere here.
 */
class SandboxProvider {
  constructor({ balanceCents = 1000000, recipients = [] } = {}) {
    requireIntegerCents(balanceCents, 'balanceCents');
    this.balanceCents = balanceCents;
    this.payouts = new Map(); // idempotencyKey -> payout
    this.recipients = new Map(); // recipientId -> {recipientId, status}
    for (const recipientId of recipients) this.registerRecipient(recipientId);
  }

  /** Sandbox stand-in for provider-hosted onboarding + KYC. */
  registerRecipient(recipientId, { status = 'verified' } = {}) {
    if (typeof recipientId !== 'string' || recipientId.trim() === '') {
      throw inputError('registerRecipient needs a recipientId.');
    }
    const recipient = {
      recipientId: recipientId.trim(),
      status,
      requirements: [],
      destinationFingerprint:
        status === 'verified'
          ? `dest_${sha256Hex(recipientId.trim()).slice(0, 16)}`
          : null,
    };
    this.recipients.set(recipient.recipientId, recipient);
    return { ...recipient };
  }

  /**
   * Provider-hosted onboarding session (sandbox): identity, tax, and
   * payout destination are collected on the provider's page, never by
   * PeerPay. Returns the URL the recipient is sent to.
   */
  async createOnboardingSession(recipientId, { returnUrl } = {}) {
    let recipient = this.recipients.get(recipientId);
    if (!recipient) {
      recipient = {
        recipientId,
        status: 'onboarding_started',
        requirements: ['identity', 'tax', 'payout_destination'],
        destinationFingerprint: null,
      };
      this.recipients.set(recipientId, recipient);
    } else if (recipient.status !== 'verified') {
      recipient.status = 'onboarding_started';
    }
    return {
      url: `https://sandbox.peerpay.local/onboard/${recipientId}`,
      returnUrl: returnUrl || null,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    };
  }

  async getRecipientStatus(recipientId) {
    const recipient = this.recipients.get(recipientId);
    return recipient ? { ...recipient } : null;
  }

  /**
   * Test/dev helper simulating the recipient finishing (or failing)
   * provider-hosted onboarding. `destination` is an opaque label the
   * sandbox fingerprints — PeerPay only ever sees the fingerprint.
   */
  completeOnboarding(recipientId, { outcome = 'verified', destination } = {}) {
    const recipient = this.recipients.get(recipientId);
    if (!recipient) throw inputError(`No sandbox recipient ${recipientId}.`);
    recipient.status = outcome;
    recipient.requirements =
      outcome === 'verified' ? [] : ['identity'];
    if (outcome === 'verified') {
      recipient.destinationFingerprint = `dest_${sha256Hex(
        destination || recipientId
      ).slice(0, 16)}`;
    }
    return { ...recipient };
  }

  /** Test/dev helper: recipient changes payout destination at provider. */
  changeDestination(recipientId, destination) {
    const recipient = this.recipients.get(recipientId);
    if (!recipient) throw inputError(`No sandbox recipient ${recipientId}.`);
    recipient.destinationFingerprint = `dest_${sha256Hex(destination).slice(0, 16)}`;
    recipient.status = 'pending_reverification';
    recipient.requirements = ['payout_destination'];
    return { ...recipient };
  }

  async getRecipient(recipientId) {
    const recipient = this.recipients.get(recipientId);
    return recipient ? { ...recipient } : null;
  }

  async getAvailableCents() {
    let committed = 0;
    for (const payout of this.payouts.values()) {
      if (payout.status !== 'failed') committed += payout.amountCents;
    }
    return this.balanceCents - committed;
  }

  async createPayout(intent) {
    const existing = this.payouts.get(intent.idempotencyKey);
    if (existing) return { ...existing };

    const payoutId = `pay_sb_${sha256Hex(intent.idempotencyKey).slice(0, 20)}`;
    const payout = {
      payoutId,
      idempotencyKey: intent.idempotencyKey,
      amountCents: intent.amountCents,
      currency: intent.currency,
      recipientId: intent.recipient.id,
      status: 'pending',
      checkoutUrl: null, // direct payout only: there is no claim link
    };
    this.payouts.set(intent.idempotencyKey, payout);
    return { ...payout };
  }

  async findByIdempotencyKey(idempotencyKey) {
    const payout = this.payouts.get(idempotencyKey);
    return payout ? { ...payout } : null;
  }

  async getPayout(payoutId) {
    for (const payout of this.payouts.values()) {
      if (payout.payoutId === payoutId) return { ...payout };
    }
    return null;
  }

  async listPayouts() {
    return [...this.payouts.values()].map((p) => ({ ...p }));
  }

  /**
   * Test/dev helper: advance a sandbox payout through the direct
   * lifecycle — pending -> paid/failed, paid -> returned. Anything
   * else is rejected so tests cannot invent impossible states.
   */
  settle(payoutId, status = 'paid') {
    const allowed = {
      pending: ['paid', 'failed'],
      paid: ['returned'],
    };
    for (const payout of this.payouts.values()) {
      if (payout.payoutId === payoutId) {
        if (!(allowed[payout.status] || []).includes(status)) {
          throw inputError(
            `Sandbox payout cannot move ${payout.status} -> ${status}.`
          );
        }
        payout.status = status;
        return { ...payout };
      }
    }
    throw inputError(`No sandbox payout ${payoutId}.`);
  }
}

/* ------------------------------------------------------------------ */
/* PeerPayClient                                                       */
/* ------------------------------------------------------------------ */

class PeerPayClient {
  constructor({
    provider,
    store,
    reserveCents = 0,
    now,
    authorizer = null,
    onboarding = null,
  } = {}) {
    if (!provider || typeof provider.createPayout !== 'function') {
      throw inputError('PeerPayClient needs a provider with createPayout().');
    }
    if (typeof provider.getRecipient !== 'function') {
      throw inputError(
        'Direct payout only: provider must implement getRecipient() so ' +
          'onboarded/verified status is checked before money moves.'
      );
    }
    requireIntegerCents(reserveCents, 'reserveCents');
    this.provider = provider;
    this.store = store || new MemoryStore();
    this.reserveCents = reserveCents;
    // When set, every payout must carry a signed authorization token
    // (authorization.js) matching amount + recipient + idempotencyKey.
    this.authorizer = authorizer;
    // When set (onboarding.js), payout eligibility also enforces
    // first-payout limits and destination-change holds.
    this.onboarding = onboarding;
    this.now = typeof now === 'function' ? now : () => new Date().toISOString();
    this.queue = Promise.resolve(); // serializes createPayout critical section
  }

  /**
   * Environment wiring. Sandbox is the default and the only mode today:
   * live mode is refused until a live provider adapter exists and Howard
   * clears the authorization/semantics gates. Secrets, when that day
   * comes, come from the environment — never from chat or files.
   *
   *   PEERPAY_MODE=sandbox                 (default)
   *   PEERPAY_SANDBOX_BALANCE_CENTS=1000000
   *   PEERPAY_STORE_PATH=/path/ledger.json (durable ledger; memory if unset)
   *   PEERPAY_RESERVE_CENTS=0
   *   PEERPAY_SANDBOX_RECIPIENTS=acct_a,acct_b  (seeded verified)
   *   PEERPAY_AUTH_SECRET + PEERPAY_APPROVERS   (enables authorization;
   *     see authorization.js — both or neither, fail closed)
   */
  static fromEnvironment(env = process.env) {
    const mode = String(env.PEERPAY_MODE || 'sandbox').toLowerCase();
    if (mode === 'live') {
      throw new PeerPayError(
        'PeerPay live mode is not configured: no live provider adapter ' +
          'exists yet, and authorization + payout semantics are still ' +
          'open gates. Refusing to pretend otherwise.',
        { code: 'PEERPAY_LIVE_NOT_CONFIGURED' }
      );
    }
    if (mode !== 'sandbox') {
      throw inputError(`Unknown PEERPAY_MODE "${mode}" (expected sandbox).`);
    }

    const balanceCents =
      env.PEERPAY_SANDBOX_BALANCE_CENTS == null
        ? 1000000
        : Number(env.PEERPAY_SANDBOX_BALANCE_CENTS);
    const reserveCents =
      env.PEERPAY_RESERVE_CENTS == null ? 0 : Number(env.PEERPAY_RESERVE_CENTS);

    let authorizer = null;
    const authSecret = env.PEERPAY_AUTH_SECRET;
    const authApprovers = env.PEERPAY_APPROVERS;
    if (Boolean(authSecret) !== Boolean(authApprovers)) {
      throw new PeerPayError(
        'PEERPAY_AUTH_SECRET and PEERPAY_APPROVERS must be set together; ' +
          'refusing a half-configured authorization layer.',
        { code: 'PEERPAY_AUTH_NOT_CONFIGURED' }
      );
    }
    if (authSecret) {
      authorizer = require('./authorization').Authorizer.fromEnvironment(env);
    }

    return new PeerPayClient({
      authorizer,
      provider: new SandboxProvider({
        balanceCents,
        recipients: String(env.PEERPAY_SANDBOX_RECIPIENTS || '')
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean),
      }),
      store: env.PEERPAY_STORE_PATH
        ? new FileStore(env.PEERPAY_STORE_PATH)
        : new MemoryStore(),
      reserveCents,
    });
  }

  createPayout(intent) {
    const run = this.queue.then(() => this.createPayoutLocked(intent));
    // Keep the queue alive after a failure without swallowing it for caller.
    this.queue = run.catch(() => {});
    return run;
  }

  async createPayoutLocked(rawIntent) {
    const intent = validateIntent(rawIntent);

    let authorization = null;
    if (this.authorizer) {
      if (!intent.authorizationToken) {
        throw new PeerPayError(
          'This PeerPay client requires a signed authorization token ' +
            'for every payout.',
          { code: 'PEERPAY_AUTH_REQUIRED' }
        );
      }
      const payload = this.authorizer.verifyForIntent(
        intent.authorizationToken,
        intent
      );
      authorization = {
        requestId: payload.requestId,
        requestedBy: payload.requestedBy,
        approverIds: payload.approverIds,
      };
    }
    const existing = this.store.getByKey(intent.idempotencyKey);

    if (existing) {
      if (existing.fingerprint !== intent.fingerprint) {
        throw new PeerPayError(
          'idempotencyKey was already used for a different payout ' +
            '(amount or recipient changed). Refusing a second payout.',
          { code: 'PEERPAY_IDEMPOTENCY_CONFLICT' }
        );
      }
      if (existing.payoutId) return publicPayout(existing);
      // Record exists but no provider payout id: a previous attempt died
      // mid-flight. Ask the provider before doing anything else.
      const found =
        typeof this.provider.findByIdempotencyKey === 'function'
          ? await this.provider.findByIdempotencyKey(intent.idempotencyKey)
          : null;
      if (found) {
        const completed = this.store.put({
          ...existing,
          payoutId: found.payoutId,
          checkoutUrl: found.checkoutUrl || null,
          status: found.status,
          updatedAt: this.now(),
        });
        return publicPayout(completed);
      }
      throw new PeerPayError(
        'A previous attempt with this idempotencyKey has an unknown ' +
          'outcome and the provider has no record of it. Reconcile ' +
          'manually before retrying.',
        { code: 'PEERPAY_OUTCOME_UNKNOWN', outcomeUnknown: true }
      );
    }

    // Direct only: the destination must be a verified onboarded
    // recipient account at the provider. Checked before the key is
    // burned, so onboarding the recipient lets the same authorized
    // payout succeed under the same key. PeerPay never sees or stores
    // the recipient's bank details — those live with the provider.
    const recipient = await this.provider.getRecipient(intent.recipient.id);
    if (!recipient || !['verified', 'active'].includes(recipient.status)) {
      throw new PeerPayError(
        `Recipient ${intent.recipient.id} is not a verified onboarded ` +
          'account at the provider; refusing direct payout.',
        { code: 'PEERPAY_RECIPIENT_NOT_ONBOARDED' }
      );
    }

    if (this.onboarding) {
      await this.onboarding.assertEligible(
        intent.recipient.id,
        intent.amountCents
      );
    }

    // Funding check before the key is burned: if funds are short, the
    // same authorized payout may succeed later under the same key.
    if (typeof this.provider.getAvailableCents === 'function') {
      const availableCents = await this.provider.getAvailableCents();
      const plan = fundingPlan(intent, {
        availableCents,
        reserveCents: this.reserveCents,
      });
      if (!plan.funded) {
        throw new PeerPayError(
          `Insufficient funds: payout needs ${plan.requiredCents} cents ` +
            `(including reserve), ${plan.availableCents} available, ` +
            `shortfall ${plan.shortfallCents}.`,
          { code: 'PEERPAY_INSUFFICIENT_FUNDS' }
        );
      }
    }

    // Ledger record first: if the process dies during the provider call,
    // the next start sees 'creating' and reconciles instead of re-paying.
    const record = this.store.put({
      idempotencyKey: intent.idempotencyKey,
      intentId: intent.intentId,
      fingerprint: intent.fingerprint,
      amountCents: intent.amountCents,
      currency: intent.currency,
      mode: PAYOUT_MODE,
      recipient: intent.recipient,
      purpose: intent.purpose,
      authorization,
      payoutId: null,
      checkoutUrl: null,
      status: 'creating',
      createdAt: this.now(),
      updatedAt: this.now(),
    });

    let payout;
    try {
      payout = await this.provider.createPayout(intent);
    } catch (err) {
      this.store.put({
        ...record,
        status: 'outcome_unknown',
        updatedAt: this.now(),
      });
      throw new PeerPayError(
        'Provider createPayout failed after send; outcome unknown. ' +
          'Reconcile with the same idempotencyKey before any retry.',
        {
          code:
            typeof err?.code === 'string'
              ? err.code
              : 'PEERPAY_PROVIDER_ERROR',
          outcomeUnknown: true,
          cause: err,
        }
      );
    }

    if (!payout?.payoutId || !payout?.status) {
      this.store.put({
        ...record,
        status: 'outcome_unknown',
        updatedAt: this.now(),
      });
      throw new PeerPayError(
        'Provider returned a payout without payoutId/status; outcome unknown.',
        { code: 'PEERPAY_PROVIDER_ERROR', outcomeUnknown: true }
      );
    }
    if (payout.checkoutUrl != null) {
      this.store.put({
        ...record,
        payoutId: payout.payoutId,
        status: payout.status,
        checkoutUrl: null,
        updatedAt: this.now(),
      });
      throw new PeerPayError(
        'Provider returned a checkoutUrl, but PeerPay is direct ' +
          'payout only; payout recorded, URL withheld.',
        { code: 'PEERPAY_PROVIDER_ERROR', outcomeUnknown: true }
      );
    }

    const completed = this.store.put({
      ...record,
      payoutId: payout.payoutId,
      checkoutUrl: payout.checkoutUrl || null,
      status: payout.status,
      updatedAt: this.now(),
    });
    if (this.onboarding) {
      await this.onboarding.recordPayout(
        intent.recipient.id,
        intent.amountCents,
        payout.payoutId
      );
    }
    return publicPayout(completed);
  }

  async getPayout(payoutId) {
    const record = this.store.getById(payoutId);
    if (!record) return null;
    if (typeof this.provider.getPayout === 'function') {
      const fresh = await this.provider.getPayout(payoutId);
      if (fresh && fresh.status !== record.status) {
        const updated = this.store.put({
          ...record,
          status: fresh.status,
          checkoutUrl: fresh.checkoutUrl || record.checkoutUrl,
          updatedAt: this.now(),
        });
        return publicPayout(updated);
      }
    }
    return publicPayout(record);
  }

  listPayouts() {
    return this.store.all().map(publicPayout);
  }

  /**
   * Compare the local ledger with the provider, apply provider status
   * updates for matched payouts, and return the full report — including
   * anything missing on either side, which needs a human, not a retry.
   */
  async reconcileWithProvider() {
    if (typeof this.provider.listPayouts !== 'function') {
      throw new PeerPayError(
        'Provider cannot list payouts; reconcile() needs provider records.',
        { code: 'PEERPAY_PROVIDER_ERROR' }
      );
    }
    const providerRecords = await this.provider.listPayouts();
    const report = reconcile(this.store.all(), providerRecords);

    for (const mismatch of report.statusMismatches) {
      const record = this.store.getByKey(mismatch.key);
      if (record && mismatch.providerStatus) {
        this.store.put({
          ...record,
          status: mismatch.providerStatus,
          updatedAt: this.now(),
        });
      }
    }
    return report;
  }
}

function publicPayout(record) {
  return Object.freeze({
    payoutId: record.payoutId,
    mode: PAYOUT_MODE,
    checkoutUrl: null,
    status: record.status,
    amountCents: record.amountCents,
    currency: record.currency,
    idempotencyKey: record.idempotencyKey,
  });
}

module.exports = {
  PeerPayClient,
  prepareIntent,
  fundingPlan,
  reconcile,
  SandboxProvider,
  MemoryStore,
  FileStore,
  PeerPayError,
  PAYOUT_MODE,
  PAYOUT_STATUSES,
  DEFAULT_MIN_CENTS,
  DEFAULT_MAX_CENTS,
};
