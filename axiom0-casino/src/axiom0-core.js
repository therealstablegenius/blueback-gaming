'use strict';
/**
 * AXIOM0 CORE — evidence chain, checkpoint digest, signed verdicts.
 *
 * The verdict contract (the center of the whole design):
 *   checkpoint digest IN  ->  signed verdict OUT
 * A checkpoint digest commits to the exact evidence state (machine,
 * record count, chain head). A verdict is an Ed25519 signature over
 * {checkpointDigest, spinId, decision, reasons}. Settlement may only
 * proceed on a SETTLE verdict whose signature verifies against the
 * published public key and whose digest matches the current evidence.
 *
 * Modes:
 *   live    — requires AXIOM0_VERDICT_PRIVATE_KEY_PEM in the
 *             environment. No key, no verdicts, no settlement.
 *             Fail-closed by design.
 *   sandbox — explicit opt-in (AXIOM0_MODE=sandbox or constructor
 *             option). Generates an ephemeral keypair, labeled
 *             sandbox in every export. Play credits only; a sandbox
 *             verdict proves the mechanism, nothing about production.
 *
 * Zero dependencies. Node crypto only.
 */
const crypto = require('node:crypto');

const FORMAT = 'axiom0-casino-evidence/v1';
const GENESIS_PREV = sha256hex('AXIOM0-CASINO-GENESIS-v1');

/** Deterministic JSON: sorted keys, no undefined/functions/non-finite. */
function canonicalize(value) {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('non-finite number in evidence');
    return JSON.stringify(value);
  }
  if (t === 'string' || t === 'boolean') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalize).join(',') + ']';
  if (t === 'object') {
    const keys = Object.keys(value).sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(value[k])).join(',') + '}';
  }
  throw new TypeError('unserializable value in evidence: ' + t);
}

function sha256hex(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function recordHash(rec) {
  return sha256hex(canonicalize({
    seq: rec.seq, type: rec.type, ts: rec.ts, payload: rec.payload, prevHash: rec.prevHash,
  }));
}

/** Checkpoint digest over an evidence state: machine + count + head. */
function checkpointDigest(machineId, records) {
  const head = records.length ? records[records.length - 1].hash : GENESIS_PREV;
  return sha256hex(canonicalize({ machineId, count: records.length, head }));
}

class EvidenceChain {
  constructor(machineId) {
    if (!machineId || typeof machineId !== 'string') throw new TypeError('machineId required');
    this.machineId = machineId;
    this.records = [];
  }
  get head() { return this.records.length ? this.records[this.records.length - 1].hash : GENESIS_PREV; }
  append(type, payload, ts) {
    const rec = {
      seq: this.records.length,
      type,
      ts: ts || new Date().toISOString(),
      payload,
      prevHash: this.head,
    };
    rec.hash = recordHash(rec);
    this.records.push(rec);
    return rec;
  }
  checkpoint() { return checkpointDigest(this.machineId, this.records); }
  export(extra) {
    return Object.assign({
      format: FORMAT,
      machineId: this.machineId,
      exportedAt: new Date().toISOString(),
      checkpointDigest: this.checkpoint(),
      records: this.records.map((r) => JSON.parse(JSON.stringify(r))),
    }, extra || {});
  }
}

/**
 * Recompute an exported chain from scratch. This is the only trust
 * operation: nothing in the export is believed until it recomputes.
 */
function verifyExport(exported) {
  const errors = [];
  if (!exported || exported.format !== FORMAT) errors.push('unknown export format');
  const records = (exported && exported.records) || [];
  let prev = GENESIS_PREV;
  records.forEach((rec, i) => {
    if (rec.seq !== i) errors.push(`seq gap at index ${i}: got ${rec.seq}`);
    if (rec.prevHash !== prev) errors.push(`prevHash break at seq ${i}`);
    let h;
    try { h = recordHash(rec); } catch (e) { errors.push(`unhashable record at seq ${i}: ${e.message}`); return; }
    if (h !== rec.hash) errors.push(`hash mismatch at seq ${i} (record altered after sealing)`);
    prev = rec.hash;
  });
  if (exported && exported.checkpointDigest !== undefined) {
    const recomputed = checkpointDigest(exported.machineId, records);
    if (recomputed !== exported.checkpointDigest) errors.push('checkpoint digest mismatch');
  }
  return { ok: errors.length === 0, errors, count: records.length, head: prev };
}

/** Verdict signer/verifier. Ed25519 so witnesses verify with public key only. */
class VerdictAuthority {
  constructor({ mode, privateKeyPem } = {}) {
    this.mode = mode || process.env.AXIOM0_MODE || 'live';
    if (this.mode === 'sandbox') {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
      this.privateKey = privateKey;
      this.publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' });
    } else if (this.mode === 'live') {
      const pem = privateKeyPem || process.env.AXIOM0_VERDICT_PRIVATE_KEY_PEM;
      if (!pem) {
        const err = new Error('AXIOM0_VERDICT_PRIVATE_KEY_PEM not set: live mode refuses to issue verdicts (fail-closed)');
        err.code = 'AXIOM0_NO_VERDICT_KEY';
        throw err;
      }
      this.privateKey = crypto.createPrivateKey(pem);
      this.publicKeyPem = crypto.createPublicKey(this.privateKey).export({ type: 'spki', format: 'pem' });
    } else {
      throw new TypeError('unknown AXIOM0 mode: ' + this.mode);
    }
  }
  /** checkpoint digest in -> signed verdict out */
  issue({ checkpointDigest: digest, spinId, decision, reasons }) {
    if (decision !== 'SETTLE' && decision !== 'REFUSE') throw new TypeError('decision must be SETTLE or REFUSE');
    const unsigned = {
      checkpointDigest: digest, spinId, decision,
      reasons: reasons || [], mode: this.mode, issuedAt: new Date().toISOString(),
    };
    const signature = crypto.sign(null, Buffer.from(canonicalize(unsigned), 'utf8'), this.privateKey)
      .toString('base64');
    return Object.assign({}, unsigned, { signature });
  }
}

function verifyVerdict(verdict, publicKeyPem) {
  if (!verdict || !verdict.signature || !publicKeyPem) return false;
  const { signature, ...unsigned } = verdict;
  try {
    return crypto.verify(
      null, Buffer.from(canonicalize(unsigned), 'utf8'),
      crypto.createPublicKey(publicKeyPem), Buffer.from(signature, 'base64'),
    );
  } catch { return false; }
}

module.exports = {
  FORMAT, GENESIS_PREV, canonicalize, sha256hex, recordHash,
  checkpointDigest, EvidenceChain, verifyExport, VerdictAuthority, verifyVerdict,
};
