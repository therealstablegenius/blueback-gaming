// KC3D JOB REPORT CARDS — the SimKit debrief pattern as the city's
// end-of-shift paperwork. Every lab system in Kansas City in 3D (barbershop,
// works yard, rec centre, courthouse) closes its work with the same card:
// what you decided, where it cost you, what to retry — drawn from the
// system's own decision journal and the standing journal, never from a
// grade invented at the end. Cards export through the SimKit telemetry
// schema (blueback-simkit-1): local, bounded, no personal data.
import { Telemetry } from './simkit-core.js';

/**
 * Build one report card.
 * @param {object} card
 * @param {string} card.system   'barbershop' | 'works-yard' | 'rec-swim' | 'courthouse'
 * @param {string} card.title    the shift / mission / case name
 * @param {string} card.district DISTRICTS id the work happened in
 * @param {Array}  card.decisions [{label, ok, note}] — every material decision, in order
 * @param {Array}  card.costs     [{label, amount, unit}] — where it cost you (time, play money, standing, condition)
 * @param {object} [card.standingEntry] the CitizenStanding journal entry this work wrote, if any
 * @param {object} [card.result]  the system's own closing record (band, totals), carried verbatim
 */
export function jobReport({ system, title, district, decisions = [], costs = [], standingEntry = null, result = null }) {
  const missed = decisions.filter((d) => !d.ok);
  const kept = decisions.filter((d) => d.ok);
  // Retry targets: the missed decisions, in the order they were missed —
  // the debrief's whole point is that the list is specific, not a grade.
  const retry = missed.map((d) => ({ label: d.label, note: d.note || '' }));
  const band = !decisions.length ? 'no-record'
    : missed.length === 0 ? 'clean'
    : kept.length >= missed.length * 2 ? 'working'
    : 'hard';
  return {
    schema: 'blueback-simkit-1', kind: 'kc3d-job-report', educationalOnly: true,
    system, title, district, band,
    decisions: decisions.map((d) => ({ label: d.label, ok: !!d.ok, note: d.note || '' })),
    costs,
    retry,
    standing: standingEntry ? { district: standingEntry.district, delta: standingEntry.delta, reason: standingEntry.reason } : null,
    result,
    summary: band === 'clean' ? 'Clean work. Every decision on the card held.'
      : band === 'working' ? 'Working card: more held than missed, and the misses are named.'
      : band === 'hard' ? 'Hard card. The misses outnumber the holds — the retry list is the next shift\'s plan.'
      : 'No decisions were recorded for this work.',
  };
}

/** Render a report card as plain text for the in-world panel / notice board. */
export function reportText(card) {
  const lines = [`${card.title} — ${card.system} report (${card.band})`];
  if (card.result && card.result.band) lines.push(`House band: ${card.result.band}`);
  lines.push('Decisions:');
  for (const d of card.decisions) lines.push(`  ${d.ok ? 'held' : 'MISSED'} — ${d.label}${d.note ? ': ' + d.note : ''}`);
  if (card.costs.length) {
    lines.push('Where it cost you:');
    for (const c of card.costs) lines.push(`  ${c.label}: ${c.amount} ${c.unit}`);
  }
  if (card.retry.length) {
    lines.push('Retry targets:');
    for (const r of card.retry) lines.push(`  ${r.label}`);
  }
  if (card.standing) lines.push(`Standing in ${card.standing.district}: ${card.standing.delta >= 0 ? '+' : ''}${card.standing.delta} — ${card.standing.reason}`);
  lines.push(card.summary);
  return lines.join('\n');
}

/**
 * Export a card through a SimKit Telemetry snapshot so every export in the
 * city shares one schema and one shape: the card rides as telemetry meta,
 * its decisions as events. Local only — the caller decides where the file
 * goes (downloadLog), nothing is transmitted.
 */
export function reportExport(card, bus) {
  const t = new Telemetry(bus);
  for (const d of card.decisions) bus.emit('decision', { id: d.label, correct: d.ok });
  bus.emit('standing', card.standing || {});
  const snap = t.snapshot({ game: 'kc-3d', report: card });
  t.dispose();
  return snap;
}
