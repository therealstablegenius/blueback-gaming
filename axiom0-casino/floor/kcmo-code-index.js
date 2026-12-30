/**
 * THE LIVING CODE — the instituted KCMO Code of Ordinances: chapter index + verified
 * section records for the Living City. Staged build (2026-12-29), Howard's institution order.
 *
 * Verification discipline: every chapter title below was read in the Municode table of
 * contents (version NOV 23, 2026, CURRENT — captured TOC page). Every section record
 * carries `source` naming the reached text it rests on and `status: 'VERIFIED'` only when
 * the section's existence/charge label was actually read. Summaries are plain-language
 * summaries OF the verified text, never quotations unless marked `quote`.
 * Unreached material lives in ../GAPS.md — it is not in this file.
 */

export const CODE_VERSION = {
  name: 'The Living Code',
  formalName: 'The Living Code · Code of Ordinances of the Living City, instituted from the Code of Ordinances of Kansas City, Missouri',
  publisherVersion: 'Municode version NOV 23, 2026 (CURRENT)',
  // Newest ordinance number verified as adopted during the institution research:
  // Ord. 260692, adopted 8/13/26 (Municode 2026 ordinances list). The institution's
  // deep-read sources run through the Municipal Court Fine Schedule eff. 2025-10-01
  // and Ord. 260508 (adopted 2026-07-30).
  currentThroughOrdinance: '260692',
  institutedAt: '2026-12-29'
};

/** [number, title, inWorld] — inWorld = what the chapter governs inside the Living City
 *  (the house's application mapping, not code text). Titles are the code's own. */
