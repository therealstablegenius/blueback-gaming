// Shared justice store: the Courtroom writes sentences, the Prison and the Underground hub read the same cells.
// Rules live in underground-core.js (Justice). This only persists the extra people sentenced from the courtroom. Fiction; play credits only.
import { World, OFFENCES, roster } from './underground-core.js';
import { municipalCustody, municipalDocket, municipalMinute } from './kc-municipal-justice.js';
import { soul } from './kc-souls.js';
const KEY = 'bb-underground-sentences', SEED = 7;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const write = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-60))); } catch { /* storage unavailable: sentences last for this page only */ } };
let memory = null;
/* You, when Judge Howard finds you guilty (court-cases.js). One entry: a new sentence replaces the old one, and an acquittal lets you out. */
const YOU = 'bb-court-inmate'; let mine;
export function inmate() { if (mine !== undefined) return mine; try { const y = JSON.parse(localStorage.getItem(YOU) || 'null'); return y && typeof y.charge === 'string' && typeof y.term === 'string' && y.days > 0 ? y : null; } catch { return null; } }
/** c: a case from the big docket. Returns { facility, cell }. */
export function lockUp(c) {
  mine = { n: c.n, id: c.id, charge: c.charge, term: c.term, days: Math.min(999999, c.days), when: Date.now() }; try { localStorage.setItem(YOU, JSON.stringify(mine)); } catch { /* this page only */ }
  const p = loadWorld().justice.people.find((x) => x.you); return { facility: 'PRISON', cell: p?.cell || 1 };
}
export function letOut() { mine = null; try { localStorage.removeItem(YOU); } catch { /* nothing was kept */ } }
export function loadWorld() {
  const w = new World(SEED); w.place();
  const y = inmate(); if (y) { const p = w.justice.arrest('You', { id: 'docket', name: y.charge, tier: 'felony', days: [1, 1] }, 'marshal'); if (p) { w.justice.sentence(p.id, y.days); p.term = y.term; p.you = true; } } // first, so there is always a cell for you
  for (const s of memory || read()) { const p = w.justice.arrest(s.name, s.offence, 'marshal'); if (p) w.justice.sentence(p.id, s.days); }
  for (const r of municipalCustody()) { const p=w.justice.arrest(soul(r.npcId)?.name||'Fictional resident '+r.npcId,r.offence,'municipal-sim'); if(p){w.justice.sentence(p.id,r.days);Object.assign(p,{municipalCaseId:r.caseId,residentId:r.npcId,source:'SIM',releaseMinute:r.releaseMinute});} }
  return w;
}
/** Pass a sentence from the bench: returns where the person went. */
export function sentence(name, offenceId, days) {
  const list = memory || read(); const entry = { name: String(name || 'The defendant').slice(0, 40), offence: offenceId, days: Math.max(1, Math.min(720, Math.round(days))), when: Date.now() };
  const before = loadWorld(); const probe = before.justice.arrest(entry.name, offenceId, 'marshal');
  if (!probe) return { ok: false, reason: 'The jail is full: every cell is taken.' };
  before.justice.sentence(probe.id, entry.days);
  list.push(entry); memory = list; write(list);
  return { ok: true, facility: probe.facility.toUpperCase(), cell: probe.cell, days: entry.days, offence: OFFENCES.find((o) => o.id === offenceId)?.name || offenceId };
}
export function admitMunicipalCase(id){const minute=municipalMinute();const w=loadWorld();return municipalDocket.admit(id,{minute,hasCell:!!w.justice.free('jail')});}
export { OFFENCES, roster };
export function cells() {
  const w = loadWorld(), held = w.justice.people.filter((p) => p.status === 'held');
  return { jail: Array.from({ length: w.justice.cellsJail }, (_, i) => held.find((p) => p.facility === 'jail' && p.cell === i + 1) || null), prison: Array.from({ length: w.justice.cellsPrison }, (_, i) => held.find((p) => p.facility === 'prison' && p.cell === i + 1) || null) };
}

