// THE OPENING SHIFT — a SimKit ScenarioEngine deck for the Howard Mall, in
// the pattern the classroom modules proved: focus() walks the shift, submit()
// checks the call. You are the clerk opening the mall: four hundred units,
// nine kinds of shop, and a concourse that rearranges itself around whoever
// is paying attention. Built on the shared SimKit runtime (simkit-core.js)
// per institute/SIMKIT.md — opt-in, the mall keeps its own floors, signs and
// loop. The shops named are the mall's own KINDS (howard-mall-core.js), and
// the lessons are the receipts' lessons, because in this mall the receipts
// were always the curriculum. Telemetry is local and bounded only — no
// personal data, nothing leaves the page.
import { ScenarioEngine, EventBus, Telemetry, downloadLog } from './simkit-core.js';
import { KINDS } from './howard-mall-core.js';

const S = (id, name, role, lesson, question, choices, answer = 0, fault = false) => ({ id, name, role, lesson, question, choices, answer, fault });
const kind = (id) => KINDS.find((k) => k.id === id);

export const OPENING_SHIFT = Object.freeze([
  S('ms-gates', 'The gates — first walk', 'clerk', 'A mall is opened the way a case is opened: by walking it before anyone is watching. Four hundred units, and the walk tells you which ones slept well. SECOND SHADOW SHOES slept with its gate down and its window lit, the way it always does.', 'WAY HOME MAPS has its gate up but its lights on, an hour before opening.', ['Note it on the walk sheet and keep walking; lights are not a breach, a raised gate is.', 'Knock and ask them to open early for the early crowd.'], 0, false),
  S('ms-signs', 'The signs — ' + kind('names').signs[0], 'clerk', 'Stores are laid out so you lose track of why you came in. The signs are the countermeasure: a true sign returns you to your errand; a false one adopts you. The clock over the concourse — A QUARTER TO, from the clocks shop — is the one sign that never lies, because it never says anything but the time.', 'A shopper asks where she came in. Behind her, three signs have changed since your walk.', ['Walk her to the entrance she names by the shops she remembers, not the signs overhead.', 'Point at the nearest directory; the directory is always current.'], 0, true),
  S('ms-counter', 'The counter — ' + kind('glasses').signs[0], 'clerk', 'Count anything carefully enough and you will miss the room doing it in. Half of everybody misses the gorilla; the clerk’s job is to be the other half. ONE HOUR FACES develops its pictures in the dark so nobody has to watch it happen.', 'While you count the till at PLAIN SIGHT OPTICAL, the concourse goes quiet in a way it does not go quiet.', ['Finish the count, then look up slowly and take the whole room in at once.', 'Look up mid-count; the till will keep.'], 0, true),
  S('ms-mirror', 'The mirror — ' + kind('mirrors').signs[0], 'clerk', 'The mind does not keep a full copy of the room. It keeps a note that says: same room. A good clerk checks the note against the room. BRIM, the hats shop, checks its window the same way: a hat on the stand that nobody remembers dressing.', 'THE OTHER SIDE has moved its counter two feet left since yesterday. The tape marks on the floor say so.', ['Log the move and re-measure the walk line before opening.', 'Move the tape marks to match; the floor should agree with the store.'], 0, false),
  S('ms-song', 'The song — ' + kind('records').signs[2], 'clerk', 'Say a word over and over and it comes loose from its meaning. The mall plays one song in every store so the name on the receipts stays a sound with somebody in it.', 'SIDE C RECORDS is playing the song a half-step slow, and the shoppers near it are mouthing along.', ['Note the tempo on the sheet; a slow song is a long shift for everybody in earshot.', 'Nothing. A song is a song, at any speed.'], 0, true),
  S('ms-open', 'Opening — the doors', 'clerk', 'Every opening is a promise the building makes out loud: what is on the walk sheet is what the day starts from. Sign it only when it is true.', 'The sheet shows one gate noted, one move logged, one song running slow. The doors unlock in two minutes.', ['Sign the sheet as it stands and open on time; the day can start from the truth.', 'Hold the doors until every note is resolved; a perfect sheet first.'], 0, false),
]);

/** Start the shift: a ScenarioEngine on the deck, with local SimKit telemetry. */
export function startMallScenario() {
  const bus = new EventBus();
  const telemetry = new Telemetry(bus);
  const engine = new ScenarioEngine(OPENING_SHIFT, bus);
  return {
    engine, bus, telemetry,
    log: (meta = {}) => telemetry.json({ game: 'howard-mall-opening-shift', ...meta }),
    /** The clerk's own copy of the shift log — a local download, nothing uploaded. */
    downloadLog(format = 'json') {
      const meta = { game: 'howard-mall-opening-shift' };
      downloadLog(format === 'csv' ? telemetry.csv(meta) : telemetry.json(meta), format, 'howard-mall-shift-log');
    },
  };
}
