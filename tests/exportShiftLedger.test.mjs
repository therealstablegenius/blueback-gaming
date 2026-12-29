// tests/exportShiftLedger.test.mjs — Howard's exporter suite (2026-12-28, drop 12),
// authored to his described behavior. [BUILD-COMPLETED — his behavior spec, verbatim
// assertions; his file text is preserved in the main-chat record.]
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildShiftLedgerExport,
  writeShiftLedgerFile,
  SHIFT_LEDGER_STORAGE_KEY,
  DRIVING_RECORD_STORAGE_KEY
} from '../scripts/export-shift-ledger.mjs';

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}

test('empty storage exports a zeroed PLAY_CREDITS_ONLY payload', () => {
  const payload = buildShiftLedgerExport(makeStorage());
  assert.equal(payload.settlementMode, 'PLAY_CREDITS_ONLY');
  assert.equal(payload.shiftCount, 0);
  assert.deepEqual(payload.shifts, []);
  assert.deepEqual(payload.drivingSummary, { warnings: 0, tickets: 0, points: 0, totalFinesPaid: 0, openDocketCount: 0 });
});

test('malformed JSON in both keys recovers cleanly', () => {
  const storage = makeStorage({
    [SHIFT_LEDGER_STORAGE_KEY]: '[broken',
    [DRIVING_RECORD_STORAGE_KEY]: '{not-json'
  });
  const payload = buildShiftLedgerExport(storage);
  assert.equal(payload.shiftCount, 0);
  assert.equal(payload.drivingSummary.openDocketCount, 0);
});

test('populated storage exports summaries and the file holds exactly the shifts array', (t) => {
  const shifts = [
    { id: 'SHF-2026', rankTitle: 'Corporal', totalCredits: 640 },
    { id: 'SHF-2025', rankTitle: 'Officer', totalCredits: 410 }
  ];
  const record = { warnings: 2, tickets: 4, points: 12, totalFinesPaid: 320, docket: [{ id: 'TKT-1' }], history: [{ id: 'TKT-0' }] };
  const storage = makeStorage({
    [SHIFT_LEDGER_STORAGE_KEY]: JSON.stringify(shifts),
    [DRIVING_RECORD_STORAGE_KEY]: JSON.stringify(record)
  });

  const payload = buildShiftLedgerExport(storage);
  assert.equal(payload.shiftCount, 2);
  assert.deepEqual(payload.drivingSummary, { warnings: 2, tickets: 4, points: 12, totalFinesPaid: 320, openDocketCount: 1 });

  const out = path.join(os.tmpdir(), `shift-ledger-${Date.now()}.json`);
  t.after(() => { if (fs.existsSync(out)) fs.unlinkSync(out); });
  writeShiftLedgerFile(storage, out);
  assert.deepEqual(JSON.parse(fs.readFileSync(out, 'utf8')), shifts);
});
