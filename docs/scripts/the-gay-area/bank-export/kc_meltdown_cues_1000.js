/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Bank: 1,000 Cues — Conversion Rhetoric vs. KC Gay Life (Tertiary Meltdown)
 * Registers: DEEP | SEXY | CLEAN | COOL | HARD | DISGUSTING
 * Note: Isolated dialogue bank; does not mutate script_book or register routes.
 */

const KC_LOCATIONS = [
  '39th Street', 'Westport', 'the Crossroads', 'Troost', 'Swope edge',
  '18th & Vine', 'a basement off Armour', 'the riverfront lot', 'a sodium-lit laundromat',
  'the back booth past midnight'
];

const REGISTERS = [
  'DEEP', 'SEXY', 'CLEAN', 'COOL', 'HARD',
  'DISGUSTING', 'DEEP_SEXY', 'CLEAN_HARD', 'COOL_DISGUSTING', 'TERTIARY_SPLIT'
];

const CORE_BEATS = [
  ['001', 'Intake', 'They called it correction; we called it Tuesday.', 'fix the signal', 'keep the pulse'],
  ['002', 'Speculum', 'Hold the lid open until the phosphor stops blinking.', 'blink once for mercy', 'nothing behind the glass'],
  ['003', 'Limestone', 'Kansas City remembers in chalk and wet mortar.', 'wash the collar', 'salt stays in the seam'],
  ['004', 'Confession', 'Say the quiet part like you own the microphone.', 'throat dry as plaster', 'mouth full of copper'],
  ['005', 'Curfew', 'Every neon sign on the avenue knows your stride.', 'late train, cold rail', 'shadows don’t pay rent'],
  ['006', 'Pulse', 'Sub-bass in the ribs before the monitor even wakes.', 'forty hertz in the teeth', 'chest cavity rattling'],
  ['007', 'Ledger', 'Write my name in pencil so the board can’t keep it.', 'clerical ink', 'erased twice, still there'],
  ['008', 'Heat', 'July humidity clinging like a second skin.', 'sweat on the buckle', 'sour cotton in the trap'],
  ['009', 'Mirror', 'Whose jaw is moving when you say you’re cured?', 'glass fogged from inside', 'teeth too white to trust'],
  ['010', 'Hymnal', 'Organ pipes shaking loose the dust from the rafters.', 'choir robe static', 'incense over bleach'],
  ['011', 'Touch', 'A fingertip on the pulse point is still a verdict.', 'collarbone heat', 'bruise shaped like a thumb'],
  ['012', 'Static', 'Channel four only plays what you’re scared to want.', 'snow on the iris', 'vomit-green scanline'],
  ['013', 'Alibi', 'Tell the room you were buying coffee on Main.', 'burnt espresso', 'grease on the receipt'],
  ['014', 'Chains', 'Steel doesn’t care about your pronouns or your prayer.', 'link against bone', 'rust flake on the cuff'],
  ['015', 'Vow', 'Promise them boredom and they’ll hand you the keys.', 'sterile nod', 'jaw locked shut'],
  ['016', 'Archive', 'Boxes of tape labeled "Before" and "Compliant."', 'magnetic hiss', 'mildew in the margins'],
  ['017', 'Hunger', 'You can starve a man’s mouth and still hear him chew.', 'salt on the lip', 'bile at the back of the tongue'],
  ['018', 'Cruising', 'Headlights sweeping the curb like slow radar.', 'low beams, high stakes', 'engine idling in the dark'],
  ['019', 'Protocol', 'Step one: rename the ache. Step two: apologize.', 'clipboard click', 'rubber stamp wet'],
  ['020', 'Afterglow', 'Even the ruins keep a little warmth for morning.', 'smoke in the hair', 'sheet twisted like rope'],
  ['021', 'Docket', 'Docket number matches the scar on your wrist.', 'file tab frayed', 'stiff paper rattle'],
  ['022', 'Breath', 'Count four in, hold four, swallow the rest.', 'shallow chest', 'wet wheeze'],
  ['023', 'Parade', 'Glitter in the storm drain after the barricades drop.', 'wet confetti', 'sludge at the curb'],
  ['024', 'Clinic', 'Linoleum smells like lemons trying to hide rot.', 'waxed glare', 'antiseptic sting'],
  ['025', 'Mouth', 'Keep your tongue behind your teeth; let them guess.', 'velvet murmur', 'spit on the floor'],
  ['026', 'Clock', 'The wall clock skips every time the relay trips.', 'second hand stutter', 'dead battery rattle'],
  ['027', 'Kin', 'Chosen family answers when the caller ID is blocked.', 'knuckles on glass', 'ash in the tray'],
  ['028', 'Thesis', 'A theory of salvation built out of leather straps.', 'academic calm', 'cold steel bite'],
  ['029', 'Rain', 'Missouri skies open like a bruised plum.', 'gutters roaring', 'mud on the hem'],
  ['030', 'Signal', 'Carrier wave locked; subject still hums in D-minor.', 'clean sine', 'grit in the woofer'],
  ['031', 'Penance', 'Kneel on the grate until the pattern prints.', 'grid marks on skin', 'numb shins'],
  ['032', 'Barstool', 'Last call tastes like cheap gin and defiance.', 'amber rim', 'sticky varnish'],
  ['033', 'Syntax', 'Break the verb and the sentence can’t arrest you.', 'clipped grammar', 'stammered loop'],
  ['034', 'Dose', 'Measure the cure in milligrams and public shame.', 'glass vial clink', 'bitter chalk'],
  ['035', 'Window', 'Fourth-floor blinds tilted just enough to watch.', 'venetian slats', 'fly on the sill'],
  ['036', 'Mercy', 'Pity is the heaviest chain in the building.', 'flat tone', 'iron weight'],
  ['037', 'Skin', 'Freckles like constellations nobody asked to map.', 'close collar', 'grime in the pores'],
  ['038', 'Grid', 'Streetlights line up like interrogation lamps.', 'sodium amber', 'glare bleed'],
  ['039', 'Audit', 'Every memory is under review until further notice.', 'red margin', 'missing page'],
  ['040', 'Chorus', 'Ten voices saying "I’m fine" in strict unison.', 'phase comb', 'sour harmony'],
  ['041', 'Cuff', 'Buckle one notch tighter—for your own safety.', 'leather creak', 'pinch at the tendon'],
  ['042', 'Diner', 'Hash browns crisp, coffee lethal, nobody asks why.', 'vinyl booth', 'stale gravy'],
  ['043', 'Static II', 'Your childhood home is buffering at 99 percent.', 'spinner freeze', 'dead air'],
  ['044', 'Pride', 'Not a flag—a refusal to disappear on cue.', 'steady chin', 'jaw set'],
  ['045', 'Room 4', 'No windows, just a speaker bolted to the stud.', 'drywall echo', 'tinny rasp'],
  ['046', 'Fever', 'Skin hot enough to warp the microphone grille.', 'flush on the neck', 'clammy palm'],
  ['047', 'Map', 'Every shortcut in this town ends at a bridge.', 'steel truss', 'fog horn'],
  ['048', 'Script', 'The page says you cried; your eyes say otherwise.', 'ink smudge', 'torn corner'],
  ['049', 'Valve', 'Release pressure slowly or blow the manifold.', 'hiss of steam', 'oil mist'],
  ['050', 'Witness', 'Someone saw you laugh where you weren’t allowed.', ' sidelong glance', 'cold coffee'],
  ['051', 'Tether', 'Long enough to pace, short enough to remember.', 'cable drag', 'slack snap'],
  ['052', 'Velvet', 'Darkness with texture—like a coat left in the rain.', 'deep pile', 'damp wool'],
  ['053', 'Verdict', 'Not guilty of wanting; convicted of showing it.', 'gavel thud', 'quiet room'],
  ['054', 'Bridge', 'River water black as sump oil under the piers.', 'current rush', 'stagnant silt'],
  ['055', 'Lens', 'Focus on the pupil until the room disappears.', 'iris click', 'tunnel vision'],
  ['056', 'Debt', 'You owe them a smile for every year you survived.', 'ledger ink', 'acid stomach'],
  ['057', 'Nightshift', 'Tow trucks and bakers own the city at 3 a.m.', 'diesel idle', 'flour dust'],
  ['058', 'Form', 'Check "Normal" and pray the pen doesn’t skip.', 'ballpoint drag', 'box checked'],
  ['059', 'Heat II', 'Close enough to share a breath, far enough to lie.', 'low murmur', 'warmth pooling'],
  ['060', 'Drain', 'Hair, soap, lint, and whatever they tried to rinse.', 'gurgle trap', 'gray foam'],
  ['061', 'Oath', 'Swear off the music and keep the silence.', 'dry palm', 'hollow ring'],
  ['062', 'Alley', 'Dumpster heat and lilac from somebody’s yard.', 'rot and blossom', 'cat hiss'],
  ['063', 'Frame', 'Put a gold border around the bruise and call it art.', 'gallery hush', 'scabbed edge'],
  ['064', 'Lock', 'Tumblers drop in sequence; don’t flinch at five.', 'brass click', 'bolt throw'],
  ['065', 'Pulse II', 'Heartbeat out of phase with the room’s metronome.', 'double-tap', 'thud in the ear'],
  ['066', 'Poster', 'Stapled over three layers of older flyers.', 'torn paper', 'paste crust'],
  ['067', 'Gospel', 'Preachers selling straightness like used tires.', 'shouted cadence', 'sweat-soaked collar'],
  ['068', 'Edge', 'Stand on the curb and let the wind decide.', 'draft pull', 'grit in eyes'],
  ['069', 'Ransom', 'They want your history in exchange for a clean record.', 'paper clip', 'cold stamp'],
  ['070', 'Kiss', 'Taste of menthol, static, and bad intentions.', 'close mouth', 'sting of lip'],
  ['071', 'Silo', 'Grain elevators rising like concrete organs.', 'prairie wind', 'dust plume'],
  ['072', 'Reset', 'Reboot the cortex and watch the old habits lag.', 'boot chime', 'black screen'],
  ['073', 'Coat', 'Button up to the throat; nobody needs your ribs.', 'heavy serge', 'zipper catch'],
  ['074', 'Rumour', 'Whispers travel faster than the streetcar.', 'low hiss', 'spit-shine'],
  ['075', 'Fault', 'Line fault at the junction; keep your hands clear.', 'arc snap', 'ozone tang'],
  ['076', 'Bench', 'Bus shelter glass shattered into glittering teeth.', 'crunch underfoot', 'drafty steel'],
  ['077', 'Crown', 'Tin foil and spite—still fits better than their halo.', 'sharp rim', 'dull glint'],
  ['078', 'Draft', 'First pass was raw; second pass draws blood.', 'redline', 'crossed out'],
  ['079', 'Echo', 'Say "Kansas City" and wait for the cellar to answer.', 'long tail', 'damp slap'],
  ['080', 'Hunger II', 'Starved for tenderness, fed on surveillance.', 'hollow ache', 'sour burp'],
  ['081', 'Keycard', 'Access denied to the version of you they liked.', 'buzz red', 'plastic scrape'],
  ['082', 'Lounge', 'Red booth, blue smoke, zero apologies.', 'velvet scuffed', 'ice clink'],
  ['083', 'Bias', 'Every sensor has a preference; own yours.', 'calibration drift', 'skewed curve'],
  ['084', 'Scuff', 'Shoe leather kissed by oil and salt.', 'black mark', 'waxed toe'],
  ['085', 'Vigil', 'Candles guttering in a drafty parlor.', 'wax drip', 'soot smudge'],
  ['086', 'Loop', 'Same eight bars, same street, different year.', 'tape splice', 'click on seam'],
  ['087', 'Jaw', 'Clench until the enamel sings.', 'grit', 'ache at hinge'],
  ['088', 'Harbor', 'Missouri mud thickening around the pilings.', 'slap of wake', 'rot weed'],
  ['089', 'Mask', 'Fits like a second skull if you stop arguing.', 'strap pull', 'warm condensation'],
  ['090', 'Spark', 'Static from wool to steel—small, sharp, undeniable.', 'snap', 'tingle'],
  ['091', 'Tab', 'Open forty windows; none of them is the exit.', 'fan roar', 'dim glow'],
  ['092', 'Bone', 'Old injuries predict the storm better than weather apps.', 'deep throb', 'stiff joint'],
  ['093', 'Club', 'Password at the door changes with the moon.', 'heavy latch', 'bass bleed'],
  ['094', 'Consent', 'Read the fine print before you sign the air.', 'dry ink', 'hesitation'],
  ['095', 'Ash', 'Knock it off before it settles in the lungs.', 'gray flake', 'bitter drift'],
  ['096', 'Orbit', 'Same block, three laps, still looking for a face.', 'tire hum', 'tail-light smear'],
  ['097', 'Truce', 'Neither side wins; both keep the receipts.', 'quiet table', 'cold tea'],
  ['098', 'Split', 'Left lobe remembers the room; right remembers the kiss.', 'hemisphere lag', 'double vision'],
  ['099', 'Dawn', 'Milk-colored light over the stockyards.', 'bird call', 'exhaust haze'],
  ['100', 'Sign-Off', 'Record closed. Do not touch the carriage return.', 'key clack', 'dead carrier'],
];

