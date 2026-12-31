/**
 * THE LIVING CODE — member Code Library for the Living City (staged, 2026-12-29).
 * Drop-in module for the MEMBERS tab / city surfaces, designed on the Stage 1 premium
 * identity: presentation is member-gated in shape (identity-aware), beta-open in fact —
 * like every premium surface, everything reads for everyone today; paid tiers are not
 * on sale. Data comes only from kcmo-code-index.js (verified records) and
 * kc-law-citations.js — the library cannot print a section the institution didn't verify.
 *
 * Pieces (Howard's approved expansion, 2026-12-29):
 *  - browse the full chapter index; read the verified sections behind any citation
 *    (the member's offense copy deep-links here);
 *  - situation lookup ("parking on my block", "noise", "e-bike on the sidewalk");
 *  - KNOW YOUR CODE: one ordinance a week, plain-language summary beside the legal text;
 *  - THE CITIZEN'S COPY: the member's rights card, drawn strictly from the engine's
 *    actual rules and Howard's 2026-12-29 bodycam/offense-copy directives;
 *  - ADOPTION NOTICES: the data hook the Blueback docket watch feeds when the real
 *    council acts — produces the in-world notice + ticker line (data model only);
 *  - VERSIONING: the library stamps itself "current through Ordinance No. ____",
 *    populated from the newest ordinance actually verified (Ord. 260692).
 */
import { CHAPTER_INDEX, SECTION_RECORDS, CODE_VERSION, getChapter, getSection } from './kcmo-code-index.js';
import { formatCitationLine } from './kc-law-citations.js';

export const LIBRARY_VERSION_STAMP = `The Living Code — current through Ordinance No. ${CODE_VERSION.currentThroughOrdinance} · ${CODE_VERSION.publisherVersion}`;

/** The Citizen's Copy — every line is a rule the world actually runs (engine + directives). */
export const CITIZENS_COPY = [
  { right: 'Your first offense is a warning.', basis: 'Law Enforcement Engine: a driver with no warnings and no tickets receives a WARNING, fine 0, points 0.' },
  { right: 'Every citation names its law.', basis: 'Every Kansas City citation and warning carries its KCMO section (e.g., KCMO §70-362(1)) via the Living Code resolver.' },
  { right: 'The tape goes to court — and to you.', basis: "Howard's directive, 2026-12-29 15:38 CST: bodycam footage of a member's stop is sent to court with the ticket, and a copy of the offense (with the footage) goes to the member." },
  { right: 'You may contest, and the tape plays.', basis: 'Engine court model: plead guilty for a 20% reduction, or contest — dismissal when the stop was clean, a reduced fine/points band otherwise. Court is due 15 minutes after issuance, in-world.' },
  { right: 'You settle in play credits. Only play credits.', basis: 'The Living City settles citations in play credits under the engine tiers. The real code’s dollar fines ride along as reference text on the section record — never as a charge.' },
  { right: 'The Chief sees the whole file.', basis: 'All calls, complaints and reviews route to Chief Howard Rice; the citation, the section and the footage travel together.' }
];

/** Know Your Code — weekly item model. One ordinance, plain words beside the law.
 *  Seed items rest only on verified records; `plain` is the house's plain-language
 *  summary, `legal` is the section record's own summary/title from the index. */
