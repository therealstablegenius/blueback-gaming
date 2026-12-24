// CITY LIFE — pure rules for who lives in every apartment and who is on the street, around the clock.
// All people are invented. No real residents, no tracking. Play credits only.
export const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) | 0; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SURNAMES = ['Okafor', 'Whitfield', 'Ramirez', 'Nguyen', 'Brooks', 'Delacroix', 'Haddad', 'Mbeki', 'Carver', 'Lindqvist', 'Ortega', 'Pruitt', 'Banks', 'Tanaka', 'Mensah', 'Rowe', 'Santos', 'Vail', 'Duarte', 'Bell'];
const ADULTS = ['Imani', 'Desmond', 'Lucia', 'Elijah', 'Nadia', 'Silas', 'Priya', 'Calvin', 'Marguerite', 'Jamal', 'Greta', 'Rafael', 'Odessa', 'Tavion', 'Cleo', 'Marcus', 'June', 'Dre', 'Ines', 'Malik'];
const KIDS = ['Zuri', 'Mateo', 'Amara', 'Theo', 'Nia', 'Kai', 'Layla', 'Jaden', 'Maya', 'Eli', 'Sade', 'Omar'];
const PETS = [['dog', 'Biscuit'], ['dog', 'Duke'], ['cat', 'Mochi'], ['dog', 'Pepper'], ['cat', 'Smokey'], ['dog', 'Rex'], ['bird', 'Sunny']];
const JOBS = ['nurse', 'bus driver', 'line cook', 'teacher', 'barber', 'mechanic', 'clerk', 'dispatcher', 'electrician', 'cashier', 'DJ', 'night janitor'];
export const FAMILY_KINDS = ['couple', 'single parent', 'big family', 'grandparents and grandkids', 'roommates', 'young family'];

/** One household per apartment. Always at least one person, usually a family; roughly a third keep a pet. */
export function makeHouseholds(seed, apartments) {
  const r = mulberry(seed), pick = (a) => a[Math.floor(r() * a.length)], out = [];
  for (let i = 0; i < apartments; i++) {
    const name = pick(SURNAMES), kind = pick(FAMILY_KINDS), members = [];
    const adults = kind === 'single parent' ? 1 : kind === 'roommates' ? 2 + (r() < 0.4 ? 1 : 0) : 2;
    const kids = kind === 'couple' || kind === 'roommates' ? 0 : kind === 'big family' ? 3 + Math.floor(r() * 2) : kind === 'grandparents and grandkids' ? 2 : 1 + Math.floor(r() * 2);
    for (let a = 0; a < adults; a++) { const elder = kind === 'grandparents and grandkids'; members.push({ name: pick(ADULTS), role: elder ? 'grandparent' : 'adult', age: elder ? 66 + Math.floor(r() * 15) : 24 + Math.floor(r() * 36), job: elder ? 'retired' : pick(JOBS), shift: r() < 0.22 ? 'night' : 'day' }); }
    for (let k = 0; k < kids; k++) members.push({ name: pick(KIDS), role: 'child', age: 2 + Math.floor(r() * 15), job: 'school', shift: 'day' });
    const pets = r() < 0.38 ? [PETS[Math.floor(r() * PETS.length)]] .map(([type, n]) => ({ type, name: n })) : [];
    out.push({ id: 'H' + (i + 1), apt: i + 1, family: name, kind, members, pets });
  }
  return out;
}

/** Where is this person at this hour? Day shifts work 8–17, night shifts 20–6, children are at school 8–15. Evenings and weekends spill onto the street. */
export function whereIs(person, hour, weekend = false) {
  const h = ((hour % 24) + 24) % 24;
  if (person.age < 5) return h >= 7 && h < 20 ? 'home' : 'asleep';
  if (person.role === 'child') { if (!weekend && h >= 8 && h < 15) return 'school'; if (h >= 15 && h < 19) return 'street'; if (h >= 19 && h < 21) return 'home'; return h >= 21 || h < 7 ? 'asleep' : 'home'; }
  if (person.job === 'retired') { if (h >= 9 && h < 12) return 'street'; if (h >= 15 && h < 18) return 'street'; return h >= 21 || h < 6 ? 'asleep' : 'home'; }
  if (person.shift === 'night') { if (h >= 20 || h < 6) return 'work'; if (h >= 6 && h < 15) return 'asleep'; return h < 18 ? 'home' : 'street'; }
  if (!weekend && h >= 8 && h < 17) return 'work';
  if (h >= 17 && h < 22) return h % 2 ? 'street' : 'home';
  if (h >= 22 || h < 6) return 'asleep';
  return h < 8 ? 'street' : 'home';
}

const h24 = (h) => ((h % 24) + 24) % 24;
/** Which households have lights on and how many are home. */
export function snapshot(households, hour, weekend = false) {
  let home = 0, street = 0, work = 0, school = 0, asleep = 0, lit = 0;
  for (const hh of households) { let anyAwakeHome = false; for (const m of hh.members) { const w = whereIs(m, hour, weekend); if (w === 'home') { home++; anyAwakeHome = true; } else if (w === 'street') street++; else if (w === 'work') work++; else if (w === 'school') school++; else asleep++; } if (anyAwakeHome || ((h24(hour) >= 22 || h24(hour) < 6) && ((hh.apt * 7 + hour * 13) % 5 === 0))) lit++; }
  return { home, street, work, school, asleep, lit, households: households.length };
}

/** Never zero: even at 4 a.m. someone is out (night shift, dog walker, a late bus). `size` is how busy the district is (1 = normal). */
export function walkerTarget(hour, size = 1, weekend = false) {
  const h = ((hour % 24) + 24) % 24;
  const base = h >= 7 && h < 9 ? 40 : h >= 9 && h < 16 ? 28 : h >= 16 && h < 21 ? 46 : h >= 21 && h < 24 ? 26 : 12;
  return Math.max(10, Math.round(base * size * (weekend ? 1.25 : 1)));
}

/** Who is walking, built from the households that are out right now: adults, kids with an adult, and pets on leashes. */
export function streetCast(households, hour, seed = 1, weekend = false, max = 40) {
  const r = mulberry(seed + hour * 131), cast = [];
  for (const hh of households) {
    const out = hh.members.filter((m) => whereIs(m, hour, weekend) === 'street');
    if (!out.length) continue;
    const group = { household: hh.id, family: hh.family, people: out, pets: hh.pets.filter(() => r() < 0.7) };
    cast.push(group);
  }
  // shuffle deterministically, then cap
  for (let i = cast.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cast[i], cast[j]] = [cast[j], cast[i]]; }
  const night = [{ household: 'night-1', family: 'Night shift', people: [{ name: 'Wendell', role: 'adult', age: 41, job: 'night janitor', shift: 'night' }], pets: [] }];
  const list = cast.slice(0, max); return list.length ? list : night;
}
