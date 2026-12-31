/**
 * THE LIVING CODE — citation resolver for the Law Enforcement Engine (Kansas City).
 * Staged build (2026-12-29). Maps every offense the engine evaluates in the Kansas City
 * jurisdiction to the REAL KCMO Code of Ordinances section it violates, in the code's own
 * charge words (Municipal Court Fine Schedule, eff. 2025-10-01), so a citation issued in
 * the Living City reads "KCMO §70-362(1)" — a section that was actually read.
 *
 * Guard discipline (extends kc-law-link-guard.js): a ref is citable only when it carries
 * status 'VERIFIED' and a named source. resolveCitation THROWS on an unverified ref —
 * a citation may never print a section nobody read. Unmapped situations return
 * { status: 'UNMAPPED' } instead of inventing a section.
 */
import { SECTION_RECORDS } from './kcmo-code-index.js';

const BY_REF = new Map(SECTION_RECORDS.map(s => [s.ref, s]));

export function verifyLawRef(record) {
  const flags = [];
  if (!record) flags.push('NO_RECORD');
  else {
    if (record.status !== 'VERIFIED') flags.push('STATUS_NOT_VERIFIED');
    if (!record.source) flags.push('NO_SOURCE');
    if (!record.ref) flags.push('NO_REF');
  }
  return { ok: flags.length === 0, flags };
}

function cite(ref, extra = {}) {
  const record = BY_REF.get(ref);
  const check = verifyLawRef(record);
  if (!check.ok) {
    throw new Error(`Living Code guard: refusing to cite unverified section ${ref} (${check.flags.join(', ')})`);
  }
  return {
    status: 'VERIFIED',
    section: record.ref,
    citationText: `KCMO §${record.ref}`,
    offenseName: record.chargeLabel || record.title,
    title: record.title,
    source: record.source,
    ...extra
  };
}

/**
 * Resolve the code section for an engine violation in Kansas City.
 * Speeding picks its section the way the real court charges it:
 *  - 25 mph zone -> §70-362(1); 35 mph zone -> §70-362(2);
 *  - any other limit is a listed/posted maximum -> §70-363(c) "SPEEDING".
 */
export function resolveCitation({ jurisdictionId, violationType, mphOver = 0, roadClass = null, limit = null } = {}) {
  if (jurisdictionId !== 'kansas_city') {
    return { status: 'NOT_INSTITUTED', section: null, citationText: null, offenseName: null };
  }
  if (violationType === 'speeding') {
    if (limit === 25) return cite('70-362(1)', { mphOver });
    if (limit === 35) return cite('70-362(2)', { mphOver });
    return cite('70-363(c)', { mphOver });
  }
  if (violationType === 'signal') return cite('70-954(a)(3)', { companion: '70-953' });
  if (violationType === 'stop') return cite('70-333(b)', { companion: '70-335' });
  return { status: 'UNMAPPED', section: null, citationText: null, offenseName: null, violationType };
}

/** Format the line that prints on the citation / offense copy. */
export function formatCitationLine(citation) {
  if (!citation || citation.status !== 'VERIFIED') return null;
  return `${citation.citationText} — ${citation.title}`;
}
