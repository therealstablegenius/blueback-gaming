/**
 * KC-3D LAW ENFORCEMENT ENGINE — THE MUNICIPAL LAW TABLE.
 * THE LIVING CODE INSTITUTION BUILD (staged, 2026-12-29): drop-in replacement for the
 * floor's kc-municipal-laws.js. Same exports, same shape. The five other jurisdictions
 * are carried over UNCHANGED from Howard's kit table. The Kansas City entry is rebuilt
 * on the real Code of Ordinances of Kansas City, Missouri (see SECTION-MAP.md /
 * ../evidence/SOURCES.md); every KC figure names the section it rests on.
 *
 * THE CODE WINS — the one deliberate break with the old table:
 *   old KC highway limit was 60 mph. Chapter 70 contains NO general highway limit:
 *   freeway maximums inside Kansas City are set segment-by-segment in the §70-363
 *   list and posted (§70-363(c) is the charged speeding section; City v. Klammer,
 *   941 S.W.2d 531). KC `limits.highway` is therefore null — "no general limit;
 *   the posted segment governs" — and the engine falls back to the world's posted
 *   limit for the segment, or does not evaluate speeding on that class.
 *
 * Fines: the engine settles in PLAY CREDITS under Howard's tiers (unchanged — they live
 * in the engine). The real Municipal Court fine schedule is recorded on the KC entry
 * as reference data (`realFineScheduleUSD`) — it is never charged in-world.
 */
export const MUNICIPAL_LAWS = {
  kansas_city: {
    jurisdiction: 'Kansas City',
    department: 'Kansas City PD',
    // §70-362(1) = the 25 mph zone; §70-362(2) = the 35 mph zone (Municipal Court Fine
    // Schedule eff. 2025-10-01). Highway: null — Ch. 70 sets no general freeway limit;
    // the §70-363 listed/posted maximum governs the segment.
    limits: { local: 25, arterial: 35, highway: null },
    camerasEnabled: false,
    lawRef: {
      label: 'KCMO Code of Ordinances, Ch. 70 — Traffic and Vehicles',
      url: null,
      status: 'BROKEN_LINK_GUARDED',
      code: 'The Living Code'
    },
    code: {
      name: 'The Living Code',
      sourceCode: 'Code of Ordinances of Kansas City, Missouri, Chapter 70 (Traffic and Vehicles)',
      definitionsRef: '70-1', // replaced by Ord. 260508, adopted 2026-07-30
      penaltyRef: '1-17',      // general penalty (reference only; in-world settlement is play credits)
      courtCostsRef: '2-1464', // real court-cost ordinances behind the $52.50 real costs figure
      // Municipal Court Fine Schedule eff. 2025-10-01, speeding bands (fine only, USD,
      // before $52.50 court costs) — reference data, never charged in-world.
      realFineScheduleUSD: {
        speedingBands: [
          { over: '1-5', fine: 50.50 }, { over: '6-10', fine: 60.50 }, { over: '11-15', fine: 80.50 },
          { over: '16-19', fine: 120.50 }, { over: '20-25', fine: 200.50 }
        ],
        courtCosts: 52.50,
        signalFine: 60.50,   // §70-953A / §70-955 entries
        stopFine: 60.50,     // §70-333(b)
        parkingFine: 15.50   // §70-523 class
      }
    },
    // Every offense the engine evaluates in KC, mapped to its real section.
    // Full map with evidence: SECTION-MAP.md. Resolver: kc-law-citations.js.
    offenses: [
      { key: 'speeding_zone_25', section: '70-362(1)', name: 'Speeding — 25 mph zone' },
      { key: 'speeding_zone_35', section: '70-362(2)', name: 'Speeding — 35 mph zone' },
      { key: 'speeding_listed', section: '70-363(c)', name: 'Speeding — listed/posted maximum' },
      { key: 'signal', section: '70-954(a)(3)', name: 'Steady red indication — failure to stop' },
      { key: 'stop', section: '70-333(b)', name: 'Failure to stop at stop sign' }
    ]
  },
  st_louis: { jurisdiction: 'St. Louis', department: 'St. Louis Metropolitan PD', limits: { local: 25, arterial: 35, highway: 60 }, camerasEnabled: false, lawRef: { label: 'MO Rev Stat § 304.010 / SB 1408', url: null, status: 'BROKEN_LINK_GUARDED' } },
  chicago: { jurisdiction: 'Chicago', department: 'Chicago PD', limits: { local: 30, arterial: 35, highway: 55 }, camerasEnabled: true, lawRef: { label: 'Chicago Mun. Code Ch. 9-12', url: null, status: 'BROKEN_LINK_GUARDED' } },
  oklahoma_city: { jurisdiction: 'Oklahoma City', department: 'Oklahoma City PD', limits: { local: 25, arterial: 40, highway: 65 }, camerasEnabled: false, lawRef: { label: 'OKC Municipal Code Traffic', url: null, status: 'BROKEN_LINK_GUARDED' } },
  tulsa: { jurisdiction: 'Tulsa', department: 'Tulsa PD', limits: { local: 25, arterial: 35, highway: 65 }, camerasEnabled: false, lawRef: { label: 'Tulsa Traffic Code', url: null, status: 'BROKEN_LINK_GUARDED' } },
  corridor_hp: { jurisdiction: 'Highway Patrol Corridor', department: 'Highway Patrol', limits: { local: 55, arterial: 65, highway: 75 }, camerasEnabled: false, lawRef: { label: 'SB 1408 Rural Corridor Cap', url: null, status: 'BROKEN_LINK_GUARDED' } }
};

export function getEffectiveSpeedLimit(jurisdictionId, roadClass = 'local', isRuralCorridor = false) {
  const law = MUNICIPAL_LAWS[jurisdictionId] || MUNICIPAL_LAWS.corridor_hp;
  if (jurisdictionId === 'corridor_hp' && roadClass === 'highway' && !isRuralCorridor) {
    return 60;
  }
  // May return null where the instituted code sets no general limit for the class
  // (Kansas City / highway): the posted segment limit governs instead. The key is
  // present with a null value on purpose — do not fall through to the local limit.
  return Object.prototype.hasOwnProperty.call(law.limits, roadClass) ? law.limits[roadClass] : law.limits.local;
}
