/**
 * THE LAW LIBRARY: twelve more charges for the Yard Court, grown out of the
 * SimKit law decks (simkit-law.js — evidence, trial, moot) in the docket's own
 * format. These are crimes against the record itself: the unverified photo,
 * the repeated story, the coached witness. Same shape as court-offences.js —
 * id|charge|class|scene|scene|evidence|evidence|defense|defense, {v} the other
 * person, {at} part of town, {t} time, {m} money — so a law case is built the
 * same way a docket case is (court-cases.js): one charge, one scene, one piece
 * of evidence, one defense, named from the case number. The big docket keeps
 * its 1,000; the Library is a second shelf of 96, KC-… no — LAW-001 to
 * LAW-096, heard in the evidence room. All invented for the game: no real
 * person, case or address, and not legal advice.
 */
export const LAW_GROUPS = Object.freeze({ law: 'The Law Library: crimes against the record' });
const T = {
law: `
lawphoto|Passing off an unverified photograph|D|showed the jury a photograph {at} and swore it was the scene, though nobody could say who took it|handed up a timestamped photo of {v} {at} with no name, no camera and no chain behind it|A clerk's log shows the photo arrived by text from an unknown number.|The photo's own file data names a different street than the one claimed.|I believed it was real. Believing is not a crime.|The prosecutor told me it was verified. Ask the prosecutor.
lawhearsay|Swearing to somebody else's story|E|took the stand {at} and told the court what a cousin claimed to have seen|repeated a bystander's account of a fight {at} as if it were seen firsthand|The witness admitted on cross that the scene was never visited.|Three people heard the witness say the story came from somebody else.|I was nervous and mixed up whose eyes saw what.|The lawyer wrote it that way. I just read the page.
lawcoach|Coaching a witness|C|met {v} behind the courthouse {at} and rehearsed the answers word for word|sent {v} a list of answers the night before the hearing {at}|The messages were recovered with the questions in the same order as the testimony.|A bailiff saw the two of them mouthing the same sentence in the hall.|We were calming nerves, not scripting answers.|Everybody prepares. Preparation is not coaching.
lawrecord|Altering the court record|B|changed a date in a filed statement {at} after the judge had signed it|slipped a page out of the evidence envelope {at} and replaced it with a cleaner copy|The clerk's copy and the court copy differ on the same line.|The envelope seal was broken and resealed with household tape.|I was correcting a spelling error, nothing more.|Somebody else had that file after me. Check the sign-out sheet.
lawcontempt|Contempt of court|M|answered the judge with a horn honk from the gallery phone {at}|refused three direct orders to sit down and be silent {at} at {t}|The court reporter has it all in the transcript, word for word.|Two bailiffs and a full gallery heard the same thing.|My phone went off by itself. Technology is the contempt here.|I was defending myself the only way anybody would let me.
lawpromise|Promising the jury evidence that never came|D|told the jury in opening that a video would settle everything, then never produced one|swore a signed confession existed {at} and rested without ever showing it|The trial transcript has the promise on page two and nothing after.|The exhibit list filed that morning names no such item.|Plans change in a trial. That is not a crime.|The evidence was suppressed. I could not show what the court hid.
lawsealed|Opening a sealed exhibit|C|cut the seal on a closed exhibit {at} the night before the hearing|photographed the contents of a sealed file {at} and passed the pictures to {v}|The seal was intact at filing and torn at the hearing, with one set of prints.|A guard's log puts the defendant alone with the file room key.|I opened the wrong envelope. They all look the same.|The seal was already torn. I have the intake photo to prove it.
lawargue|Offering argument as evidence|M|argued a closing as if the arguing itself were proof, three times after being told|read an opening statement into the record {at} as sworn fact|A ruling on the same point appears twice in the transcript.|The judge's warning is on the record before it happened again.|I am not a lawyer. I did not know the difference.|The court let me finish. Finishing felt like permission.
lawmissing|Losing the evidence envelope|D|signed out the evidence envelope {at} and never signed it back in|left the only copy of a statement in a cab {at} at {t}|The sign-out sheet has one name on it and no return line.|The cab company found an empty envelope with the case number on it.|I gave it to the investigator. He said he would log it.|The envelope was empty when it reached me. Somebody upstream lost it.
lawlicense|Arguing another's case without a license|C|stood up for {v} {at} and argued motions for {m} in fees|filed papers in {v}'s name {at} and took the stand money up front|The bar has no record of the name ever being admitted.|Three clients paid by check, and the checks were cashed.|I am a consultant. The arguing was a misunderstanding.|My license is from another state. The paperwork is coming.
lawfoundation|Building on no foundation|M|built a whole case on a document nobody ever identified {at}|asked the jury to trust a chart {at} whose maker never appeared|A foundation objection was sustained before the same document came back.|The chart's numbers match no record anybody produced.|The document speaks for itself. Documents do that.|I asked the maker to come. The court has the subpoena copy.
lawchain|Breaking the chain of custody|E|carried the key exhibit home overnight {at} in a coat pocket|left the evidence bag open in an unlocked car {at} for a weekend|The bag's seal number at trial differs from the number at intake.|A neighbor's camera shows the car open and empty at {t}.|Nothing was touched. A pocket is a safe place.|The intake number was written wrong. The bag never changed.
`};
export const LAW_OFFENCE_LIST = Object.freeze(Object.entries(T).flatMap(([group, text]) => text.trim().split('\n').map((l) => { const [id, charge, cls, s1, s2, e1, e2, d1, d2] = l.split('|'); return Object.freeze({ id, group, charge, cls, scenes: [s1, s2], evidence: [e1, e2], defenses: [d1, d2] }); })));
export const LAW_TOTAL = LAW_OFFENCE_LIST.length * 8; // every charge eight ways, like the docket
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const PLAN = (() => { const p = []; for (let k = 0; k < 8; k++) for (let o = 0; o < LAW_OFFENCE_LIST.length; o++) p.push([o, k]); const r = rng(401); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; })();
const FIRST = 'Avery Blake Casey Dana Ellis Frankie Gale Harper Indigo Jamie Kendall Lane Morgan Noel Oakley Parker Quinn Reese Sage Taylor Val Winter'.split(' ');
const LAST = 'Abbot Bellweather Castellan Dunmoor Eastlake Fairbourne Garrity Holloway Inglewood Jessop Kingsley Larkspur Montrose Nightingale Ostrander Pennywell Quarles Ravenel Stonebridge'.split(' ');
const PLACES = ['in the Northland', 'in Waldo', 'in Brookside', 'in Westport', 'downtown', 'in the River Market', 'in the Crossroads', 'near the Plaza', 'in the West Bottoms', 'in Midtown', 'in the Northeast', 'in Hyde Park', 'in south Kansas City', 'near Swope Park', 'on the East Side', 'near Union Station'];
const HOURS = ['11:40 at night', '2:15 in the morning', '3:05 in the morning', '1:30 in the morning', '10:50 at night', '4:20 in the morning', 'half past midnight'];
const YEARS = { B: [5, 15], C: [3, 10], D: [2, 7], E: [1, 4] }, DAYS = { M: [3, 90] };
/** Law case n, 1 to LAW_TOTAL. The same number is always the same case. */
export function lawCaseAt(n) {
  if (!Number.isInteger(n) || n < 1 || n > LAW_TOTAL) return null;
  const [o, k] = PLAN[n - 1], off = LAW_OFFENCE_LIST[o], r = rng(n * 104729), pick = (a) => a[Math.floor(r() * a.length)], range = ([a, b]) => a + Math.floor(r() * (b - a + 1));
  const name = () => pick(FIRST) + ' ' + pick(LAST), v = name(); let w = name(); while (w === v) w = name();
  const slot = { v, at: pick(PLACES), t: pick(HOURS), m: '$' + (Math.round(range([1200, 9800]) / 50) * 50).toLocaleString('en-US') }, fill = (s) => s.replace(/\{(v|at|t|m)\}/g, (_, x) => slot[x]);
  const city = off.cls === 'M', years = YEARS[off.cls] && range(YEARS[off.cls]), days = years ? years * 365 : range(DAYS[off.cls]);
  return { n, id: 'LAW-' + String(n).padStart(3, '0'), offence: off.id, group: off.group, charge: off.charge, cls: off.cls, city, mix: k, scene: fill(off.scenes[k & 1]), evidence: fill(off.evidence[(k >> 1) & 1]), defense: fill(off.defenses[(k >> 2) & 1]), other: v, witness: w, days, term: years ? `${years} year${years === 1 ? '' : 's'}` : `${days} days` };
}