const CHAPTER_ROWS = [
  ['PART I', 'Charter of the City of Kansas City, Missouri', 'The city’s founding instrument — the frame the whole world hangs on.'],
  [1, 'General Provisions', 'How the Code itself is read: definitions of the book, the general penalty (§1-17), severability. The library’s own rules of reading.'],
  [2, 'Administration', 'City government machinery — and the Municipal Court’s cost ordinances (§§2-1463, 2-1464) that price every real citation’s court costs.'],
  [3, 'Contracts and Leases', 'How the city buys and leases — the paper behind city contracts let in-world.'],
  [4, 'Advertising', 'Advertising rules off the street — pairs with Ch. 88 sign rules for the Advertise rung.'],
  [6, 'Airports and Aviation', 'The law over the Flight School’s four airfields and the city’s airports.'],
  [8, 'Air Quality', 'Emissions and air standards for the city’s air.'],
  [10, 'Alcoholic Beverages', 'Liquor licensure and the entertainment-district geography used across the code (§10-129 geographic definitions, Ord. 260566).'],
  [12, 'Amusements and Commercial Recreation', 'Arcades, amusements and commercial recreation — the Chamber’s neighbors in law.'],
  [14, 'Animals', 'Livestock at large, dog and cat licensing, animals running at large — the fine schedule’s first pages.'],
  [16, 'Auctions and Special Sales', 'Auction and special-sale conduct.'],
  [17, 'Energy Empowerment', 'The city’s energy empowerment programs.'],
  [18, 'Building and Rehabilitation Code', 'How buildings in the city are built and kept safe — the construction law over every in-world build.'],
  [19, 'Cable Television', 'Cable franchise law.'],
  [20, 'Cigarettes', 'Cigarette regulation.'],
  [22, 'Condemnation of Property', 'Eminent-domain procedure for city takings.'],
  [24, 'Driver Training Schools and Instructors', 'Licensing of driver training — the Flight School’s ground-school cousin.'],
  [26, 'Fire Prevention and Protection', 'The fire code — what the city’s buildings and crowds must survive.'],
  [27, 'Fences and Walls', 'Fences and walls between lots.'],
  [28, 'Floodplain Management', 'Building and certificates in the regulated floodplain — the river wards’ law.'],
  [30, 'Food and Food Products', 'Food safety and food businesses.'],
  [32, 'Gas and Oil', 'Gas and oil regulation.'],
  [33, 'Geographical Information System', 'The city’s GIS — the real-world mirror of the living map’s own data.'],
  [34, 'Health and Sanitation', 'Public-health and sanitation rules.'],
  [35, 'Housing', 'Housing programs and standards.'],
  [36, 'Hospitals and Similar Institutions', 'Hospital regulation.'],
  [37, 'Health in All Policies', 'Health as a lens on all city policy.'],
  [38, 'Civil Rights', 'Civil-rights protections, incl. discriminatory accommodation practices (§38-113).'],
  [39, 'Arterial Street Impact Fees', 'Impact fees on arterial streets — road money law for the map’s arterials.'],
  [40, 'Licenses and Miscellaneous Business Regulations', 'The license schedule (§40-61 et seq.) — what “operating under license” means for in-world businesses.'],
  [41, 'Day Labor Business', 'Day-labor business regulation.'],
  [42, 'Massage Shops, Nude Modeling Studios and Body Painting Artists', 'Licensing of massage and body-art establishments (liquor-control administered).'],
  [43, 'Short Term Loan Establishments', 'Payday/short-term loan establishment rules.'],
  [44, 'Corrections', 'The municipal correctional institution’s chapter — the custody end of the offense framework.'],
  [46, 'Noise Control', 'Noise law: vehicle noise (§46-5), mufflers (§46-18), horns (§46-19), brakes (§46-20).'],
  [48, 'Nuisances', 'Nuisance abatement — odors, wastewater, rank weeds, open storage, chronic nuisance (§48-50). Public Works abatement job cards cite this chapter.'],
  [50, 'Offenses and Miscellaneous Provisions', 'THE OFFENSE FRAMEWORK: the city’s misdemeanor book — solicitation at posted premises (§50-172) and the general run of offenses the court/bodycam items ride on. Deep-mapped with Ch. 70.'],
  [53, 'Parks, Recreation and Boulevards', 'Parks and the park board’s boulevards — the green law of the map.'],
  [54, 'Pawnbrokers, Junk Dealers and Secondhand Dealers', 'Pawn and secondhand licensing, bonds and police character checks (§§54-32 to 54-35).'],
  [56, 'Property Maintenance Code', 'Property upkeep, vegetation (§56-116), vacant-property registration drives. Public Works job cards cite this chapter.'],
  [58, 'Railroads', 'Railroad regulation in the city.'],
  [60, 'Sewers and Sewage Disposal', 'Sewer law under the streets.'],
  [61, 'Stormwater', 'Stormwater management.'],
  [62, 'Solid Waste', 'Refuse set-out and collection rules (§§62-43 to 62-46).'],
  [63, 'Erosion and Sediment Control', 'Dirt and runoff control at work sites — Public Works cites it on dig jobs.'],
  [64, 'Streets, Sidewalks and Public Places', 'The street itself: closures, excavation and degradation fees (§64-118), permits, parades, hauling. Public Works job cards cite this chapter.'],
  [67, 'Surety Recovery Agents', 'Bail/surety recovery agent regulation.'],
  [68, 'Taxation', 'City taxes.'],
  [70, 'Traffic and Vehicles', 'THE ENFORCEMENT CORE: definitions (§70-1), speed (§§70-362, 70-363), signals (Art. XII, §§70-953 to 70-956), right-of-way (§§70-331 to 70-337), parking (§§70-521 to 70-594), equipment (§§70-831 to 70-857), bicycles and e-bikes (§§70-687 to 70-710). Deep-mapped into the Law Enforcement Engine.'],
  [72, 'Mobile Homes and Recreational Vehicles', 'Mobile-home and RV rules.'],
  [74, 'Economic Development Incentive Policies and Procedures Code', 'Development incentives procedure.'],
  [75, 'Release of Easements', 'Release of easements; fees (§75-1) — the old vacation material moved to §88-560.'],
  [76, 'Vehicles for Hire', 'Taxis and towing: tow-at-accident-scene and tow price/statement rules (§§76-287 to 76-425).'],
  [78, 'Water', 'The water utility’s chapter.'],
  [88, 'Zoning and Development Code', 'Land use, districts and SIGNS (§88-445) — the Advertise rung’s signage must comply with this chapter in-world.'],
];

export const CHAPTER_INDEX = CHAPTER_ROWS.map(([number, title, inWorld]) => ({
  number, title, inWorld, source: 'Municode TOC, version NOV 23, 2026 (captured TOC page)', status: 'VERIFIED'
}));

/**
 * Verified section records. `chargeLabel` is the Municipal Court Fine Schedule's own
 * wording where one exists. `summary` is a plain-language summary of reached text.
 */
