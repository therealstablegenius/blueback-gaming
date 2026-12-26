'use strict';
/* THE THINGS WE KEEP — Stage 1 scene system: TALE 1, BIG MAMA'S BOA, as a room you play.
   Deep character play: everyone in the room remembers what you did — what you asked,
   what you touched, whether you flinched — and answers change because of it.
   The cerebral layer escalates in stages (0-3) as truths surface: the room starts
   showing Chestnut what is not there. This module is pure logic (no DOM, no THREE)
   so the harness can play the whole scene start-to-climax without a browser.
   The 3D layer (boa-3d.js) renders this state; the page layer renders the words.
   All people and events are fictional. The street is real (see LOCATIONS.md). */

const BOA_TARGETS = [
  { id: 'bigmama', label: 'Big Mama — in her chair', hint: 'She is gone. The room remembers her out loud.' },
  { id: 'boa', label: 'The Boa — fourteen feet, still here', hint: 'It has not eaten in weeks. It is watching your hands.' },
  { id: 'chestnut', label: 'Chestnut — look inward', hint: 'The cleanup man checks his own pulse like a room.' },
  { id: 'ledger', label: 'The Feeding Ledger — on the closet door', hint: 'Her hand. Names, dates. One page left.' },
  { id: 'lamp', label: 'The Closet & the Heat Lamp', hint: 'The enclosure she built. The skin she left hanging.' },
  { id: 'kitchen', label: 'The Kitchen — her stove, her photographs', hint: 'She fed half of Prospect from this room.' }
];

/* ---------- THE ESCALATION LAW (Howard, word for word): "And worse." ----------
   Every tale is worse than the one before it — worse in the room, worse on the
   body, worse in Chestnut's head. The values below form a STRICTLY RISING curve
   across all 13 tales (severity, blood, cerebral, sound, sentience all rise;
   nothing plateaus, nothing repeats at the same level). Tale 1 is the FLOOR of
   the curve, not its peak. Tale 13 — everything he kept, in his own house — is
   worse than the worst house before it. Later stages MUST read this table when
   converting tales in order; do not flatten it.
   liveEvent: "aftermath" (he arrives too late) | "replay" (the room replays it
   in his head, in real time) | "live" (it happens while he is in the room and
   he can act — intervene, back away, grab, freeze — and be remembered for it;
   whether acting can change the outcome is answered honestly per scene).
   Damage is creature-specific: the boa's work is not the gator's work is not
   the spiders' work. genitalDestruction records, for the male dead a creature
   fed on, that the feeding was total there too — corpse damage, gore, never
   erotic; staged with the same weight as the faces. Tale 1's dead is a woman:
   her pattern is constriction + swallowing begun at the face. */
