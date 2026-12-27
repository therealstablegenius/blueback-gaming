// Blueback SimKit — I-70 corridor landmark dataset (St. Louis + the road).
//
// Verification discipline follows the shared-maps landmark-anchors.js
// house rule: every entry carries its source and the date it was checked,
// plus an honest confidence. `fact` fields were verified against the
// sources named on 2026-12-27. lat/lon are public reference coordinates
// for the named places (confidence 'reference') — placement-grade for a
// game map, NOT surveyed; a surveyed pass owns final placement, exactly
// as the KC anchor table states for its own entries.
//
// The Gateway Arch set piece already exists in the game build
// (floor/stl-landmarks.js — true weighted-catenary geometry per NPS).
// This dataset is the corridor-level anchor table that build and the
// corridor sim share; it does not duplicate that geometry.

const CHECKED = '2026-12-27';

export const LANDMARKS = Object.freeze([
  // ---- St. Louis city anchors (dock to the STL expansion at these) ----
  { id: 'stl-arch', name: 'Gateway Arch', kind: 'monument', city: 'stl', lat: 38.6247, lon: -90.1850, heightM: 192,
    fact: '630 ft tall and 630 ft wide, tallest man-made monument in the US; tram ride to the top; grounds and museum free. Gateway Arch National Park.',
    source: 'NPS Gateway Arch FAQ (nps.gov/jeff/faqs.htm)', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-old-courthouse', name: 'Old Courthouse', kind: 'historic', city: 'stl', lat: 38.6259, lon: -90.1893, address: '11 N 4th St',
    fact: 'Reopened May 2025 with all-new museum exhibits; part of Gateway Arch National Park, free.',
    source: 'NPS Gateway Arch FAQ', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-busch-stadium', name: 'Busch Stadium', kind: 'stadium', city: 'stl', lat: 38.6226, lon: -90.1939, address: '700 Clark Ave',
    fact: 'Home of the St. Louis Cardinals, ~46,000 seats; the Arch frames the view beyond center field.',
    source: 'travelquay.com STL guide, figures checked vs mlb.com 2026-12-25', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-union-station', name: 'St. Louis Union Station', kind: 'historic', city: 'stl', lat: 38.6296, lon: -90.2075, address: '1820 Market St',
    fact: '1894 rail headhouse; today the St. Louis Aquarium, the 200-ft St. Louis Wheel, and the Grand Hall light show.',
    source: 'tenstops.com STL guide, checked vs official sources 2026-12-21', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-forest-park', name: 'Forest Park', kind: 'park', city: 'stl', lat: 38.6390, lon: -90.2837,
    fact: '~1,300 acres, site of the 1904 World\'s Fair; holds the Zoo, Art Museum, History Museum and Science Center.',
    source: 'travelquay.com / forestparkforever.org, checked 2026-12-25', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-art-museum', name: 'Saint Louis Art Museum', kind: 'museum', city: 'stl', lat: 38.6396, lon: -90.2945, address: '1 Fine Arts Dr',
    fact: 'Atop Art Hill in Forest Park; general admission free.',
    source: 'tenstops.com STL guide 2026-12-21', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-zoo', name: 'Saint Louis Zoo', kind: 'zoo', city: 'stl', lat: 38.6350, lon: -90.2905, address: '1 Government Dr',
    fact: 'One of the few major US zoos with free general admission; 10,000+ animals.',
    source: 'amzbooking.com STL guide, crawled 2026-12-27', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-city-museum', name: 'City Museum', kind: 'museum', city: 'stl', lat: 38.6336, lon: -90.2073, address: '750 N 16th St',
    fact: 'Bob Cassilly\'s playground in the former International Shoe warehouse: 10-story slide, MonstroCity climbing structure, rooftop bus.',
    source: 'amzbooking.com / roamertrack.com STL guides, 2026-12', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-ab-brewery', name: 'Anheuser-Busch Brewery', kind: 'industrial', city: 'stl', lat: 38.5994, lon: -90.2134, address: '1200 Lynch St, Soulard',
    fact: 'The historic Soulard brewery complex (est. 1852 lineage), a riverfront industrial anchor south of downtown.',
    source: 'public address record', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-lambert', name: 'St. Louis Lambert International Airport (KSTL)', kind: 'airport', city: 'stl', lat: 38.7487, lon: -90.3700,
    fact: 'Corridor exit 235C/236 (Cypress Rd / Natural Bridge Rd). Approach and departure paths cross the corridor\'s east end — the corridor item system flies its sky lanes from here.',
    source: 'floor/i70-exits.js exit list + public airport record', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-enterprise-center', name: 'Enterprise Center', kind: 'arena', city: 'stl', lat: 38.6268, lon: -90.2024, address: '1401 Clark Ave',
    fact: 'Home of the St. Louis Blues, downtown at Clark Ave & 14th St.',
    source: 'reverbico.com STL guide 2026-12', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-stan-musial-bridge', name: 'Stan Musial Veterans Memorial Bridge', kind: 'bridge', city: 'stl', lat: 38.6435, lon: -90.1789,
    fact: 'Carries I-70 across the Mississippi (the corridor\'s own east terminus crossing). Cable-stayed, 1,500-ft main span, opened Feb 2014; towers ~435 ft above the deck line.',
    source: 'FHWA opening release 2014 + Wikipedia, checked 2026-12-27', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-mlk-bridge', name: 'Martin Luther King Bridge', kind: 'bridge', city: 'stl', lat: 38.6314, lon: -90.1807,
    fact: 'Cantilever through-truss (1951) linking downtown STL to East St. Louis, ~1 mile south of the Stan Musial span; renamed 1968.',
    source: 'Wikipedia / bridge guides, checked 2026-12-27', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'stl-poplar-bridge', name: 'Poplar Street Bridge (Congressman William L. Clay Sr. Bridge)', kind: 'bridge', city: 'stl', lat: 38.6195, lon: -90.1830,
    fact: 'Carries I-55 / I-64 / US 40 across the Mississippi south of the Arch grounds (opened 1967).',
    source: 'Wikipedia / NPS visitor directions, checked 2026-12-27', sourceDate: CHECKED, confidence: 'reference' },

  // ---- Corridor anchors (mile-anchored to the route) ----
  { id: 'cor-rocheport-bridge', name: 'Missouri River — Lance Corporal Leon Deraps I-70 Bridge (Rocheport)', kind: 'bridge', mile: 114.71, lat: 38.95968, lon: -92.54515,
    fact: 'NEW twin bridges: replacement completed end of 2024, each direction 3 lanes; the 1960 truss was demolished Sept 2023. ~37,000 vehicles/day incl. ~8,800 commercial. I-70 mile 114.71 per the game exit dataset.',
    source: 'Wikipedia Rocheport Bridge + MoDOT ribbon-cutting release, checked 2026-12-27', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'cor-blanchette-bridge', name: 'Missouri River — Blanchette Memorial Bridge (St. Charles)', kind: 'bridge', mile: 230.13, lat: 38.76418, lon: -90.48227,
    fact: 'I-70\'s Missouri River crossing into St. Charles County, mile 230.13 per the game exit dataset; river barges pass beneath (corridor item system).',
    source: 'floor/i70-exits.js RIVERS + public bridge record', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'cor-mizzou-columns', name: 'The Columns — University of Missouri, Columbia', kind: 'landmark', mile: 126.55, lat: 38.9463, lon: -92.3290,
    fact: 'Six Ionic columns on Francis Quadrangle, all that remains of Academic Hall (burned 1892); the emblem of Mizzou, just south of exit 126.',
    source: 'public university record', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'cor-hermann', name: 'Hermann — Missouri wine country turnoff', kind: 'town-anchor', mile: 174.98, lat: 38.7042, lon: -91.4365,
    fact: 'Exit 175 (Route 19, New Florence) is the corridor\'s Hermann turnoff: German-heritage wine town on the Missouri River bluffs, ~13 mi south of the exit.',
    source: 'floor/i70-exits.js exit 175 + camping-spirit.com MO river guide 2026-10', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'cor-st-charles-main', name: 'St. Charles Historic Main Street', kind: 'historic', mile: 228.28, lat: 38.7839, lon: -90.4813,
    fact: 'Brick-paved Main Street with the First Missouri State Capitol (1821–1826, State Historic Site) and Frontier Park, where Lewis & Clark set off in May 1804.',
    source: 'camping-spirit.com MO river guide, facts checked 2026-10', sourceDate: CHECKED, confidence: 'reference' },
  { id: 'cor-boonville', name: 'Boonville', kind: 'town-anchor', mile: 101.78, lat: 38.93571, lon: -92.77650,
    fact: 'River town at exits 101–106; the Katy Trail crosses the corridor here and the Rocheport bridge approach begins just east.',
    source: 'floor/i70-exits.js + MoDOT Improve I-70 Boonville–Rocheport project page, checked 2026-12-27', sourceDate: CHECKED, confidence: 'reference' },
].map(o => Object.freeze(o)));

export function landmarkById(id) { return LANDMARKS.find(l => l.id === id) || null; }
export function landmarksNearMile(mile, tolMi = 2) {
  return LANDMARKS.filter(l => Number.isFinite(l.mile) && Math.abs(l.mile - mile) <= tolMi);
}
