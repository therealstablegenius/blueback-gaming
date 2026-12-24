// IN THE MARGIN — mountain data.
// Slots 1–3 are Howard's REAL named peaks from his Mandingo Range simulation kit
// (vendor/MandingoRangeSim.html) — they outrank the earlier working names.
// Slots 4–8 are working names in the same sector-challenge pattern (Howard can rename).
export const MOUNTAINS = [
  { n: 1, name: "Mt Truth", root: "Truth",
    summit: "1,500 m",
    modes: ["Sector 1 — Range Expedition"],
    hazard: "HARMATTAN CROSSWIND SHEAR",
    tagline: "Terraced sandstone plateaus. The wind comes sideways and means it.",
    playable: true, rangeSector: 1 },
  { n: 2, name: "Mt Prospect", root: "Prospect",
    summit: "1,750 m",
    modes: ["Sector 2 — Range Expedition"],
    hazard: "MAGNETIC SCREE · μ = 0.22 · SLIDES ABOVE 34°",
    tagline: "Razor ironstone crest. Loose ore underfoot — trust nothing that glitters.",
    playable: true, rangeSector: 2 },
  { n: 3, name: "Mt Independence", root: "Independence",
    summit: "1,945 m",
    modes: ["Sector 3 — Range Expedition"],
    hazard: "HYPOXIC WHITEOUT · VISIBILITY 18 M",
    tagline: "The granite dome. Thin air, white dark, and the Keeper's weather.",
    playable: true, rangeSector: 3 },
  { n: 4, name: "Mt Paseo", root: "Paseo",
    summit: "—",
    modes: ["Flight / Glide", "Summit Climb"],
    hazard: "SECTOR NOT YET CHARTED",
    tagline: "The sky is a route, if you read it right. (Working name.)",
    playable: false },
  { n: 5, name: "Mt Linwood", root: "Linwood",
    summit: "—",
    modes: ["Crouch / Stealth", "Night Climb"],
    hazard: "SECTOR NOT YET CHARTED",
    tagline: "Climb unseen. The mountain is listening. (Working name.)",
    playable: false },
  { n: 6, name: "Mt Vine", root: "Vine",
    summit: "—",
    modes: ["Squad Mission", "Assault Climb"],
    hazard: "SECTOR NOT YET CHARTED",
    tagline: "You do not climb this one alone. Lead. (Working name.)",
    playable: false },
  { n: 7, name: "Mt Swope", root: "Swope",
    summit: "—",
    modes: ["All Modes — Gauntlet"],
    hazard: "SECTOR NOT YET CHARTED",
    tagline: "Everything you have learned, written small. (Working name.)",
    playable: false },
  { n: 8, name: "Mt Truman", root: "Truman",
    summit: "—",
    modes: ["The Last Gate Climb", "Multi-Pitch Rope"],
    hazard: "SECTOR NOT YET CHARTED",
    tagline: "The hardest page before the last one. (Working name.)",
    playable: false },
  { n: 9, name: "Mt Mandingo", root: "Mandingo",
    summit: "—",
    modes: ["The Finale"],
    hazard: "SEALED",
    tagline: "Where the Keeper waits. Write your name in the margin.",
    playable: false, finale: true },
];

export const WORKING_NAMES_NOTE =
  "Peaks 1–3 are the real peaks of Howard's Mandingo Range. Peaks 4–8 carry working names — Howard can rename any of them.";

// Pure helpers (unit-tested).
export function isFinaleUnlocked(climbed) {
  return Array.isArray(climbed) && [1,2,3,4,5,6,7,8].every(n => climbed.includes(n));
}
export function mountainState(m, climbed) {
  if (m.finale) return isFinaleUnlocked(climbed) ? "unsealed" : "sealed";
  if (climbed.includes(m.n)) return "climbed";
  if (m.playable) return "open";
  return "uncharted";
}