const ESCALATION_LAW = 'And worse.';
const DAMAGE_MODEL = [
  { tale: 1, title: "Big Mama's Boa", creature: 'boa constrictor, 14 ft', liveEvent: 'replay', severity: 1, blood: 1, cerebral: 1, sound: 1,
    victim: 'Big Mama (Ernestine), F', face: 'half taken — the boa began to swallow at the head; one side of the face gone into the jaws before it stopped',
    body: 'constriction crush: coil still on her in the chair, bruise band at the ribs, bitten wrist where the strike took her with the rat',
    genitalDestruction: false, feeding: 'begun — swallowing started at the head and stopped when she was gone; the animal stayed with the body for warmth',
    sentience: { perceives: 'heat and vibration; reads scent the way men read faces', signals: 'tongue-flicks to file a voice; stillness before it decides; it leans toward the hands it trusts', wants: 'to be fed by slow hands, and not to be taken hungry' } },
  { tale: 2, title: 'Eight Legs on Prospect', creature: 'tarantulas, a colony (hundreds)', liveEvent: 'aftermath', severity: 2, blood: 2, cerebral: 2, sound: 2,
    victim: 'the breeder, M', face: 'unmarked from outside — the digestion was internal; the face is a mask over nothing',
    body: 'DIGESTED BY SPIDERS: liquefied from the inside and drained — a collapsed, hollow husk, skin intact, spiders still on it and in it, webbing at every opening',
    genitalDestruction: true, feeding: 'complete — venom liquefaction and total drainage; nothing the colony could use was left, genitals included, digested through',
    sentience: { perceives: 'vibration through web; a colony is one distributed mind', signals: 'drumming on silk; every enclosure lid lifting at once', wants: 'warmth, stillness, and to finish what was started in the walls' } },
  { tale: 3, title: 'The Gator on 39th', creature: 'alligator', liveEvent: 'live', severity: 3, blood: 3, cerebral: 3, sound: 3,
    victim: 'the keeper, M', face: 'death-roll tearing at the jaw and one cheek', body: 'mauling: roll-shredded torso and limbs, drag marks to the drain', genitalDestruction: true, feeding: 'partial and interrupted — it was taking him to the water to keep', sentience: { perceives: 'pressure and splash; ancient patience', signals: 'the bellow under the grates; eyes at the waterline', wants: 'its river back, one grate at a time' } },
  { tale: 4, title: 'The Bug Man', creature: 'the collection (roaches, beetles, ten thousand)', liveEvent: 'aftermath', severity: 4, blood: 4, cerebral: 4, sound: 4,
    victim: 'the exterminator, M', face: 'the soft parts first — eyes and lips worked clean', body: 'a body harvested by inches over days; entry at ears, nose, the bitten places', genitalDestruction: true, feeding: 'complete at the soft tissues; the collection ate what it could reach, genitals included', sentience: { perceives: 'through walls, by pheromone and vibration', signals: 'a beetle that turns to face you, wherever the jar is set', wants: 'to keep listening; to keep being fed information' } },
  { tale: 5, title: 'Rat Season', creature: 'the colony (river rats)', liveEvent: 'live', severity: 5, blood: 5, cerebral: 5, sound: 5,
    victim: 'to be written at conversion', face: 'gnawed at the face first, as rats do', body: 'colony feeding over a flood night; sorted remains', genitalDestruction: true, feeding: 'extensive; the colony wastes nothing', sentience: { perceives: 'a colony-mind; hunger mapped like streets', signals: 'arranged objects; the list kept dry', wants: 'the low ground, and everything left in it' } },
  { tale: 6, title: 'Everybody Eats', creature: 'the cooking (what is in the dishes)', liveEvent: 'aftermath', severity: 6, blood: 6, cerebral: 6, sound: 6,
    victim: 'the cook, F — and whoever ate last', face: 'peaceful; that is the horror of this one', body: 'no marks; the feeding here happens at the table, by invitation', genitalDestruction: false, feeding: 'inverted — the house feeds the living; what it wants eaten is the question', sentience: { perceives: 'through appetite; it knows your grandmother\'s recipes', signals: 'a covered dish, still steaming, with your name on it', wants: 'to be eaten; to sit down in you like grief at a stove' } },
  { tale: 7, title: 'Pretty Bird', creature: 'the parrot (and the voice in it)', liveEvent: 'replay', severity: 7, blood: 7, cerebral: 7, sound: 7,
    victim: 'the owner, F', face: 'intact; the damage is in the voice, not the face', body: 'eleven days alone with what she taught it; the body is the least of it', genitalDestruction: false, feeding: 'none — this thing eats voices and gives them back wrong', sentience: { perceives: 'by mimicry; it keeps what it hears forever', signals: 'her laugh, her praying, both sides of the last argument', wants: 'a new throat' } },
  { tale: 8, title: 'No Pets Allowed', creature: 'the twelfth tenant (unseen)', liveEvent: 'live', severity: 8, blood: 8, cerebral: 8, sound: 8,
    victim: 'the landlord, M', face: 'to be written at conversion, worse than Tale 7 by the law', body: 'fed on in his own twelfth unit, by the thing he fed for twelve years', genitalDestruction: true, feeding: 'complete; it knew him best', sentience: { perceives: 'unknown; it has only ever been fed and hidden', signals: 'a collar on a made bed; a dish set down behind a locked door', wants: 'to be kept — the rule was always a confession' } },
  { tale: 9, title: 'The Fish Room', creature: 'the big catfish (with the man\'s blink)', liveEvent: 'aftermath', severity: 9, blood: 9, cerebral: 9, sound: 9,
    victim: 'the keeper, M', face: 'dried, not eaten — the room took his water, not his face', body: 'desiccated in his chair before forty tanks; the fish fed on schedule by something', genitalDestruction: false, feeding: 'displaced — the man is in the tank now; the feeding is metaphysical and total', sentience: { perceives: 'through the glass, by pressure and shadow', signals: 'it rises when you enter, the way a man rises for company', wants: 'to be let back into the river it is still looking at' } },
  { tale: 10, title: 'Little Brother', creature: 'Little Brother (the fifth presence)', liveEvent: 'live', severity: 10, blood: 10, cerebral: 10, sound: 10,
    victim: 'none found — the family left; the room itself is the body', face: 'a handprint at a child\'s height, growing', body: 'no corpse; the house was fed a place at the table for decades', genitalDestruction: false, feeding: 'it eats belonging; one plate too much, every time', sentience: { perceives: 'through the family; it counts chairs', signals: 'a place set and washed the same morning', wants: 'to be counted as one of the children, forever' } },
  { tale: 11, title: 'Forever Home', creature: 'the house on Delmar', liveEvent: 'live', severity: 11, blood: 11, cerebral: 11, sound: 11,
    victim: 'eleven arrangements of the living', face: 'their faces, in the photographs, rearranged', body: 'no corpses — the house keeps people as rooms; the twelfth room is his', genitalDestruction: false, feeding: 'it adopts; it keeps the furniture the way it remembers them sitting', sentience: { perceives: 'through its floor plan; it knows his hallway has started', signals: 'a key that is warm', wants: 'to be a forever home — the pitch and the threat in the same words' } },
  { tale: 12, title: 'Lost and Found', creature: 'the system (fifty years of lost things)', liveEvent: 'replay', severity: 12, blood: 12, cerebral: 12, sound: 12,
    victim: 'the keeper, F — and the cleanup man, addressed in advance', face: 'hers is kind; the box holds his future, tagged in her hand', body: 'one item from every house he has ever cleaned, including the ones not cleaned yet', genitalDestruction: false, feeding: 'it collects; it was expecting him', sentience: { perceives: 'through lost things; everything mislaid reports to it', signals: 'tags in a dead woman\'s hand, in the future tense', wants: 'its address to be him' } },
  { tale: 13, title: 'Chestnuts Roasting', creature: 'everything he kept (the Bag, aware)', liveEvent: 'live', severity: 13, blood: 13, cerebral: 13, sound: 13,
    victim: 'Chestnut Morris, M', face: 'his own, in every kept thing that has one', body: 'his house; his table; everything brought home across two cities, presences not props, arranged and waiting in the warm',
    genitalDestruction: true, feeding: 'total if he kept enough — the kept things finish the pattern they each began; what a man refuses to carry is the only armor (see endings)',
    sentience: { perceives: 'the Bag knows him; each kept thing watches from the shelf', signals: 'the dish never quite empty; the collar warm; the sac pulsing in agreement', wants: 'to keep him — the house keeps you is not a metaphor at 13' } }
];
const BOA_ROOM_STATE = DAMAGE_MODEL[0];