export const KNOW_YOUR_CODE_SEED = [
  { week: 1, ref: '70-706', headline: 'E-bikes have their own law now',
    plain: 'An e-bike rides with bicycle rights — but sidewalks cap at 15 mph, bike lanes and trails at 20, and on the street the posted limit rules. Class 3 riders must be 16 or older. Riders under 18 wear a helmet.',
    source: 'Ord. 260508 (adopted 2026-07-30)' },
  { week: 2, ref: '70-954(a)(3)', headline: 'What a red light actually says',
    plain: 'A steady red means stop at the line and stay stopped until the light lets you go. Right turn on red survives — except in a school zone while school-zone limits are in effect.',
    source: 'Ord. 250927 (adopted 2025-11-06)' },
  { week: 3, ref: '70-362(1)', headline: 'The 25 mph zone is the city’s default promise',
    plain: 'Most Kansas City streets are 25 mph zones under §70-362(1); arterials run 35 under (2). The real court fines climb by how far over you were — in the Living City you settle in play credits, but the section on your ticket is the real one.',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01' },
  { week: 4, ref: '70-710', headline: 'Kids, e-bikes, and the responsible person',
    plain: 'When a rider under 16 breaks the e-bike rules, the responsible person answers — first time is a warning with education, never a fine; a second can be cleared by a safety course.',
    source: 'Ord. 260508 (adopted 2026-07-30)' }
];

const SITUATION_TAGS = [
  { tags: ['park', 'parking', 'block', 'driveway', 'hydrant'], refs: ['70-523(a)'], chapter: 70 },
  { tags: ['speed', 'speeding', 'fast', 'mph'], refs: ['70-362(1)', '70-362(2)', '70-363(c)'], chapter: 70 },
  { tags: ['red light', 'signal', 'light'], refs: ['70-954(a)(3)', '70-953'], chapter: 70 },
  { tags: ['stop sign'], refs: ['70-333(b)'], chapter: 70 },
  { tags: ['e-bike', 'ebike', 'electric bicycle', 'scooter', 'micro'], refs: ['70-706', '70-707', '70-710'], chapter: 70 },
  { tags: ['noise', 'loud', 'muffler'], refs: [], chapter: 46 },
  { tags: ['yard', 'weeds', 'trash', 'nuisance', 'vacant'], refs: [], chapter: 48 },
  { tags: ['sign', 'advertise', 'billboard'], refs: [], chapter: 88 },
  { tags: ['dog', 'cat', 'animal'], refs: [], chapter: 14 },
  { tags: ['taxi', 'tow', 'towed'], refs: [], chapter: 76 },
  { tags: ['permit', 'license', 'business'], refs: [], chapter: 40 },
  { tags: ['court', 'fine', 'penalty', 'ticket cost'], refs: ['1-17'], chapter: 1 }
];

export function createCodeLibrary({ member = null } = {}) {
  const identity = member
    ? { signedIn: true, displayName: member.displayName || 'Member', tier: member.tier || 'BETA' }
    : { signedIn: false, displayName: 'Guest', tier: 'BETA' };

  return {
    versionStamp: LIBRARY_VERSION_STAMP,
    identity,

    chapters() { return CHAPTER_INDEX.slice(); },
    chapter(number) { return getChapter(number); },

    /** The section behind a citation — the offense copy's deep link target. */
    explainCitation(citation) {
      if (!citation || !citation.codeSection) {
        return { ok: false, reason: 'This citation carries no Living Code section (issued outside Kansas City, or before the institution).' };
      }
      const record = getSection(citation.codeSection);
      if (!record) return { ok: false, reason: `Section ${citation.codeSection} is not in the verified index — flagged, not invented. See GAPS.md.` };
      return {
        ok: true,
        line: formatCitationLine({ status: 'VERIFIED', citationText: citation.citationText, title: record.title }),
        section: record.ref, title: record.title, summary: record.summary,
        quote: record.quote || null, source: record.source,
        citizensCopy: CITIZENS_COPY
      };
    },

    /** Plain situation lookup: returns verified sections and/or the governing chapter. */
    lookupSituation(query) {
      const q = String(query || '').toLowerCase();
      const hit = SITUATION_TAGS.find(s => s.tags.some(t => q.includes(t)));
      if (!hit) return { ok: false, reason: 'No verified match for that situation yet — the index deepens as more sections are verified.' };
      return {
        ok: true,
        sections: hit.refs.map(getSection).filter(Boolean),
        chapter: getChapter(hit.chapter)
      };
    },

    knowYourCode(week) {
      const item = KNOW_YOUR_CODE_SEED.find(k => k.week === week) || KNOW_YOUR_CODE_SEED[0];
      const record = getSection(item.ref);
      return { ...item, legal: record ? record.summary : null, legalTitle: record ? `${record.ref} — ${record.title}` : null };
    },

    citizensCopy() { return CITIZENS_COPY.slice(); },

    /**
     * ADOPTION NOTICE — the docket-watch hook. Input is one real council action;
     * output is the in-world notice + ticker line + the new version stamp line.
     * The watch (another lane) supplies the facts; this model never invents them —
     * a notice with a missing field is rejected, not filled in.
     */
    adoptionNotice({ ordinanceNo, chapter = null, section = null, effectiveDate, plainLine } = {}) {
      const missing = [];
      if (!ordinanceNo) missing.push('ordinanceNo');
      if (!effectiveDate) missing.push('effectiveDate');
      if (!plainLine) missing.push('plainLine');
      if (missing.length) return { ok: false, reason: `Adoption notice refused — missing: ${missing.join(', ')}. The Living Code does not fill in council facts.` };
      const where = section ? `§${section}` : chapter ? `Chapter ${chapter}` : 'the Code';
      return {
        ok: true,
        headline: `The Living Code adopts Ordinance No. ${ordinanceNo}`,
        notice: `By action of the Kansas City Council, ${where} is amended, effective ${effectiveDate}. ${plainLine}`,
        ticker: `LIVING CODE: Ord. ${ordinanceNo} adopted — ${where} effective ${effectiveDate}`,
        stamp: `The Living Code — current through Ordinance No. ${ordinanceNo}`
      };
    }
  };
}

export { CHAPTER_INDEX, SECTION_RECORDS, CODE_VERSION };
