// #230 reserve-only local receipt journal. No network, actor auth, map or real checkout.
import { DatabaseSync } from 'node:sqlite';
import { closeSync, lstatSync, openSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { EconomyPilot, MAX_COMMANDS, VERSION } from './pilot.mjs';

const FORMAT = 'blueback-fictional-economy-journal-v1';
const TOKEN = Symbol('local journal');
const encode = JSON.stringify;

function filePath(filename) {
  if (typeof filename !== 'string' || !filename.trim() || filename === ':memory:')
    throw new TypeError('Explicit local journal file required');
  return resolve(filename);
}

function transaction(db, begin, run) {
  db.exec(begin);
  try {
    const result = run();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    // A failed acknowledgment is not a new intent. Reopen/retry the same key.
    try { db.exec('ROLLBACK'); } catch { /* original error remains authoritative */ }
    throw error;
  }
}

function connect(path) {
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA synchronous = FULL;');
    return db;
  } catch (e) { db.close(); throw e; }
}

function readPilot(db, worldId) {
  const metadata = db.prepare('SELECT format, world_id, engine_version FROM journal_meta').all();
  if (metadata.length !== 1 || metadata[0].format !== FORMAT ||
      metadata[0].world_id !== worldId || metadata[0].engine_version !== VERSION)
    throw new Error('Journal world or version mismatch');
  const rows = db.prepare('SELECT seq, cmd_id, command_json, receipt_json FROM journal ORDER BY seq LIMIT ?')
    .all(MAX_COMMANDS + 1);
  if (rows.length > MAX_COMMANDS) throw new Error('Journal limit exceeded');
  const pilot = new EconomyPilot(worldId);
  const ids = new Set();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.seq !== i + 1 || ids.has(row.cmd_id)) throw new Error('Journal sequence or identity mismatch');
    let receipt;
    try { receipt = pilot.execute(JSON.parse(row.command_json)); }
    catch (e) { throw new Error('Journal command cannot replay', { cause: e }); }
    if (receipt.command.id !== row.cmd_id || encode(receipt.command) !== row.command_json ||
        encode(receipt) !== row.receipt_json)
      throw new Error('Journal receipt or command replay mismatch');
    ids.add(row.cmd_id);
  }
  return { pilot, ids, rows };
}