function renderLine(beat, reg, idx) {
  const [id, tag, line, detailA, detailB] = beat;
  const place = KC_LOCATIONS[(Number(id) + idx) % KC_LOCATIONS.length];

  switch (reg) {
    case 'DEEP':
      return `${line} Down near ${place}, ${detailA} carries farther than a sermon.`;
    case 'SEXY':
      return `Come closer—${line.toLowerCase()} ${detailA}, and let ${place} keep the secret.`;
    case 'CLEAN':
      return `[${tag}] ${line} Logged at ${place}; ${detailB}.`;
    case 'COOL':
      return `${line} No rush out of ${place}—${detailB}, easy.`;
    case 'HARD':
      return `${line.toUpperCase()} ${detailA.toUpperCase()}—${place} doesn't forgive flinches.`;
    case 'DISGUSTING':
      return `${line} Smells like ${detailB} behind ${place}, and everybody swallows it anyway.`;
    case 'DEEP_SEXY':
      return `Low enough for the chest: ${line} ${detailA} while ${place} hums.`;
    case 'CLEAN_HARD':
      return `Protocol ${id}: ${line} Standard enforced at ${place}.`;
    case 'COOL_DISGUSTING':
      return `Half-smile, full stomach-turn: ${line} ${detailB} by ${place}.`;
    case 'TERTIARY_SPLIT':
    default:
      return `L/R DESYNC [${id}.${idx}]: "${line}" // ${detailA} | ${detailB} (${place})`;
  }
}

export function buildCueBank1000() {
  const cues = [];
  let n = 1;
  for (const beat of CORE_BEATS) {
    for (let r = 0; r < REGISTERS.length; r++) {
      const reg = REGISTERS[r];
      cues.push({
        cueId: `KC-M-${String(n).padStart(4, '0')}`,
        beatId: beat[0],
        topic: beat[1],
        register: reg,
        attribution: 'STAGED_GENERATED',
        line: renderLine(beat, reg, r),
      });
      n++;
    }
  }
  return cues; // Exactly 1,000 cues (100 * 10)
}

export function pickCue(bank, { register, topicContains, meltdownIndex = 0.5, seed = 0 }) {
  let pool = bank;
  if (register) pool = pool.filter((c) => c.register === register);
  if (topicContains) {
    const q = topicContains.toLowerCase();
    pool = pool.filter((c) => c.topic.toLowerCase().includes(q) || c.line.toLowerCase().includes(q));
  }
  if (!pool.length) pool = bank;
  const bandStart = Math.floor(meltdownIndex * (pool.length - 1));
  const idx = (bandStart + Math.abs(seed)) % pool.length;
  return pool[idx];
}