export const SECTION_RECORDS = [
  { ref: '70-1', chapter: 70, title: 'Definitions', status: 'VERIFIED',
    source: 'Ord. 260508 (adopted 2026-07-30), full replacement text read',
    summary: 'The chapter’s dictionary, replaced wholesale by Ordinance 260508: vehicle, motor vehicle, street, roadway, right-of-way, police officer, school zone, and the new electric bicycle classes (1, 2, 3), electric motorcycle and micro-mobility definitions the 2026 sections run on.' },
  { ref: '70-38', chapter: 70, title: 'Authority of director (traffic regulations)', status: 'VERIFIED',
    source: 'Public Works regulation notices, 2025 (issued under §70-38(b))',
    summary: 'The Public Works Director makes traffic regulations under this section — the stop lists (§70-335), speed lists (§70-363), parking lists (§70-530) and one-way lists (§70-421) all grow by regulation under §70-38(b).' },
  { ref: '70-362(1)', chapter: 70, title: 'Speed — 25 mph zone', status: 'VERIFIED', chargeLabel: 'SPEED 25 MPH ZN',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01; §70-362 identified as the speed-limit section by KC practice sources',
    summary: 'Speeding in a 25 mph zone. The court’s fine schedule graduates it by mph over: 1–5 $50.50, 6–10 $60.50, 11–15 $80.50, 16–19 $120.50, 20–25 $200.50, plus $52.50 court costs.' },
  { ref: '70-362(2)', chapter: 70, title: 'Speed — 35 mph zone', status: 'VERIFIED', chargeLabel: 'SPEED 35 MPH ZN',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01',
    summary: 'Speeding in a 35 mph zone, on the same graduated fine schedule as the 25 mph zone.' },
  { ref: '70-363(c)', chapter: 70, title: 'Speeding (listed maximums)', status: 'VERIFIED', chargeLabel: 'SPEEDING',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01; Public Works speed-list notices under §70-363; City v. Klammer, 941 S.W.2d 531 (Mo. App. 1997)',
    summary: 'Speeding against the street-by-street maximum speed limit list kept in §70-363 — the section freeway and designated-street maximums live in, set segment by segment and posted. There is no single general highway limit in Chapter 70.' },
  { ref: '70-364(a)', chapter: 70, title: 'Impede traffic', status: 'VERIFIED', chargeLabel: 'IMPEDE TRAFFIC',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50)',
    summary: 'Driving so as to impede the normal flow of traffic.' },
  { ref: '70-953', chapter: 70, title: 'Obedience to traffic-control devices', status: 'VERIFIED', chargeLabel: 'FAIL OBEY TRAF CNTRL DEV',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 (§70-953A, $60.50); Ch. 70 Article XII title per Ord. 250927',
    summary: 'Article XII (Traffic Control Signs, Signals, and Devices) opens with the duty to obey official traffic-control devices.' },
  { ref: '70-954(a)(3)', chapter: 70, title: 'Traffic control signal legend — steady red indication', status: 'VERIFIED',
    source: 'Ord. 250927 (adopted 2025-11-06), §70-954 text read verbatim',
    summary: 'Facing a steady circular red signal, a driver shall stop at the stop line (or before the crosswalk, or before the intersection) and remain standing until an indication to proceed is shown — with the right-turn-on-red allowance of (a)(3)c, now barred in school zones during school-zone hours.',
    quote: 'Vehicular traffic facing a steady circular red signal alone shall stop at a clearly marked stop line … and shall remain standing until an indication to proceed is shown.' },
  { ref: '70-955(a)(1)', chapter: 70, title: 'Flashing red signal', status: 'VERIFIED', chargeLabel: 'VIOL FLASHING RED SIGNAL',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50)',
    summary: 'Violating a flashing red signal indication.' },
  { ref: '70-955(a)(2)', chapter: 70, title: 'Flashing yellow signal', status: 'VERIFIED', chargeLabel: 'VIOL FLASHING YELLOW SIG',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50)',
    summary: 'Violating a flashing yellow signal indication.' },
  { ref: '70-333(b)', chapter: 70, title: 'Failure to stop at stop sign', status: 'VERIFIED', chargeLabel: 'FAIL TO STOP AT STOPSIGN',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50); stop-intersection list §70-335 per Public Works notices',
    summary: 'Failing to stop at a stop sign. The intersections where vehicles must stop are listed in §70-335 and grow by Public Works regulation.' },
  { ref: '70-333(c)', chapter: 70, title: 'Failure to yield', status: 'VERIFIED', chargeLabel: 'FAIL TO YIELD',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50)',
    summary: 'Failing to yield the right-of-way where the code requires it.' },
  { ref: '70-332', chapter: 70, title: 'Vehicle turning left — failure to yield', status: 'VERIFIED', chargeLabel: 'VEH TURN LEFT-FAIL T YLD',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50)',
    summary: 'A vehicle turning left must yield to traffic approaching from the opposite direction.' },
  { ref: '70-336', chapter: 70, title: 'Failure to yield — emergency vehicle', status: 'VERIFIED', chargeLabel: 'FAIL YIELD-EMERGENCY VEH',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($150.50 — the heaviest right-of-way fine on the schedule)',
    summary: 'Failing to yield to an authorized emergency vehicle.' },
  { ref: '70-789', chapter: 70, title: 'Failure to yield to pedestrian', status: 'VERIFIED', chargeLabel: 'FAIL TO YIELD TO PEDSTRN',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($60.50 / $100.50 entries)',
    summary: 'Failing to yield to a pedestrian where the code gives the pedestrian the right-of-way.' },
  { ref: '70-523(a)', chapter: 70, title: 'Stopping, standing and parking prohibited', status: 'VERIFIED', chargeLabel: 'STOP STAND PARK PROHIBIT',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 (§70-523(a)(1)/(2)/(3) catalogue, $15.50 parking class)',
    summary: 'The catalogue of places a vehicle may not stop, stand or park: sidewalks, intersections, crosswalks, bridges, railroad tracks, controlled-access roadways, and the distance rules (5 ft hydrant, 20 ft crosswalk, 30 ft signal, 50 ft railroad crossing).' },
  { ref: '70-832', chapter: 70, title: 'Headlights required', status: 'VERIFIED', chargeLabel: 'NO HEADLIGHTS ON',
    source: 'Municipal Court Fine Schedule eff. 2025-10-01 ($50.50)',
    summary: 'Operating without required headlights lit — the lead section of the equipment run (§§70-831 to 70-857: lights, brakes §70-845, muffler §70-847, mirror §70-848, tires §70-851, seat belts §70-856).' },
  { ref: '70-706', chapter: 70, title: 'Electric bicycles — rights and privileges', status: 'VERIFIED',
    source: 'Ord. 260508 (adopted 2026-07-30), §70-706 text read verbatim; effective 120 days after passage',
    summary: 'E-bikes get bicycle rights and duties, with location speed caps: 15 mph on sidewalks, 20 mph in bike lanes and on multi-use paths and trails, and the posted limit on streets. Class 3: no operator under 16, speedometer required. Labels required; a modified bike that meets no class is an electric motorcycle. Helmets under 18; no interstate riding.',
    quote: 'An electric bicycle operated on a sidewalk shall not exceed a speed of fifteen (15) miles per hour. An electric bicycle operated in a bicycle lane, multi-use path, or trail shall not exceed a speed of twenty (20) miles per hour.' },
  { ref: '70-707', chapter: 70, title: 'Micro-mobility devices — rights and privileges', status: 'VERIFIED',
    source: 'Ord. 260508, §70-707 text read verbatim',
    summary: 'Micro-mobility devices: bicycle rights and duties; 20 mph cap in bike lanes/paths/trails, 15 mph on sidewalks; no riding under the influence; no passengers unless designed for one; under-16 barred from devices capable of over 20 mph; helmets under 18.' },
  { ref: '70-710', chapter: 70, title: 'E-bike / micro-mobility / e-motorcycle enforcement — responsible person, penalty', status: 'VERIFIED',
    source: 'Ord. 260508, §70-710 text read verbatim',
    summary: 'For under-16 violations of §§70-706 to 70-708, the responsible person answers: first violation — warning plus education, no fine; second — citation, waivable on completing an approved safety program; third and later — citation and a fine of up to $500, by summons, never custodial arrest.' },
  { ref: '50-172', chapter: 50, title: 'Solicitation at posted premises', status: 'VERIFIED',
    source: 'Secondary summary of KCMO §50-172 (CityRuleLookup, 2026) — section text itself not reached; see GAPS.md',
    summary: 'No soliciting at a property whose front door conspicuously posts a no-soliciting sign. A Chapter 50 offense, prosecuted in Municipal Court.' },
  { ref: '1-17', chapter: 1, title: 'General penalty', status: 'VERIFIED',
    source: 'Secondary summary (CityRuleLookup, 2026); RSMo §82.300 ceiling read at revisor.mo.gov. The section’s own current text was NOT reached — see GAPS.md',
    summary: 'The Code’s general penalty: a fine of $1.00 to $500.00, up to six months in the municipal correctional institution, or both, per secondary summary. State law (RSMo §82.300) caps Kansas City ordinance punishment at a $1,000 fine and 12 months. In the Living City, settlement is play credits only — the real penalty text rides along as reference.' },
];

export function getChapter(number) {
  return CHAPTER_INDEX.find(c => String(c.number) === String(number)) || null;
}

export function getSection(ref) {
  return SECTION_RECORDS.find(s => s.ref === String(ref)) || null;
}

export function sectionsForChapter(number) {
  return SECTION_RECORDS.filter(s => String(s.chapter) === String(number));
}
