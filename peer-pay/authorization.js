'use strict';

/**
 * PeerPay authorization layer — who may approve a payout, and proof.
 *
 * Flow:
 *  1. requestPayout({amountCents, recipientId, purpose, requestedBy,
 *     idempotencyKey}) creates a pending approval request.
 *  2. approve(requestId, approverId) records approvals under policy:
 *     approver must be registered, active, within their amount limit,
 *     and (if allowlisted) allowed for that recipient.
 *  3. When policy is met, issueAuthorizedPayout(requestId) returns an
 *     HMAC-signed token binding amount + recipient + idempotencyKey +
 *     approvers + expiry. Tampering with any field breaks the signature.
 *  4. PeerPayClient with an authorizer configured verifies the token
 *     before money moves and records requestId + approvers in the
 *     ledger. The token itself is never stored.
 *
 * Policy defaults (Howard can tighten):
 *  - One approval at or below dualControlAboveCents ($500 default).
 *  - Two distinct approvers above it, and the requester cannot be the
 *    second approver — nobody single-handedly moves big money, not
 *    even the person who asked for it.
 *  - Requests and issued authorizations expire (15 minutes default):
 *    an approval is for this payout, now, not a standing permission.
 *
 * The signing secret comes from the environment/constructor, minimum
 * 32 characters, never a default, never logged, never in chat.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

class AuthorizationError extends Error {
  constructor(message, { code } = {}) {
    super(message);
    this.name = 'AuthorizationError';
    this.code = code || 'PEERPAY_AUTHORIZATION_ERROR';
  }
}

function fail(message, code) {
  throw new AuthorizationError(message, { code });
}

function base64url(buffer) {
  return Buffer.from(buffer).toString('base64url');
}

/* ------------------------------------------------------------------ */
/* Request stores                                                      */
/* ------------------------------------------------------------------ */

class MemoryRequestStore {
  constructor() {
    this.requests = new Map();
  }
  get(requestId) {
    const record = this.requests.get(requestId);
    return record ? structuredClone(record) : null;
  }
  put(record) {
    this.requests.set(record.requestId, structuredClone(record));
    return structuredClone(record);
  }
  all() {
    return [...this.requests.values()].map((r) => structuredClone(r));
  }
}

