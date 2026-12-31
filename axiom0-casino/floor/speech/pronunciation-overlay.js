// PRONUNCIATION OVERLAY — companion dictionary for Howard's
// AerospaceSpeechEngine v2 (his file is never edited).
//
// His follow-up note proposed a CMU-style dictionary beside the rule
// fallback; this overlay is that idea at flight-vocabulary scale. Words
// whose spelling misleads the rule-based G2P — irregular words and the
// flight's proper nouns — map here to explicit phoneme-ID sequences in
// his 41-entry ARPAbet LUT (ids as published in his PH table). Everything
// else falls back to his textToPhonemes unchanged.
//
// Measured G2P misses this overlay corrects (headless smoke, 2026-12-27):
//   gauge    -> G AE AH JH   (his)   G EY JH        (overlay)
//   Kansas   -> K AE N S AE S        K AE N Z AH S
//   Missouri -> M IH S S AW R IH     M IH Z UH R IY
//   wilco    -> W IH L K AA          W IH L K OW
//   readback -> R IY D B AE K K      R IY D B AE K
//   Skylark  -> S K Y L AA R K       S K AY L AA R K
//   heading  -> HH IY D IH NG        HH EH D IH NG

/** Phoneme IDs, mirroring the PH table published in AerospaceSpeechEngine.v2.js. */
export const PH_IDS = Object.freeze({
  SIL: 0, AA: 1, AE: 2, AH: 3, AO: 4, AW: 5, AY: 6, EH: 7, ER: 8, EY: 9,
  IH: 10, IY: 11, OW: 12, OY: 13, UH: 14, UW: 15,
  P: 16, B: 17, T: 18, D: 19, K: 20, G: 21,
  F: 22, V: 23, TH: 24, DH: 25, S: 26, Z: 27, SH: 28, ZH: 29, HH: 30,
  CH: 31, JH: 32, M: 33, N: 34, NG: 35, L: 36, R: 37, W: 38, Y: 39,
});
const seq = (...names) => Object.freeze(names.map(n => PH_IDS[n]));

/** word (lowercase, unpunctuated) -> frozen phoneme-ID sequence. */
export const PRONUNCIATION_OVERLAY = Object.freeze({
  // proper nouns of the flight's world
  wheeler: seq('W', 'IY', 'L', 'ER'),
  kansas: seq('K', 'AE', 'N', 'Z', 'AH', 'S'),
  missouri: seq('M', 'IH', 'Z', 'UH', 'R', 'IY'),
  troost: seq('T', 'R', 'UW', 'S', 'T'),
  skylark: seq('S', 'K', 'AY', 'L', 'AA', 'R', 'K'),
  longbow: seq('L', 'AO', 'NG', 'B', 'OW'),
  mule: seq('M', 'Y', 'UW', 'L'),
  merlin: seq('M', 'ER', 'L', 'IH', 'N'),
  discovery: seq('D', 'IH', 'S', 'K', 'AH', 'V', 'ER', 'IY'),
  // irregular flight vocabulary
  gauge: seq('G', 'EY', 'JH'),
  gauges: seq('G', 'EY', 'JH', 'IH', 'Z'),
  wilco: seq('W', 'IH', 'L', 'K', 'OW'),
  readback: seq('R', 'IY', 'D', 'B', 'AE', 'K'),
  altimeter: seq('AE', 'L', 'T', 'IH', 'M', 'AH', 'T', 'ER'),
  squawk: seq('S', 'K', 'W', 'AO', 'K'),
  niner: seq('N', 'AY', 'N', 'ER'),
  fadec: seq('F', 'EY', 'D', 'EH', 'K'),
  atis: seq('EY', 'T', 'IH', 'S'),
  heading: seq('HH', 'EH', 'D', 'IH', 'NG'),
  carburetor: seq('K', 'AA', 'R', 'B', 'ER', 'EY', 'T', 'ER'),
  avenue: seq('AE', 'V', 'AH', 'N', 'UW'),
  takeoff: seq('T', 'EY', 'K', 'AO', 'F'),
  debrief: seq('D', 'IY', 'B', 'R', 'IY', 'F'),
  stadiums: seq('S', 'T', 'EY', 'D', 'IY', 'AH', 'M', 'Z'),
  hangar: seq('HH', 'AE', 'NG', 'ER'),
  chamber: seq('CH', 'EY', 'M', 'B', 'ER'),
  xray: seq('EH', 'K', 'S', 'R', 'EY'),
  // the phonetic alphabet, spoken as words on the radio
  alpha: seq('AE', 'L', 'F', 'AH'),
  bravo: seq('B', 'R', 'AA', 'V', 'OW'),
  charlie: seq('CH', 'AA', 'R', 'L', 'IY'),
  delta: seq('D', 'EH', 'L', 'T', 'AH'),
  echo: seq('EH', 'K', 'OW'),
  foxtrot: seq('F', 'AA', 'K', 'S', 'T', 'R', 'AA', 'T'),
  golf: seq('G', 'AA', 'L', 'F'),
  hotel: seq('HH', 'OW', 'T', 'EH', 'L'),
  india: seq('IH', 'N', 'D', 'IY', 'AH'),
  juliett: seq('JH', 'UW', 'L', 'IY', 'EH', 'T'),
  kilo: seq('K', 'IY', 'L', 'OW'),
  lima: seq('L', 'IY', 'M', 'AH'),
  mike: seq('M', 'AY', 'K'),
  november: seq('N', 'OW', 'V', 'EH', 'M', 'B', 'ER'),
  oscar: seq('AA', 'S', 'K', 'ER'),
  papa: seq('P', 'AA', 'P', 'AH'),
  quebec: seq('K', 'W', 'EH', 'B', 'EH', 'K'),
  romeo: seq('R', 'OW', 'M', 'IY', 'OW'),
  sierra: seq('S', 'IY', 'EH', 'R', 'AH'),
  tango: seq('T', 'AE', 'NG', 'G', 'OW'),
  uniform: seq('Y', 'UW', 'N', 'AH', 'F', 'AO', 'R', 'M'),
  victor: seq('V', 'IH', 'K', 'T', 'ER'),
  whiskey: seq('W', 'IH', 'S', 'K', 'IY'),
  yankee: seq('Y', 'AE', 'NG', 'K', 'IY'),
  zulu: seq('Z', 'UW', 'L', 'UW'),
});

/** Overlay lookup: the word's phoneme IDs, or null to fall back to G2P. */
export function overlayFor(word) {
  return PRONUNCIATION_OVERLAY[String(word).toLowerCase()] || null;
}
