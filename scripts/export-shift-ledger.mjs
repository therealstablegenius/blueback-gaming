#!/usr/bin/env node
/**
 * export-shift-ledger.mjs — Howard's release-lane ledger exporter
 * (2026-12-28, drop 11), implemented to his behavior spec.
 * [BUILD-COMPLETED — implemented from Howard's spec; his verbatim source is
 * preserved in the main-chat record.]
 *
 * buildShiftLedgerExport(storage) reads the ON THE BEAT shift ledger and the
 * living-city driving record out of a localStorage-shaped shim and returns
 * the export object; writeShiftLedgerFile writes ONLY the shifts array (the
 * exact shape populate-release-report.mjs consumes; ledger[0] = latest).
 * CLI: node scripts/export-shift-ledger.mjs [storage-snapshot.json] [out]
 * — the snapshot's keys map to raw or JSON-able storage values via getItem.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const SHIFT_LEDGER_STORAGE_KEY = 'on_the_beat_shift_ledger_v1';
export const DRIVING_RECORD_STORAGE_KEY = 'living_city_driving_record_v2';

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    if (raw == null) return fallback;
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch { return fallback; }
}

export function buildShiftLedgerExport(storage) {
  const shifts = readJson(storage, SHIFT_LEDGER_STORAGE_KEY, []);
  const record = readJson(storage, DRIVING_RECORD_STORAGE_KEY, { warnings: 0, tickets: 0, points: 0, totalFinesPaid: 0, docket: [] });
  return {
    exportedAt: new Date().toISOString(),
    settlementMode: 'PLAY_CREDITS_ONLY',
    shiftCount: Array.isArray(shifts) ? shifts.length : 0,
    drivingSummary: {
      warnings: record.warnings || 0,
      tickets: record.tickets || 0,
      points: record.points || 0,
      totalFinesPaid: record.totalFinesPaid || 0,
      openDocketCount: Array.isArray(record.docket) ? record.docket.length : 0
    },
    shifts: Array.isArray(shifts) ? shifts : []
  };
}

export function writeShiftLedgerFile(storage, outPath = 'shift-ledger.json') {
  const { shifts } = buildShiftLedgerExport(storage);
  writeFileSync(outPath, JSON.stringify(shifts, null, 2));
  return shifts;
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const snapshotPath = process.argv[2] || 'storage-snapshot.json';
  const outPath = process.argv[3] || 'shift-ledger.json';
  let snapshot = {};
  try { snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8')); } catch { snapshot = {}; }
  const storage = {
    getItem: (k) => {
      const v = snapshot[k];
      if (v == null) return null;
      return typeof v === 'string' ? v : JSON.stringify(v);
    }
  };
  const shifts = writeShiftLedgerFile(storage, outPath);
  console.log(`exported ${shifts.length} shift(s) to ${outPath}`);
}