function createBoaRoom() {
  const S = {
    asked: {},        // questions put to Big Mama's memory: key -> true
    touched: {},      // things handled
    flinches: 0,      // times the player flinched from the boa
    steady: 0,        // times the player held steady
    truths: { ledger: false, lastMinutes: false, boa: false },
    cerebral: 0,      // 0..3 — what the room is doing to Chestnut's head
    boaAdvance: 0,    // 0 home coil, 1 raised, 2 come closer, 3 at his feet
    replaySeen: false,
    finished: null
  };
  const has = (o, k) => !!o[k];
  const truthsFound = () => ['ledger', 'lastMinutes', 'boa'].filter(k => S.truths[k]).length;
  function escalate(to, events) { if (to > S.cerebral) { S.cerebral = to; events.push('cerebral-' + to); } }
  function out(who, text, events) {
    if (truthsFound() >= 1) escalate(1, events || (events = []));
    if (truthsFound() >= 2) escalate(2, events);
    if (truthsFound() >= 3) escalate(3, events);
    return { who, text, events: events || [], truths: truthsFound(), cerebral: S.cerebral, climax: climaxReady(), state: snapshot() };
  }
  function snapshot() { return JSON.parse(JSON.stringify({ ...S, asked: { ...S.asked }, touched: { ...S.touched }, truths: { ...S.truths } })); }
  function climaxReady() { return truthsFound() >= 3 && !S.finished; }

  /* What the player can do with each person/thing right now — changes with memory. */
  function optionsFor(target) {
    if (S.finished) return [];
    switch (target) {
      case 'bigmama': return [
        { id: 'examine', label: 'Examine her — look at what it did' },
        { id: 'ask-boa', label: 'Ask her about the boa' },
        { id: 'ask-night', label: 'Ask her about the last night' },
        { id: 'ask-ledger', label: 'Ask her about the ledger' },
        { id: 'ask-why-me', label: 'Ask her why your name is in it' }];
      case 'boa': return [
        { id: 'approach', label: 'Approach it, hands open' },
        { id: 'hold-steady', label: 'Hold still and let it taste the air at your face' },
        { id: 'flinch', label: 'Step back — you can\'t help it' },
        { id: 'speak', label: 'Speak to it, low, the way she must have' }];
      case 'chestnut': return [
        { id: 'pulse', label: 'Check your own pulse' },
        { id: 'look-walls', label: 'Look at what is hanging on the walls' },
        { id: 'say-name', label: 'Say her name out loud, to make it a job again' }];
      case 'ledger': return [
        { id: 'read-names', label: 'Read the names and dates' },
        { id: 'read-last', label: 'Read the last page' }];
      case 'lamp': return [
        { id: 'examine', label: 'Examine the enclosure she built' },
        { id: 'touch-lamp', label: 'Touch the heat lamp — still burning' },
        { id: 'skin', label: 'Look at the shed skin on the door' }];
      case 'kitchen': return [
        { id: 'pot', label: 'Lift the lid on her stove' },
        { id: 'photos', label: 'Study the photographs over the sink' }];
      default: return [];
    }
  }

  function act(target, action) {
    if (S.finished) return out('The Room', 'It is done. What was decided in this room stays decided.', []);
    const ev = [];
    /* ---------------- BIG MAMA — the room remembers her; she remembers YOU ---------------- */
    if (target === 'bigmama') {
      if (action === 'examine') { S.touched.body = true; ev.push('sound-crunch-soft', 'focus-face');
        return out('Big Mama — what the boa did',
          'You make yourself look, because looking is the job and she deserved witnesses. The coil is still on her — fourteen feet of it, gone slack in the chair, wrapped at her ribs where the bruise band shows purple-black under the skin: constriction, the slow arithmetic, every breath out never fully back in. Her right wrist is torn where the strike took her with the rat. And her face — the flashlight finds it last because your hand is not steady — her face is half taken. After she was gone the animal did what its kind does: it began to swallow, head first, the jaws unhinged around her, and it got halfway down the face before whatever governs such things stopped. One side of her is Ernestine, at rest, annoyed even now. The other side is inside the record of a hunger she fed for nineteen years. You say her name out loud so the room has it right.', ev); }
      S.asked[action] = true;
      if (action === 'ask-boa') return out('Big Mama (the room, remembering)',
        S.touched.boaMet
          ? '“You met her proper, then. Hands open. That\'s how you come to anything that\'s grieving — hands open, so it can see you ain\'t carrying a weapon or a lie.” A pause the length of a breath she no longer takes. “She wasn\'t my pet, baby. She was the last one in this house who never lied to me about being hungry.”'
          : '“Nineteen years I had her. Found her in a tank at a closing sale, no bigger than a belt. People said, Ernestine, what you want with a snake? I said — everything else in my life asked me to be smaller. She never did. She just grew, and let me watch something be exactly as big as it was.”', ev);
      if (action === 'ask-night') {
        if (!S.truths.lastMinutes) { S.truths.lastMinutes = true; ev.push('replay-start'); S.replaySeen = true;
          return out('Big Mama (the room, remembering)',
            'The room shows it instead of saying it — the heat lamp flares, and she is standing again, thinner than the chair remembers, a rat thawed on a saucer like an offering plate. “One more time, then,” she says to the closet. The boa struck for the rat and took her wrist in the same motion — and Ernestine did not go gentle. She tore free half a step, saucer smashing, and went for the door the way she had gone at every hard thing in her life: headfirst. She got the broom. She got the chair between them. She got her back to the door and her hand on the knob — and the animal she had raised for nineteen years, the mind she had talked to every night of them, moved — not fast, never fast — to the one place it had learned she would have to pass. It did not chase her. It understood doors. It understood her. That is the part the room makes you watch twice: she fought like a woman trying to live, and it let her spend everything she had against its patience, and when her failing heart cashed the last of it she sat down in her own chair to catch her breath — and the arithmetic was done. TRUTH EARNED: how she died — fighting, by inches, against a hunger that knew her by name.', ev); }
        return out('Big Mama (the room, remembering)', '“Don\'t make me do that night again, baby. Once was the whole supply.” The heat lamp dims, merciful. “Just know I wasn\'t afraid at the end. I was annoyed. Nineteen years and I get sloppy once.”', ev); }
      if (action === 'ask-ledger') return out('Big Mama (the room, remembering)',
        S.truths.ledger
          ? '“You read the last page, then. So you know.” Her voice goes flat as a table. “Everybody thinks the crossed-out names was something dark. Baby, crossed out meant fed. I crossed you out when the plate was empty and the belly was full. It was bookkeeping for love. The last page was the only page about me.”'
          : '“That book ain\'t a spell book, whatever the neighbors say on their porches.” A dry sound that might have been her laugh. “It\'s a grocery list with dates. Read it before you judge it — read the last page twice. Everybody reads the names. Nobody reads the woman.”', ev);
      if (action === 'ask-why-me') return out('Big Mama (the room, remembering)',
        S.truths.ledger
          ? '“Because you clean up after this neighborhood like it\'s church, Chestnut Morris. Because you don\'t steal, and you don\'t gossip, and you don\'t flinch at what people were.” The room is very quiet. “I needed somebody who\'d find her and see a life, not a headline. I prepaid the funeral home for the call. I prepaid for you. A woman should get to choose the hands.”'
          : '“You in a hurry to be chosen, baby?” Not unkind. “Read my book first. Then ask me again, and I\'ll tell you plain.”', ev);
    }
    /* ---------------- THE BOA — it remembers hands, and fear ---------------- */
    if (target === 'boa') {
      if (action === 'approach') { S.touched.boaMet = true; S.boaAdvance = Math.max(S.boaAdvance, 1);
        return out('The Boa', 'You cross the back room slow, palms open, bucket left behind — a man entering weather. The boa raises a third of itself off the coil, head at the height of your heart, tongue working the air between you like it is reading it. It has been read to, this snake, in a woman\'s voice, for nineteen years. Yours is the first new voice. It does not strike. It leans — a hundred pounds of patience leaning — until its head is close enough that you can see your own reflection, twice, in eyes that do not blink and do not forgive. They just keep the record.', ev); }
      if (action === 'hold-steady') { S.steady++; S.touched.boaMet = true;
        if (!S.truths.boa) { S.truths.boa = true; ev.push('boa-view');
          return out('The Boa', 'You hold. Its tongue touches your cheek — dry, forked, precise as a nurse taking a pulse — and for one second the room goes away and you are seeing the room the way it sees: no faces, only heat. The chair is a cooling shape. The lamp is a small sun. And you — you are the warmest thing in the house, and it is so hungry, and it comes toward you anyway slow, because the only hands it ever knew came slow. TRUTH EARNED: it is not evil and it is not a monster. It is starving, and it was loved, and those two facts are the whole emergency.', ev); }
        return out('The Boa', 'You hold again. It remembers your heat now — comes to the edge of striking distance and stops, deliberate, the way she must have taught it without ever knowing she was teaching. Steady is a language. You are becoming fluent.', ev); }
      if (action === 'flinch') { S.flinches++; S.boaAdvance = Math.min(3, S.boaAdvance + 1); ev.push('boa-advance');
        return out('The Boa', S.flinches >= 2
          ? 'You go back again — heel catching the bucket, clang like a church bell in a small room — and the boa comes with you this time, unspooling, unhurried, a river deciding. It is not chasing you. That is the worst of it. It is following the only warm thing, the way it followed her voice to the saucer. Your fear smells like information to an animal that reads the world by scent, and you have now told it everything twice.'
          : 'You flinch — anybody would; nineteen years of muscle moves like water deciding — and the boa stills completely, the way a room holds its breath. It has seen that movement before. The woman who fed it made it once, at the very end, too late to be useful. It will remember that you make it too.', ev); }
      if (action === 'speak') { if (S.steady > 0 && !S.replaySeen && !S.truths.lastMinutes) { S.truths.lastMinutes = true; S.replaySeen = true; ev.push('replay-start', 'boa-shows-you');
          return out('The Boa — it decides to show you',
            'It has been watching you decide what you are. Now it decides what it is: not a hazard, a witness. The great head turns — past you, to the chair — and the room understands before you do, and the heat lamp flares, and she is standing again in the part of your head you do not supervise. The boa is showing you the last night the only way it can: by giving the room back its memory. It knew what it did. It has known the whole time you were in here. TRUTH EARNED: how she died — shown, not told, by the thing that did it.', ev); }
        return out('The Boa',
        S.asked['ask-boa']
          ? 'You use her words — her cadence, low in the chest — and the great head turns toward your voice like a plant toward a window. It knows the music and not the singer. For a moment the mistake is almost merciful. Then the tongue finds your scent, and the head drifts, disappointed in a way that has nothing to do with cruelty.'
          : 'You talk low, nonsense mostly — your name, the weather, the job — and the tongue comes out to file your voice away. It has been talked to all its life. Silence, to this animal, is the sound a house makes after somebody dies in it.', ev);
      }
    }
    /* ---------------- CHESTNUT — the cerebral layer ---------------- */
    if (target === 'chestnut') {
      if (action === 'pulse') return out('Chestnut (inward)',
        S.flinches >= 2 ? 'Pulse: fast, and honest about it. Nineteen years she fed that animal and died at her own arithmetic — and here you stand doing sums with your hands shaking. “A man ain\'t brave for not being scared,” Chestnut tells the empty room. “He\'s brave for doing the subtraction out loud.”'
          : 'Pulse: working-man steady, mostly. “What people leave behind reveals who they were,” he says to the room, like a man checking a level. “So mind what your hands are doing. You\'re leaving something too.”', ev);
      if (action === 'look-walls') { escalate(Math.min(3, S.cerebral + (S.truths.ledger ? 1 : 0)), ev); if (S.cerebral >= 1) ev.push('skins-multiply');
        return out('Chestnut (inward)', S.cerebral >= 2
          ? 'There are more skins on the walls than when you came in. You counted one on the door. Now the door has company: a long one over the kitchen arch, a small one on the chair rail — and one, at standing height by the window, shaped unmistakably like a man holding a mop, translucent, empty, and very slightly turned toward you, the way a coat turns on a hook when the heat kicks on. You do not remember shedding. You are fairly sure you would remember.'
          : 'One skin on the closet door, perfect, head to tail — and for a second the light through it puts a pattern on the wall behind: a woman, standing, watching you work. You look. The wall is a wall. The pattern was a pattern. Probably.', ev); }
      if (action === 'say-name') return out('Chestnut (inward)',
        S.replaySeen ? '“Ernestine,” he says, and the boa\'s head lifts at the name like it is a feeding sound. Maybe it was. Maybe everything she ever said in this room was a feeding sound, including the prayers. “All right,” Chestnut says. “All right. Let\'s finish your house, Ernestine.”'
          : '“Ernestine,” he says to the chair, because a job goes better with a name on it. From the closet, unhurried, comes the small dry sound of a body rearranging itself — attention, in the only grammar it has.', ev);
    }
    /* ---------------- THE LEDGER ---------------- */
    if (target === 'ledger') {
      if (action === 'read-names') { S.touched.ledger = true;
        return out('The Feeding Ledger', 'Names, dates, crossings-out — twenty years of them. Mrs. Abernathy, greens, Tuesdays. The boy at the corner whose mama worked doubles: “eat, baby” in the margin. Every crossed name is a debt she decided was paid in full. It is the least frightening book you have ever been afraid of — until you notice the dates get closer together near the end, and the hand gets bigger, the way writing does when the eyes are going.', ev); }
      if (action === 'read-last') { S.touched.ledger = true;
        if (!S.truths.ledger) { S.truths.ledger = true; ev.push('skin-appear');
          return out('The Feeding Ledger', 'The last page is not names. It is the snake\'s page — feeding dates, weights, a vet in Grandview she paid in casseroles. And at the bottom, in the big late hand: “When I\'m gone, don\'t let them take her hungry. She don\'t know what gone is. She only knows who didn\'t come.” Under it, a work order, already written, already paid: CLEANUP — MORRIS, C. — and your phone number, in her hand, correct to the last digit. TRUTH EARNED: she chose you before she died. This was never a random call.', ev); }
        return out('The Feeding Ledger', '“She don\'t know what gone is. She only knows who didn\'t come.” You have read a lot of last words in other people\'s houses. These are the first ones addressed, in part, to you.', ev); }
    }
    /* ---------------- THE CLOSET & LAMP ---------------- */
    if (target === 'lamp') {
      if (action === 'examine') { S.touched.closet = true;
        return out('The Closet', 'She built it herself — you can tell by the extra screws, the way people who love a thing overbuild for it. Cedar shavings. A water bowl heavy as a baptismal font. A child\'s drawing, taped at snake height, of a long green river with eyes: “FOR MISS ERNESTINES SNAKE, LOVE, D.” The enclosure was a room. The room was a house. The house, you are starting to understand, was mostly this.', ev); }
      if (action === 'touch-lamp') { S.touched.lamp = true;
        return out('The Heat Lamp', 'Still burning, weeks on — she wired it to the circuit that never gets shut off, the one the landlord\'s notices couldn\'t reach. The bulb is warm as a held hand. Under its light the whole back room is the color of late evening in a kitchen where somebody is about to be fed. You understand, touching it, that you will think about this lamp at your own stove. That is how these things get carried. Not in bags. In habits.', ev); }
      if (action === 'skin') { S.touched.skin = true;
        return out('The Shed Skin', 'Head to tail, perfect, translucent as a communion veil — everything she outgrew, kept. It moves a little in air you cannot feel, and for one bad second its empty head turns with the movement, and the turn looks — it only looks — deliberate. This is the thing the choice will be about, when the room is done with you: the skin, and the ledger under it. Not the snake. The snake still has a life to be decided by other men. The skin is the part that wants a home.', ev); }
    }
    /* ---------------- THE KITCHEN ---------------- */
    if (target === 'kitchen') {
      if (action === 'pot') { S.touched.pot = true;
        return out('The Kitchen', 'Greens, long dead, filmed over — but underneath the spoilage, the architecture of care: ham hock, patience, a stockpot big enough to baptize in. She cooked for a block that called her Big Mama because the name was a job description. The pot is the size it is because grief, in her arithmetic, was just love that needed feeding at scale.', ev); }
      if (action === 'photos') { S.touched.photos = true;
        return out('The Photographs', 'Forty years over a sink: christenings, a son in a uniform, a son in a coffin flag, the boa arriving (a belt), the boa at ten feet (a rope), the boa at fourteen (a river with a woman standing in it, smiling, unafraid). In every picture after the flag, she is touching the snake. People touch what is left. That is not sickness. That is the whole human arrangement, and it is standing in a kitchen in the East Side wearing an apron.', ev); }
    }
    return out('The Room', 'Nothing answers that — yet. Work the room. Everyone in it is waiting on something specific.', ev);
  }

  /* The climax: the choice itself, colored by everything the room remembers. */
  function finish(choice) {
    S.finished = choice;
    const base = { keep: 'You roll the skin gentle as a blueprint and take the ledger too.',
      leave: 'You leave the skin on its nail and close the closet like a church door.',
      destroy: 'You burn the skin in her sink, and it does not curl — it relaxes.' }[choice] || '';
    const memory = S.flinches >= 2
      ? ' Behind you, all the way down the stairs, you can feel the boa following the warmth of you to the edge of its world — it learned your fear by heart, and a thing that knows your fear can find you by it.'
      : S.steady > 0
        ? ' Behind you, the boa settles — not tame, never tame — but having decided, in its own cold arithmetic, that your hands were the kind that come slow. Some verdicts are mercies. Some mercies are verdicts.'
        : ' Behind you, the room keeps its own counsel, the way it kept hers.';
    return { who: 'Chestnut (inward)', text: base + memory, events: ['climax-' + choice], state: snapshot() };
  }

  return { targets: BOA_TARGETS, optionsFor, act, finish, climaxReady, snapshot, truthsFound };
}

if (typeof window !== 'undefined') window.BOA_ROOM = { createBoaRoom, BOA_TARGETS, DAMAGE_MODEL, BOA_ROOM_STATE, ESCALATION_LAW };
if (typeof module !== 'undefined') module.exports = { createBoaRoom, BOA_TARGETS, DAMAGE_MODEL, BOA_ROOM_STATE, ESCALATION_LAW };
