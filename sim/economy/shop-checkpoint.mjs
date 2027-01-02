// Reserve-only derived read model. Not a wallet, payment API, or live analytics.
import { DatabaseSync } from 'node:sqlite';
import { closeSync, lstatSync, openSync } from 'node:fs';
import { resolve } from 'node:path';
import { EconomyPilot, MAX_COMMANDS, PRODUCT, SCALE } from './pilot.mjs';
import { LocalEconomyJournal } from './journal.mjs';

const FORMAT = 'fictional-shop-checkpoint-v1';
const TOKEN = Symbol('local shop read model');

function pathOf(filename) {
  if (typeof filename !== 'string' || !filename.trim() || filename === ':memory:')
    throw new TypeError('Explicit local checkpoint file required');
  return resolve(filename);
}
function connect(filename) {
  const db = new DatabaseSync(filename);
  try { db.exec('PRAGMA busy_timeout = 5000; PRAGMA synchronous = FULL;'); return db; }
  catch(e) { db.close(); throw e; }
}
function tx(db, run) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = run(); db.exec('COMMIT'); return result; }
  catch(e) { try { db.exec('ROLLBACK'); } catch {} throw e; }
}
function read(db, world) {
  const rows = db.prepare('SELECT * FROM shop_checkpoint').all();
  const r = rows[0];
  if (rows.length !== 1 || r.format !== FORMAT || r.world_id !== world)
    throw new Error('Shop checkpoint world or format mismatch');
  const cursor = JSON.parse(r.cursor_json);
  const counts = [r.committed, r.refused, r.units, r.charged, r.tax];
  if (!counts.every(n => Number.isSafeInteger(n) && n >= 0) ||
      (cursor === null ? counts.some(Boolean) :
        cursor.format !== 'economy-receipt-feed-v1' || cursor.worldId !== world ||
        !Number.isSafeInteger(cursor.seq) || cursor.seq < 0 || cursor.seq > MAX_COMMANDS ||
        !/^[a-f0-9]{64}$/.test(cursor.digest) ||
        r.committed + r.refused > cursor.seq) ||
      r.units < r.committed || r.units > r.committed * 100 ||
      r.tax !== r.units * PRODUCT.salesTax ||
      r.charged !== r.units * (PRODUCT.price + PRODUCT.salesTax))
    throw new Error('Shop checkpoint content mismatch');
  return { cursor, committed: r.committed, refused: r.refused,
    units: r.units, charged: r.charged, tax: r.tax };
}
function view(world, state) {
  return Object.freeze({worldId: world, fictional: true, realCheckoutEnabled: false, playCreditScale: SCALE,
    ...state, cursor: state.cursor && Object.freeze(state.cursor),
    subtotal: state.charged - state.tax});
}
function verifyPrefix(state, page, world) {
  if (page.worldId !== world) throw new Error('Shop source world mismatch');
  for (const field of ['committed','refused','units','charged','tax']) {
    if (state[field] !== page.prefixTotals[field])
      throw new Error('Shop checkpoint prefix totals mismatch');
  }
}

export class LocalShopCheckpoint {
  #db;
  #world;
  constructor(token, db, world) {
    if (token !== TOKEN) throw new TypeError('Use explicit create() or open()');
    this.#db = db; this.#world = world;
  }
  static create(filename, world) {
    new EconomyPilot(world);
    const path = pathOf(filename);
    closeSync(openSync(path, 'wx', 0o600));
    const db = connect(path);
    try {
      tx(db, () => {
        db.exec(`CREATE TABLE shop_checkpoint (
          singleton INTEGER PRIMARY KEY CHECK(singleton=1),
          format TEXT NOT NULL, world_id TEXT NOT NULL, cursor_json TEXT NOT NULL,
          committed INTEGER NOT NULL, refused INTEGER NOT NULL, units INTEGER NOT NULL,
          charged INTEGER NOT NULL, tax INTEGER NOT NULL
        ) STRICT;`);
        db.prepare('INSERT INTO shop_checkpoint VALUES (1,?,?,?,0,0,0,0,0)').run(FORMAT,world,'null');
      });
      return new LocalShopCheckpoint(TOKEN,db,world);
    } catch(e) { db.close(); throw e; }
  }
  static open(filename, world) {
    new EconomyPilot(world);
    const path = pathOf(filename);
    if (!lstatSync(path).isFile()) throw new Error('Existing regular checkpoint file required');
    const db = connect(path);
    try { read(db,world); return new LocalShopCheckpoint(TOKEN,db,world); }
    catch(e) { db.close(); throw e; }
  }
  // Structural-only view for local diagnosis: it does not consult the journal.
  snapshot() { return view(this.#world,read(this.#db,this.#world)); }
  audit(journal) {
    if (!(journal instanceof LocalEconomyJournal)) throw new TypeError('Local fictional journal required');
    // No checkpoint or journal write. The count represents the exact source
    // snapshot observed by this read, not a claim about future appends.
    const s = read(this.#db,this.#world);
    const page = journal.receiptPage(s.cursor,1);
    verifyPrefix(s,page,this.#world);
    return Object.freeze({summary:view(this.#world,s),pendingRows:page.scanned+page.remaining});
  }
  sync(journal, limit=64) {
    if (!(journal instanceof LocalEconomyJournal)) throw new TypeError('Local fictional journal required');
    // Cursor AND derived totals are updated in the same local transaction.
    // Read after the write lock; a racing consumer cannot count a page twice.
    return tx(this.#db, () => {
      const s = read(this.#db,this.#world);
      const page = journal.receiptPage(s.cursor,limit);
      verifyPrefix(s,page,this.#world);
      for (const sale of page.sales) {
        if (sale.status === 'committed') {
          s.committed++; s.units += sale.quantity; s.charged += sale.charged; s.tax += sale.tax;
        } else if (sale.status === 'refused') s.refused++;
        else throw new Error('Unknown fictional receipt status');
      }
      s.cursor = page.cursor;
      const write = this.#db.prepare('UPDATE shop_checkpoint SET cursor_json=?, committed=?, refused=?, units=?, charged=?, tax=? WHERE singleton=1')
        .run(JSON.stringify(s.cursor),s.committed,s.refused,s.units,s.charged,s.tax);
      // Verify the exact intended checkpoint under the same write lock. Do not
      // report advanced progress on a silent ignore or altered local update.
      if (write.changes !== 1) throw new Error('Shop checkpoint write verification mismatch');
      let actual;
      try { actual = read(this.#db,this.#world); }
      catch (cause) { throw new Error('Shop checkpoint write verification mismatch', {cause}); }
      if (JSON.stringify(actual) !== JSON.stringify(s))
        throw new Error('Shop checkpoint write verification mismatch');
      return Object.freeze({scanned:page.scanned,remaining:page.remaining,summary:view(this.#world,actual)});
    });
  }
  close() { this.#db.close(); }
}
