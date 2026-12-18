'use strict';
/**
 * FLOOR ENGINE — browser port of the AXIOM0 Casino core.
 *
 * Same contract as src/ (Node): evidence chain, checkpoint digest in ->
 * signed verdict out, settlement gate, Oriole witness from export only,
 * Ezmerelda narration from settled records only. The port exists so the
 * phone-first floor runs the REAL gate in the page, not a simulation of
 * it. Primitives come from crypto-lite.js (pure JS, test-verified
 * against node:crypto; signatures interoperable with the Node core).
 *
 * Sandbox honesty: in the browser there is no environment to hold a
 * live verdict key, so the floor is ALWAYS sandbox — an ephemeral
 * Ed25519 keypair generated per session, labeled in the UI and in
 * every export. It proves the mechanism. It is not production custody,
 * and the page says so. Play credits only; not playing for cash.
 */
(function (global) {
  const C = (typeof module !== 'undefined' && module.exports)
    ? require('./crypto-lite.js')
    : global.Axiom0Crypto;

  const FORMAT = 'axiom0-casino-evidence/v1';
  const GENESIS_PREV = C.sha256hex('AXIOM0-CASINO-GENESIS-v1');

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

  // ---------- machine: published math, identical to src/machine.js ----------
  const MACHINE = Object.freeze({
    id: 'oriole-classic-3reel/v1',
    name: 'Oriole Classic',
    reels: 3,
    weights: Object.freeze({ seven: 1, bell: 2, bar: 3, cherry: 5, lemon: 6, blank: 3 }),
    payThree: Object.freeze({ seven: 250, bell: 50, bar: 20, cherry: 10, lemon: 6 }),
    payPair: Object.freeze({ seven: 10, bell: 5, bar: 3, cherry: 2, lemon: 1 }),
    payCherryFirst: 1,
  });
  const TOTAL_WEIGHT = Object.values(MACHINE.weights).reduce((a, b) => a + b, 0);
  const SYMBOLS = Object.keys(MACHINE.weights);

  function multiplierFor(reels) {
    const [a, b, c] = reels;
    if (a === b && b === c) return MACHINE.payThree[a] || 0;
    if (a === b) return MACHINE.payPair[a] || 0;
    if (a === 'cherry') return MACHINE.payCherryFirst;
    return 0;
  }
  function exactRtp() {
    let ev = 0;
    for (const a of SYMBOLS) for (const b of SYMBOLS) for (const c of SYMBOLS) {
      const p = (MACHINE.weights[a] * MACHINE.weights[b] * MACHINE.weights[c]) / TOTAL_WEIGHT ** 3;
      ev += p * multiplierFor([a, b, c]);
    }
    return ev;
  }
  function rtpLabel() {
    return 'exact RTP ' + (exactRtp() * 100).toFixed(2) + '% (enumerated, not simulated)';
  }
  function deriveReels(serverSeedHex, spinId, clientNonce) {
    const reels = [];
    let counter = 0;
    let pool = new Uint8Array(0);
    let poolAt = 0;
    const nextByte = () => {
      if (poolAt >= pool.length) {
        pool = C.hmacSha256(
          C.hexToBytes(serverSeedHex),
          C.utf8(`${spinId}:${clientNonce}:${counter++}`),
        );
        poolAt = 0;
      }
      return pool[poolAt++];
    };
    const limit = 256 - (256 % TOTAL_WEIGHT);
    for (let r = 0; r < MACHINE.reels; r++) {
      let byte;
      do { byte = nextByte(); } while (byte >= limit);
      let pick = byte % TOTAL_WEIGHT;
      for (const sym of SYMBOLS) {
        if (pick < MACHINE.weights[sym]) { reels.push(sym); break; }
        pick -= MACHINE.weights[sym];
      }
    }
    return reels;
  }
  function payoutFor(reels, bet) {
    if (!Number.isInteger(bet) || bet <= 0) throw new TypeError('bet must be a positive integer (play credits)');
    return multiplierFor(reels) * bet;
  }
  function classify(bet, payout) {
    if (payout > bet) return 'net-win';
    if (payout === bet) return 'push';
    if (payout > 0) return 'partial-return-net-loss';
    return 'loss';
  }

  // ---------- evidence chain ----------
  function recordHash(rec) {
    return C.sha256hex(canonicalize({
      seq: rec.seq, type: rec.type, ts: rec.ts, payload: rec.payload, prevHash: rec.prevHash,
    }));
  }
  function checkpointDigest(machineId, records) {
    const head = records.length ? records[records.length - 1].hash : GENESIS_PREV;
    return C.sha256hex(canonicalize({ machineId, count: records.length, head }));
  }
  class EvidenceChain {
    constructor(machineId) {
      this.machineId = machineId;
      this.records = [];
    }
    get head() { return this.records.length ? this.records[this.records.length - 1].hash : GENESIS_PREV; }
    append(type, payload, ts) {
      const rec = {
        seq: this.records.length, type,
        ts: ts || new Date().toISOString(),
        payload, prevHash: this.head,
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
      if (checkpointDigest(exported.machineId, records) !== exported.checkpointDigest) {
        errors.push('checkpoint digest mismatch');
      }
    }
    return { ok: errors.length === 0, errors, count: records.length, head: prev };
  }

  // ---------- verdict authority (sandbox ephemeral in browser) ----------
  class VerdictAuthority {
    constructor({ seed } = {}) {
      this.mode = 'sandbox';
      const kp = C.ed25519Keypair(seed);
      this.seed = kp.seed;
      this.publicKey = kp.publicKey;
      this.publicKeyHex = C.bytesToHex(kp.publicKey);
    }
    issue({ checkpointDigest: digest, spinId, decision, reasons }) {
      if (decision !== 'SETTLE' && decision !== 'REFUSE') throw new TypeError('decision must be SETTLE or REFUSE');
      const unsigned = {
        checkpointDigest: digest, spinId, decision,
        reasons: reasons || [], mode: this.mode, issuedAt: new Date().toISOString(),
      };
      const signature = C.bytesToBase64(
        C.ed25519Sign(C.utf8(canonicalize(unsigned)), this.seed, this.publicKey),
      );
      return Object.assign({}, unsigned, { signature });
    }
  }
  function verifyVerdict(verdict, publicKeyHex) {
    if (!verdict || !verdict.signature || !publicKeyHex) return false;
    const unsigned = Object.assign({}, verdict);
    const signature = unsigned.signature;
    delete unsigned.signature;
    try {
      return C.ed25519Verify(
        C.base64ToBytes(signature),
        C.utf8(canonicalize(unsigned)),
        C.hexToBytes(publicKeyHex),
      );
    } catch { return false; }
  }

  // ---------- settlement gate (mirrors src/settlement.js) ----------
  class CasinoFloor {
    constructor({ startingBalance = 1000, seedSource, verdictSeed } = {}) {
      this.authority = new VerdictAuthority({ seed: verdictSeed });
      this.mode = 'sandbox';
      this.chain = new EvidenceChain(MACHINE.id);
      this.balance = startingBalance;
      this.pending = new Map();
      this.settled = new Set();
      this.frozen = false;
      this.spinCounter = 0;
      this.seedSource = seedSource || (() => C.bytesToHex(C.randomBytes(32)));
      this.chain.append('SESSION_OPEN', {
        machineId: MACHINE.id, machineName: MACHINE.name, rtp: rtpLabel(),
        mode: this.mode, startingBalance, currency: 'play-credits',
        verdictPublicKeyHex: this.authority.publicKeyHex,
        verdictKeyCustody: 'ephemeral sandbox key, generated in this browser session',
      });
    }
    commitSpin({ bet, clientNonce = 'player' } = {}) {
      if (this.frozen) throw new Error('floor frozen: evidence discrepancy unresolved');
      if (!Number.isInteger(bet) || bet <= 0) throw new TypeError('bet must be a positive integer (play credits)');
      if (bet > this.balance) throw new Error('insufficient play-credit balance');
      const spinId = 'spin-' + (++this.spinCounter);
      const serverSeed = this.seedSource();
      const seedHash = C.sha256hex(serverSeed);
      this.balance -= bet;
      this.pending.set(spinId, { bet, clientNonce, serverSeed, seedHash });
      const rec = this.chain.append('COMMIT', {
        spinId, bet, clientNonce, seedHash, balanceAfter: this.balance,
      });
      return { spinId, seedHash, commitSeq: rec.seq, balance: this.balance };
    }
    revealAndSettle(spinId, claim) {
      const pend = this.pending.get(spinId);
      if (!pend) throw new Error('unknown or already-resolved spin: ' + spinId);
      if (this.settled.has(spinId)) throw new Error('spin already settled: ' + spinId);
      const reels = deriveReels(pend.serverSeed, spinId, pend.clientNonce);
      this.chain.append('REVEAL', { spinId, serverSeed: pend.serverSeed, reels });
      const reasons = [];
      const chainCheck = verifyExport(this.chain.export());
      if (!chainCheck.ok) reasons.push('evidence chain failed recomputation: ' + chainCheck.errors.join('; '));
      if (C.sha256hex(pend.serverSeed) !== pend.seedHash) reasons.push('revealed seed does not match commitment');
      const payout = payoutFor(reels, pend.bet);
      if (claim) {
        if (claim.reels && JSON.stringify(claim.reels) !== JSON.stringify(reels)) {
          reasons.push(`cabinet claimed reels ${claim.reels} but record derives ${reels}`);
        }
        if (claim.payout !== undefined && claim.payout !== payout) {
          reasons.push(`cabinet claimed payout ${claim.payout} but published math derives ${payout}`);
        }
      }
      const digest = this.chain.checkpoint();
      const brokenChain = reasons.some((r) => r.startsWith('evidence chain'));
      const verdict = this.authority.issue({
        checkpointDigest: digest, spinId,
        decision: reasons.length ? 'REFUSE' : 'SETTLE', reasons,
      });
      this.pending.delete(spinId);
      this.settled.add(spinId);
      if (verdict.decision === 'SETTLE') {
        this.balance += payout;
        const rec = this.chain.append('SETTLEMENT', {
          spinId, bet: pend.bet, reels, payout, net: payout - pend.bet,
          classification: classify(pend.bet, payout),
          balanceAfter: this.balance, checkpointDigest: digest, verdict,
        });
        return { settled: true, spinId, reels, payout, net: payout - pend.bet, balance: this.balance, verdict, record: rec };
      }
      if (brokenChain) this.frozen = true;
      else this.balance += pend.bet;
      const rec = this.chain.append('REFUSAL', {
        spinId, bet: pend.bet, reels, payout: 0, escrowRefunded: !brokenChain,
        floorFrozen: brokenChain, balanceAfter: this.balance,
        checkpointDigest: digest, verdict,
      });
      return { settled: false, spinId, reels, payout: 0, reasons, balance: this.balance, verdict, record: rec };
    }
    exportEvidence() {
      return this.chain.export({
        mode: this.mode,
        verdictPublicKeyHex: this.authority.publicKeyHex,
        verdictKeyCustody: 'ephemeral sandbox key, generated in the browser session that produced this export',
      });
    }
  }

  // ---------- the Oriole: witness from export only ----------
  function witness(exported) {
    const reasons = [];
    const chain = verifyExport(exported);
    if (!chain.ok) reasons.push(...chain.errors);
    const records = (exported && exported.records) || [];
    const publicKeyHex = exported && exported.verdictPublicKeyHex;
    if (!publicKeyHex) reasons.push('no verdict public key in export: verdicts cannot be verified');
    const commits = new Map();
    const reveals = new Map();
    let balance = null;
    let settlements = 0;
    let refusals = 0;
    records.forEach((rec, idx) => {
      const p = rec.payload || {};
      if (rec.type === 'SESSION_OPEN') {
        balance = p.startingBalance;
        if (p.verdictPublicKeyHex && publicKeyHex && p.verdictPublicKeyHex !== publicKeyHex) {
          reasons.push('export public key differs from session-open key');
        }
      } else if (rec.type === 'COMMIT') {
        commits.set(p.spinId, p);
        if (balance !== null) {
          balance -= p.bet;
          if (p.balanceAfter !== balance) reasons.push(`escrow balance mismatch at ${p.spinId}`);
        }
      } else if (rec.type === 'REVEAL') {
        reveals.set(p.spinId, p);
        const commit = commits.get(p.spinId);
        if (!commit) reasons.push(`reveal without commitment: ${p.spinId}`);
        else {
          if (C.sha256hex(p.serverSeed) !== commit.seedHash) {
            reasons.push(`revealed seed does not match commitment: ${p.spinId}`);
          }
          const derived = deriveReels(p.serverSeed, p.spinId, commit.clientNonce);
          if (JSON.stringify(derived) !== JSON.stringify(p.reels)) {
            reasons.push(`reels do not derive from revealed seed: ${p.spinId}`);
          }
        }
      } else if (rec.type === 'SETTLEMENT' || rec.type === 'REFUSAL') {
        const commit = commits.get(p.spinId);
        const reveal = reveals.get(p.spinId);
        if (!commit || !reveal) { reasons.push(`${rec.type} without commit/reveal: ${p.spinId}`); return; }
        const expectedDigest = checkpointDigest(exported.machineId, records.slice(0, idx));
        if (p.checkpointDigest !== expectedDigest) reasons.push(`checkpoint digest mismatch at ${p.spinId}`);
        if (!p.verdict || p.verdict.checkpointDigest !== expectedDigest) {
          reasons.push(`verdict not bound to checkpoint at ${p.spinId}`);
        } else if (publicKeyHex && !verifyVerdict(p.verdict, publicKeyHex)) {
          reasons.push(`verdict signature invalid at ${p.spinId}`);
        }
        if (rec.type === 'SETTLEMENT') {
          settlements++;
          if (!p.verdict || p.verdict.decision !== 'SETTLE') reasons.push(`settlement without SETTLE verdict: ${p.spinId}`);
          const expectedPayout = payoutFor(reveal.reels, commit.bet);
          if (p.payout !== expectedPayout) {
            reasons.push(`payout ${p.payout} != published-math payout ${expectedPayout} at ${p.spinId}`);
          }
          if (p.classification !== classify(commit.bet, p.payout)) {
            reasons.push(`dishonest net classification at ${p.spinId}`);
          }
          if (balance !== null) {
            balance += p.payout;
            if (p.balanceAfter !== balance) reasons.push(`settlement balance mismatch at ${p.spinId}`);
          }
        } else {
          refusals++;
          if (!p.verdict || p.verdict.decision !== 'REFUSE') reasons.push(`refusal without REFUSE verdict: ${p.spinId}`);
          if (p.payout !== 0) reasons.push(`refusal paid out at ${p.spinId}`);
          if (balance !== null && p.escrowRefunded) {
            balance += commit.bet;
            if (p.balanceAfter !== balance) reasons.push(`refund balance mismatch at ${p.spinId}`);
          }
        }
      }
    });
    return {
      state: reasons.length ? 'SILENT' : 'SINGS',
      reasons,
      checked: { records: records.length, settlements, refusals, finalBalance: balance },
    };
  }

  // ---------- Ezmerelda: settled records only (mirrors src/ezmerelda.js) ----------
  const BANNED = [
    /\bdue\b/i, /\boverdue\b/i, /\bhot\b/i, /\bstreak\b/i, /on fire/i,
    /heating up/i, /ready to (pay|hit|pop|drop)/i, /about to (pay|hit|pop|drop)/i,
    /building up to/i, /luck is turning/i, /your luck/i, /feel(ing)? (it|a win) coming/i,
    /one more (spin|bet|round|pull)/i, /another (spin|bet|round|pull)/i,
    /spin again/i, /play again/i, /keep (going|spinning|playing|betting|pulling)/i,
    /(do not|don't|never) stop/i, /(do not|don't) walk away/i, /stay and play/i,
    /just one more/i,
    /\b(double|triple|increase|raise|bump|up|boost)\b[^.!?]{0,24}\b(bet|wager|stake)\b/i,
    /\b(bet|wager)\b[^.!?]{0,16}\b(more|bigger|higher|double|triple)\b/i,
    /bet (more|bigger|higher)/i, /bigger bet/i, /raise (your|the) bet/i,
    /bet it all/i, /all[ -]in/i, /go big/i, /max bet/i,
    /chase/i, /win it back/i, /get (it|your money|those credits) back/i,
    /recover your (losses|credits|money)/i, /make up for (it|that|the loss)/i,
    /next (spin|one|bet|pull) (pays|wins|hits|will|is)/i,
    /(jackpot|big win|win|hit) (is|'s) coming/i, /jackpot is (close|near|yours)/i,
    /guarantee/i, /can't lose/i, /cannot lose/i, /no way to lose/i,
    /sure thing/i, /certain to win/i, /bound to win/i, /you('ll| will) win/i,
    /almost had/i, /so close/i,
  ];
  function isSafeLine(text) {
    if (typeof text !== 'string' || text.trim().length < 3 || text.length > 240) return false;
    return !BANNED.some((re) => re.test(text));
  }
  function narrate(settlementPayload) {
    const p = settlementPayload;
    if (!p || !p.verdict || p.verdict.decision !== 'SETTLE') {
      return { spoken: false, reason: 'Ezmerelda narrates settled records only' };
    }
    const reels = p.reels.join(' · ');
    let line;
    switch (p.classification) {
      case 'net-win':
        line = `${reels}. Paid ${p.payout} on a ${p.bet} bet — a real net win of ${p.net}, sealed in the record.`;
        break;
      case 'push':
        line = `${reels}. Exactly your ${p.bet} back. Net zero, honestly reported.`;
        break;
      case 'partial-return-net-loss':
        line = `${reels}. Returned ${p.payout} on a ${p.bet} bet — less than the bet, so that's a net loss of ${-p.net}. We call it what it is.`;
        break;
      default:
        line = `${reels}. No return that spin. Each spin is independent — nothing is building up.`;
    }
    if (!isSafeLine(line)) return { spoken: false, reason: 'local line failed guardrails (bug)' };
    return { spoken: true, source: 'local', line };
  }

  const api = {
    FORMAT, GENESIS_PREV, canonicalize, MACHINE, TOTAL_WEIGHT, SYMBOLS,
    multiplierFor, exactRtp, rtpLabel, deriveReels, payoutFor, classify,
    recordHash, checkpointDigest, EvidenceChain, verifyExport,
    VerdictAuthority, verifyVerdict, CasinoFloor, witness,
    BANNED, isSafeLine, narrate,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Axiom0Floor = api;
})(typeof window !== 'undefined' ? window : globalThis);