/** Atomic JSON store; corrupt file refuses to start empty. */
class FileRequestStore {
  constructor(filePath) {
    if (!filePath) fail('FileRequestStore needs a file path.');
    this.filePath = path.resolve(filePath);
    this.requests = new Map();
    if (fs.existsSync(this.filePath)) {
      let parsed;
      try {
        parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      } catch (err) {
        fail(
          `PeerPay authorization store at ${this.filePath} is unreadable; ` +
            'refusing to start empty.',
          'PEERPAY_AUTH_STORE_CORRUPT'
        );
      }
      for (const record of parsed.requests || []) {
        this.requests.set(record.requestId, record);
      }
    }
  }
  get(requestId) {
    const record = this.requests.get(requestId);
    return record ? structuredClone(record) : null;
  }
  put(record) {
    this.requests.set(record.requestId, structuredClone(record));
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp-${process.pid}`;
    fs.writeFileSync(
      tmp,
      JSON.stringify(
        { version: 1, requests: [...this.requests.values()] },
        null,
        2
      )
    );
    fs.renameSync(tmp, this.filePath);
    return structuredClone(record);
  }
  all() {
    return [...this.requests.values()].map((r) => structuredClone(r));
  }
}

/* ------------------------------------------------------------------ */
/* Authorizer                                                          */
/* ------------------------------------------------------------------ */

const DEFAULT_POLICY = Object.freeze({
  dualControlAboveCents: 50000, // $500: above this, two approvers
  requestTtlMs: 15 * 60 * 1000,
  authorizationTtlMs: 15 * 60 * 1000,
});

class Authorizer {
  /**
   * @param {object} options
   * @param {string} options.secret HMAC secret, >= 32 chars, from env.
   * @param {Array} options.approvers [{approverId, maxAmountCents,
   *   recipientAllowlist?: string[]|null, active?: boolean}]
   * @param {object} [options.policy] overrides for DEFAULT_POLICY.
   * @param {object} [options.store] request store (memory default).
   * @param {Function} [options.now] clock returning epoch ms (tests).
   */
  constructor({ secret, approvers, policy = {}, store, now } = {}) {
    if (typeof secret !== 'string' || secret.length < 32) {
      fail(
        'Authorizer needs a signing secret of at least 32 characters ' +
          '(from the environment; there is no default).',
        'PEERPAY_AUTH_SECRET_REQUIRED'
      );
    }
    if (!Array.isArray(approvers) || approvers.length === 0) {
      fail('Authorizer needs at least one registered approver.');
    }
    this.secret = secret;
    this.policy = { ...DEFAULT_POLICY, ...policy };
    this.store = store || new MemoryRequestStore();
    this.now = typeof now === 'function' ? now : () => Date.now();

    this.approvers = new Map();
    for (const approver of approvers) {
      if (!approver?.approverId) fail('Every approver needs an approverId.');
      if (!Number.isInteger(approver.maxAmountCents) || approver.maxAmountCents < 0) {
        fail(`Approver ${approver.approverId} needs an integer maxAmountCents.`);
      }
      this.approvers.set(approver.approverId, {
        approverId: approver.approverId,
        maxAmountCents: approver.maxAmountCents,
        recipientAllowlist: approver.recipientAllowlist || null,
        active: approver.active !== false,
      });
    }
  }

  /**
   * Environment wiring:
   *   PEERPAY_AUTH_SECRET=...            (>= 32 chars)
   *   PEERPAY_APPROVERS=howard:100000,second:50000
   *     (approverId:maxAmountCents, comma-separated)
   *   PEERPAY_AUTH_STORE_PATH=/path/auth.json   (optional, durable)
   *   PEERPAY_DUAL_CONTROL_ABOVE_CENTS=50000    (optional)
   */
  static fromEnvironment(env = process.env) {
    const approvers = String(env.PEERPAY_APPROVERS || '')
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [approverId, maxAmountCents] = entry.split(':');
        return { approverId, maxAmountCents: Number(maxAmountCents) };
      });

    return new Authorizer({
      secret: env.PEERPAY_AUTH_SECRET,
      approvers,
      policy:
        env.PEERPAY_DUAL_CONTROL_ABOVE_CENTS == null
          ? {}
          : {
              dualControlAboveCents: Number(
                env.PEERPAY_DUAL_CONTROL_ABOVE_CENTS
              ),
            },
      store: env.PEERPAY_AUTH_STORE_PATH
        ? new FileRequestStore(env.PEERPAY_AUTH_STORE_PATH)
        : undefined,
    });
  }

  requiredApprovals(amountCents) {
    return amountCents > this.policy.dualControlAboveCents ? 2 : 1;
  }

  requestPayout({
    amountCents,
    recipientId,
    purpose = null,
    requestedBy,
    idempotencyKey,
  } = {}) {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      fail('amountCents must be a positive integer.');
    }
    if (typeof recipientId !== 'string' || recipientId.trim() === '') {
      fail('recipientId is required (direct payout to an onboarded account).');
    }
    if (typeof requestedBy !== 'string' || requestedBy.trim() === '') {
      fail('requestedBy is required: every payout has a named requester.');
    }
    if (
      typeof idempotencyKey !== 'string' ||
      idempotencyKey.trim() === '' ||
      idempotencyKey.length > 255
    ) {
      fail('idempotencyKey must be a non-empty string (max 255 chars).');
    }

    const now = this.now();
    const record = {
      requestId: `authreq_${crypto.randomBytes(12).toString('hex')}`,
      amountCents,
      recipientId: recipientId.trim(),
      purpose: purpose ? String(purpose).slice(0, 140) : null,
      requestedBy: requestedBy.trim(),
      idempotencyKey,
      approvals: [],
      status: 'pending',
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.policy.requestTtlMs).toISOString(),
    };
    return this.store.put(record);
  }

  getRequest(requestId) {
    return this.store.get(requestId);
  }

  approve(requestId, approverId) {
    const record = this.store.get(requestId);
    if (!record) fail(`No authorization request ${requestId}.`, 'PEERPAY_AUTH_NOT_FOUND');
    if (record.status !== 'pending') {
      fail(`Request ${requestId} is ${record.status}, not pending.`);
    }
    if (this.now() > Date.parse(record.expiresAt)) {
      record.status = 'expired';
      this.store.put(record);
      fail(`Request ${requestId} has expired; request it again.`, 'PEERPAY_AUTH_EXPIRED');
    }

    const approver = this.approvers.get(approverId);
    if (!approver) fail(`Approver ${approverId} is not registered.`, 'PEERPAY_APPROVER_UNKNOWN');
    if (!approver.active) fail(`Approver ${approverId} is inactive.`, 'PEERPAY_APPROVER_INACTIVE');
    if (record.amountCents > approver.maxAmountCents) {
      fail(
        `Amount ${record.amountCents} cents exceeds ${approverId}'s ` +
          `approval limit of ${approver.maxAmountCents} cents.`,
        'PEERPAY_APPROVER_LIMIT'
      );
    }
    if (
      approver.recipientAllowlist &&
      !approver.recipientAllowlist.includes(record.recipientId)
    ) {
      fail(
        `${approverId} is not allowed to approve payouts to ${record.recipientId}.`,
        'PEERPAY_APPROVER_RECIPIENT'
      );
    }
    if (record.approvals.some((a) => a.approverId === approverId)) {
      fail(`${approverId} has already approved this request.`, 'PEERPAY_AUTH_DUPLICATE');
    }

    const needed = this.requiredApprovals(record.amountCents);
    if (
      needed > 1 &&
      record.approvals.length >= 1 &&
      approverId === record.requestedBy
    ) {
      fail(
        'Dual control: the requester cannot be the second approver ' +
          'above the dual-control threshold.',
        'PEERPAY_AUTH_DUAL_CONTROL'
      );
    }

    record.approvals.push({
      approverId,
      approvedAt: new Date(this.now()).toISOString(),
    });
    if (record.approvals.length >= needed) record.status = 'approved';
    return this.store.put(record);
  }

  reject(requestId, approverId, reason = null) {
    const record = this.store.get(requestId);
    if (!record) fail(`No authorization request ${requestId}.`, 'PEERPAY_AUTH_NOT_FOUND');
    if (!this.approvers.has(approverId)) {
      fail(`Approver ${approverId} is not registered.`, 'PEERPAY_APPROVER_UNKNOWN');
    }
    if (record.status !== 'pending') {
      fail(`Request ${requestId} is ${record.status}, not pending.`);
    }
    record.status = 'rejected';
    record.rejectedBy = approverId;
    record.rejectionReason = reason ? String(reason).slice(0, 280) : null;
    return this.store.put(record);
  }

  /**
   * Issue the signed authorizedPayout for an approved request.
   * Returns fields ready for prepareIntent plus authorizationToken.
   */
  issueAuthorizedPayout(requestId) {
    const record = this.store.get(requestId);
    if (!record) fail(`No authorization request ${requestId}.`, 'PEERPAY_AUTH_NOT_FOUND');
    if (record.status !== 'approved') {
      fail(
        `Request ${requestId} is ${record.status}; only approved ` +
          'requests can issue an authorized payout.',
        'PEERPAY_AUTH_NOT_APPROVED'
      );
    }

    const now = this.now();
    const payload = {
      v: 1,
      requestId: record.requestId,
      amountCents: record.amountCents,
      recipientId: record.recipientId,
      purpose: record.purpose,
      requestedBy: record.requestedBy,
      idempotencyKey: record.idempotencyKey,
      approverIds: record.approvals.map((a) => a.approverId),
      issuedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.policy.authorizationTtlMs).toISOString(),
    };
    const encoded = base64url(JSON.stringify(payload));
    const signature = base64url(
      crypto.createHmac('sha256', this.secret).update(encoded).digest()
    );

    return Object.freeze({
      amountCents: payload.amountCents,
      recipientId: payload.recipientId,
      purpose: payload.purpose,
      idempotencyKey: payload.idempotencyKey,
      authorizationToken: `${encoded}.${signature}`,
    });
  }

  /**
   * Verify a token's signature and expiry. Returns the bound payload;
   * callers must still match it against the intent being executed.
   */
  verify(token) {
    if (typeof token !== 'string' || !token.includes('.')) {
      fail('Missing or malformed authorization token.', 'PEERPAY_AUTH_TOKEN_INVALID');
    }
    const [encoded, signature] = token.split('.');
    const expected = crypto
      .createHmac('sha256', this.secret)
      .update(encoded)
      .digest();
    let provided;
    try {
      provided = Buffer.from(signature, 'base64url');
    } catch {
      fail('Malformed authorization signature.', 'PEERPAY_AUTH_TOKEN_INVALID');
    }
    if (
      provided.length !== expected.length ||
      !crypto.timingSafeEqual(provided, expected)
    ) {
      fail(
        'Authorization signature does not verify; the approval was ' +
          'tampered with or issued under a different secret.',
        'PEERPAY_AUTH_TOKEN_INVALID'
      );
    }

    let payload;
    try {
      payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    } catch {
      fail('Malformed authorization payload.', 'PEERPAY_AUTH_TOKEN_INVALID');
    }
    if (this.now() > Date.parse(payload.expiresAt)) {
      fail(
        'Authorization has expired; get a fresh approval for this payout.',
        'PEERPAY_AUTH_EXPIRED'
      );
    }
    return Object.freeze(payload);
  }

  /**
   * Verify a token AND that it authorizes exactly this intent —
   * amount, recipient, and idempotency key must all match.
   */
  verifyForIntent(token, intent) {
    const payload = this.verify(token);
    const mismatches = [];
    if (payload.amountCents !== intent.amountCents) mismatches.push('amountCents');
    if (payload.recipientId !== intent.recipient?.id) mismatches.push('recipientId');
    if (payload.idempotencyKey !== intent.idempotencyKey) {
      mismatches.push('idempotencyKey');
    }
    if (mismatches.length > 0) {
      fail(
        `Authorization does not cover this payout (mismatch: ${mismatches.join(', ')}).`,
        'PEERPAY_AUTH_MISMATCH'
      );
    }
    return payload;
  }
}

module.exports = {
  Authorizer,
  AuthorizationError,
  MemoryRequestStore,
  FileRequestStore,
  DEFAULT_POLICY,
};