// Trusted, local fixture controller only. The database is the authority for this toy
// world; live KC wallets/NPCs, cross-device delivery and real actors are NOT connected.
export class LocalEconomyJournal {
  #db;
  #worldId;
  constructor(token, db, worldId) {
    if (token !== TOKEN) throw new TypeError('Use explicit create() or open()');
    this.#db = db;
    this.#worldId = worldId;
  }
  // Never overwrite or implicitly reset an existing file. A partial initialization
  // is held, not silently rebuilt. Files and backup custody belong to the caller.
  static create(filename, worldId) {
    new EconomyPilot(worldId); // validate before touching disk
    const path = filePath(filename);
    closeSync(openSync(path, 'wx', 0o600));
    const db = connect(path);
    try {
      db.exec('PRAGMA journal_mode = DELETE;');
      transaction(db, 'BEGIN IMMEDIATE', () => {
        db.exec(`
          CREATE TABLE journal_meta (
            singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
            format TEXT NOT NULL, world_id TEXT NOT NULL, engine_version INTEGER NOT NULL
          ) STRICT;
          CREATE TABLE journal (
            seq INTEGER PRIMARY KEY CHECK(seq > 0),
            cmd_id TEXT NOT NULL UNIQUE, command_json TEXT NOT NULL, receipt_json TEXT NOT NULL
          ) STRICT;
        `);
        db.prepare('INSERT INTO journal_meta VALUES (1, ?, ?, ?)').run(FORMAT, worldId, VERSION);
      });
      return new LocalEconomyJournal(TOKEN, db, worldId);
    } catch (e) { db.close(); throw e; }
  }
  static open(filename, worldId) {
    new EconomyPilot(worldId);
    const path = filePath(filename);
    if (!lstatSync(path).isFile()) throw new Error('Existing regular journal file required');
    const db = connect(path);
    try {
      transaction(db, 'BEGIN', () => readPilot(db, worldId));
      return new LocalEconomyJournal(TOKEN, db, worldId);
    } catch (e) { db.close(); throw e; }
  }
  #read(project) {
    return transaction(this.#db, 'BEGIN', () => project(readPilot(this.#db, this.#worldId).pilot));
  }
  quote() { return this.#read(pilot => pilot.quote()); }
  snapshot() { return this.#read(pilot => pilot.snapshot()); }
  exportReplay() { return this.#read(pilot => pilot.exportReplay()); }
  // The already committed journal is the outbox; no second mutable queue.
  // Page through a validated prefix, but disclose only the fictional shop
  // result. All other activity advances the cursor without leaking details.
  receiptPage(cursor = null, limit = 64) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 128)
      throw new TypeError('Invalid receipt page limit');
    return transaction(this.#db, 'BEGIN', () => {
      const { rows } = readPilot(this.#db, this.#worldId);
      const hash = value => createHash('sha256').update(value).digest('hex');
      let digest = hash(JSON.stringify(['economy-receipt-feed-v1', this.#worldId]));
      const at = cursor === null ? 0 : cursor?.seq;
      if (!Number.isSafeInteger(at) || at < 0 || at > rows.length ||
          (cursor !== null && (cursor.worldId !== this.#worldId ||
            cursor.format !== 'economy-receipt-feed-v1' ||
            typeof cursor.digest !== 'string' ||
            !/^[a-f0-9]{64}$/.test(cursor.digest))))
        throw new Error('Receipt cursor world, format or sequence mismatch');
      // Totals are derived from the same replay-verified prefix and read
      // transaction as the cursor. A plausible cached count is not evidence.
      const prefixTotals = { committed: 0, refused: 0, units: 0, charged: 0, tax: 0 };
      for (let i = 0; i < at; i++) {
        const r = JSON.parse(rows[i].receipt_json);
        digest = hash(JSON.stringify([digest, rows[i].receipt_json]));
        if (r.command.kind !== 'buy') continue;
        if (r.status === 'committed') {
          prefixTotals.committed++;
          prefixTotals.units += r.command.quantity;
          prefixTotals.charged += r.charged;
          prefixTotals.tax += r.tax;
        } else if (r.status === 'refused') prefixTotals.refused++;
        else throw new Error('Unknown fictional receipt status');
      }
      if (cursor !== null && cursor.digest !== digest)
        throw new Error('Receipt cursor prefix mismatch');
      const end = Math.min(rows.length, at + limit), sales = [];
      for (let i = at; i < end; i++) {
        const r = JSON.parse(rows[i].receipt_json);
        digest = hash(JSON.stringify([digest, rows[i].receipt_json]));
        if (r.command.kind === 'buy') sales.push(Object.freeze({
          seq: i + 1, receiptId: r.id, status: r.status, reason: r.reason,
          shopId: r.shopId, productId: r.productId, quantity: r.command.quantity,
          charged: r.charged, tax: r.tax
        }));
      }
      return Object.freeze({
        worldId: this.#worldId, fictional: true, realCheckoutEnabled: false,
        scanned: end - at, remaining: rows.length - end,
        prefixTotals: Object.freeze(prefixTotals),
        cursor: Object.freeze({format: 'economy-receipt-feed-v1', worldId: this.#worldId, seq: end, digest}),
        sales: Object.freeze(sales)
      });
    });
  }
  execute(command) {
    // Load after obtaining SQLite's write lock: no stale in-memory balance can win
    // a race. Persist refusals as well as commits, before exposing either receipt.
    return transaction(this.#db, 'BEGIN IMMEDIATE', () => {
      const { pilot, ids, rows } = readPilot(this.#db, this.#worldId);
      const receipt = pilot.execute(command);
      if (!ids.has(receipt.command.id)) {
        const expected = {seq: ids.size + 1, cmd_id: receipt.command.id,
          command_json: encode(receipt.command), receipt_json: encode(receipt)};
        const write = this.#db.prepare('INSERT INTO journal(seq, cmd_id, command_json, receipt_json) VALUES (?, ?, ?, ?)')
          .run(expected.seq, expected.cmd_id, expected.command_json, expected.receipt_json);
        // An SQL statement can report success without persisting the intended
        // row (e.g. an ignored write or an unexpected local trigger). Verify
        // the complete exact prefix + appended row before commit/acknowledgment.
        if (write.changes !== 1) throw new Error('Journal write verification mismatch');
        let actual;
        try { actual = readPilot(this.#db, this.#worldId).rows; }
        catch (cause) { throw new Error('Journal write verification mismatch', {cause}); }
        const matches = (a,b) => a.seq === b.seq && a.cmd_id === b.cmd_id &&
          a.command_json === b.command_json && a.receipt_json === b.receipt_json;
        if (actual.length !== rows.length + 1 ||
            rows.some((row,i) => !matches(row,actual[i])) ||
            !matches(expected,actual[rows.length]))
          throw new Error('Journal write verification mismatch');
      }
      return receipt;
    });
  }
  close() { this.#db.close(); }
}
