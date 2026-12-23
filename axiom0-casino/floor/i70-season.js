/**
 * I-70 SEASON — what month it is in Missouri, for the trees and the grass. Worked out once from the Kansas City date the game shows.
 * Oaks are bare from late November until early April; cedars stay green all year and are not in here. Colours only, no randomness.
 * Test hook: i70.html?season=winter (or spring, summer, fall).
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Starts, as month * 100 + day. */
const FROM = [[405, 'spring'], [510, 'summer'], [1010, 'fall'], [1125, 'winter']];
/** ground: the plain grass by day and by night. lawn: mown grass in town. turf: how far the detailed grass goes from its own green toward
 *  a colour (times its brightness), and how much of it does. oak: darkest and brightest leaf; leaves = share of a summer crown; twigs show below 1. */
export const SEASONS = Object.freeze({
  spring: { ground: [0x628238, 0x1d2c17], lawn: '#62883c', turf: null, oak: { dark: [44, 58, 14], light: [152, 172, 66], leaves: 0.6 } },
  summer: { ground: [0x5d7a3a, 0x1c2a18], lawn: '#5d7a3a', turf: null, oak: { dark: [20, 36, 12], light: [124, 142, 50], leaves: 1 } },
  fall: { ground: [0x74773f, 0x232819], lawn: '#6d7a3e', turf: { colour: [1.4, 1.24, 0.7], most: 0.6 }, oak: { dark: [58, 42, 24], light: [138, 102, 56], leaves: 0.8 } },
  winter: { ground: [0x7b7156, 0x26241d], lawn: '#7b7252', turf: { colour: [1.95, 1.62, 0.98], most: 0.95 }, oak: { dark: [62, 42, 26], light: [142, 104, 66], leaves: 0.05 } },
});
/** date = the Kansas City date as kc-sky.js writes it: 'Wed Dec 23, 2026'. force = a season by name. */
export function seasonFor(date, force = null) {
  if (Object.hasOwn(SEASONS, force ?? '')) return { name: force, ...SEASONS[force] };
  const [, month, day] = /([A-Z][a-z]{2}) (\d+),/.exec(date) ?? [], n = (MONTHS.indexOf(month) + 1) * 100 + Number(day), name = n >= 100 ? FROM.findLast(([from]) => n >= from)?.[1] ?? 'winter' : 'summer';
  return { name, ...SEASONS[name] };
}
/** I-70's own winter oaks: grey wood and fine twigs, no leaf clumps, and less night glow: pale wood would look frosted. antialias = whether the screen can soften their edges. */
export const bareOak = (antialias) => ({ dark: [74, 64, 53], light: [146, 131, 110], leaves: 0, bare: true, blend: !antialias, cut: antialias ? 0 : 0.06, glow: 0.4 });
