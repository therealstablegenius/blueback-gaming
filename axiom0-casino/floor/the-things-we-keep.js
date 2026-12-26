'use strict';
/* STAGE 1 INLINE PACK — boa-audio.js + boa-room.js inlined into this file because the live fold pipeline only carries filenames it already serves; the standalone files remain in the repo as the source of record. */
'use strict';
/* THE THINGS WE KEEP — Stage 1 sound design: WebAudio-SYNTHESIZED impact layer.
   No audio files ship for the scene; every sound below is generated in code at
   play time (labeled honestly in ASSETS-USED.md): bone-crunch impacts (layered
   noise bursts through sweeping bandpass filters + a low body thump + crackle),
   a wet spurt (falling lowpass noise), scale rustle, a room tone (brown-noise
   loop + mains hum, very low), and a heartbeat that follows the Haunting.
   Sounds fire on the player's interactions, timed to the 3D events — the crunch
   lands when the replay boa strikes, not under music; there is no music.
   Narration audio is NOT in this layer (see report): it is the explicit next
   step on the KC3D narration pipeline. API: window.TWK_AUDIO. */
(function () {
  let ctx = null, master = null, toneNodes = null;
  function ac() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noiseBuffer(seconds, brown) {
    const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w; }
    return buf;
  }
  function burst(t0, dur, freqA, freqB, gain, type) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur + 0.05, false);
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(freqA, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, freqB), t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + dur + 0.1);
  }
  function thump(t0, gain, freq) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(freq || 68, t0); o.frequency.exponentialRampToValueAtTime(30, t0 + 0.28);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.36);
  }
  /* The crunch: skull-and-rib arithmetic, layered. intensity 0..1 scales the stack. */
  function crunch(intensity) {
    if (!ac()) return false; const k = Math.max(0.2, Math.min(1, intensity || 1)), t0 = ctx.currentTime + 0.01;
    thump(t0, 0.85 * k, 74);
    burst(t0, 0.16, 2600, 300, 0.75 * k);
    burst(t0 + 0.05, 0.22, 1500, 180, 0.8 * k);
    burst(t0 + 0.13, 0.3, 900, 120, 0.7 * k);
    for (let i = 0; i < 7; i++) burst(t0 + 0.03 + i * 0.045 + Math.random() * 0.02, 0.05, 2000 + Math.random() * 2500, 500, 0.3 * k);
    thump(t0 + 0.16, 0.5 * k, 52);
    return true;
  }
  function spurt() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.7, false);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(3200, t0); f.frequency.exponentialRampToValueAtTime(220, t0 + 0.55);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + 0.75);
    return true;
  }
  function rustle() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    burst(t0, 0.5, 700, 2400, 0.16, 'bandpass'); burst(t0 + 0.2, 0.4, 500, 1800, 0.12, 'bandpass');
    return true;
  }
  function heartbeat(rate) {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    thump(t0, 0.34, 58); thump(t0 + (rate || 0.32), 0.22, 50);
    return true;
  }
  function toneStart() {
    if (!ac() || toneNodes) return !!ctx;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(3, true); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 59;
    const hg = ctx.createGain(); hg.gain.value = 0.006;
    src.connect(f); f.connect(g); g.connect(master); hum.connect(hg); hg.connect(master);
    src.start(); hum.start(); toneNodes = { src, hum };
    return true;
  }
  function toneStop() { if (toneNodes) { try { toneNodes.src.stop(); toneNodes.hum.stop(); } catch (e) {} toneNodes = null; } }
  if (typeof window !== 'undefined') window.TWK_AUDIO = { crunch, spurt, rustle, heartbeat, toneStart, toneStop, unlock: () => !!ac(),
    describe: 'WebAudio-synthesized: crunch/spurt/rustle/heartbeat/room-tone generated in code at play time; no audio files, no narration audio in this layer.' };
  if (typeof module !== 'undefined') module.exports = { api: ['crunch', 'spurt', 'rustle', 'heartbeat', 'toneStart', 'toneStop'] };
})();
;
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
;
/* GAME LOOP INLINE PACK — game-loop.js inlined into this file because the live fold pipeline only carries filenames it already serves; the standalone game-loop.js remains in the repo as the source of record. */
'use strict';
/* THE THINGS WE KEEP — the GAME LOOP (gamification revamp, Howard 2026-12-25:
   "doesn't play as a game, needs to be revamped for gamification").
   The rooms/scenes are the content; THIS is the game: objectives, hands-on
   cleaning work, Nerve (the fail state), the thing's Attention (the antagonist
   system), battery pressure, pay/grades, and the between-house shop. Pure logic
   (no DOM) so the harness can play a house as a game start-to-finish.
   Money here is IN-GAME ONLY — cleanup fees in fictional dollars. No real
   money, no gambling, anywhere in this game. */

/* Cleaning tasks per converted house. work = scrub actions (taps / hold-ticks)
   to finish the task. zone: 'danger' tasks happen inside the thing's reach —
   they feed its Attention unless Chestnut wears heavy gloves. nerve: one-time
   Nerve hit the first time the task is started (seeing the worst, up close). */
const HOUSE_TASKS = {
  1: { fee: 150, name: "Big Mama's Boa", tasks: [
    { id: 'pool', label: 'Scrub the blood pool under her chair', work: 10, zone: 'danger', nerve: 6 },
    { id: 'chair', label: 'Clean her chair — under the coil', work: 6, zone: 'danger', nerve: 8 },
    { id: 'walls', label: 'Wipe the spatter off the back wall', work: 8, zone: 'room', nerve: 3 },
    { id: 'floor', label: 'Mop the tracked floor, bucket by bucket', work: 6, zone: 'room', nerve: 0 },
    { id: 'remains', label: 'Bag what the boa left of the rats — respectfully', work: 5, zone: 'room', nerve: 5 }
  ] }
};

/* The shop / loadout. In-game money only. unlock = houses completed before the
   item appears (progression across the 13 houses). Tools are permanent;
   consumables stack in the campaign save and are used inside a house. */
const SHOP = [
  { id: 'battery', label: 'Battery Pack', price: 15, kind: 'consumable', unlock: 0, blurb: '+40 light battery, used in the house. Work in the dark is slow work, and the dark is hungry.' },
  { id: 'coffee', label: 'Thermos of Coffee', price: 10, kind: 'consumable', unlock: 0, blurb: '+25 Nerve, used in the house. A working man\'s armor, still warm.' },
  { id: 'gloves', label: 'Heavy Gloves', price: 40, kind: 'tool', unlock: 1, blurb: 'PERMANENT. Working in the thing\'s reach raises its Attention half as fast — steady, protected hands.' },
  { id: 'sedative', label: 'Vet Sedative', price: 35, kind: 'consumable', unlock: 2, blurb: 'Used in the house: the thing\'s Attention drops 30. Borrowed calm, vet-grade.' },
  { id: 'blacklight', label: 'Blacklight', price: 60, kind: 'tool', unlock: 3, blurb: 'PERMANENT. Hidden traces show: +$25 evidence bonus every house, and the worst sights cost half the Nerve — you see them coming.' }
];

function createHouseGame(taleN, opts) {
  opts = opts || {};
  const cfg = HOUSE_TASKS[taleN];
  if (!cfg) return null;
  const tools = opts.tools || {};
  const S = {
    tale: taleN, fee: cfg.fee,
    tasks: cfg.tasks.map(t => ({ ...t, done: 0, started: false })),
    nerve: 100, attention: Math.min(60, (opts.baselineAttention || 0)), battery: 100,
    truths: 0, actions: 0, attentionPeak: 0, lastAct: null,
    struck: 0, over: null, results: null
  };
  const totalWork = () => S.tasks.reduce((a, t) => a + t.work, 0);
  const doneWork = () => S.tasks.reduce((a, t) => a + t.done, 0);
  const cleanPct = () => Math.round(100 * doneWork() / totalWork());
  function nerveHit(n, why) {
    if (tools.blacklight && (why === 'task' )) n = Math.ceil(n / 2);
    S.nerve = Math.max(0, S.nerve - n);
    if (S.nerve <= 0 && !S.over) endHouse('fled');
  }
  function attention(n) {
    S.attention = Math.max(0, Math.min(100, S.attention + n));
    S.attentionPeak = Math.max(S.attentionPeak, S.attention);
  }
  /* One scrub action on a task. Returns events for the page/3D/audio layers. */
  function work(taskId) {
    if (S.over) return out([]);
    const t = S.tasks.find(x => x.id === taskId); if (!t || t.done >= t.work) return out([]);
    const ev = ['work'];
    S.actions++; S.lastAct = 'work';
    if (!t.started) { t.started = true; if (t.nerve) { nerveHit(t.nerve, 'task'); ev.push('nerve-hit'); } }
    const dark = S.battery <= 0;
    t.done = Math.min(t.work, t.done + (dark ? 0.5 : 1));
    if (dark) ev.push('dark-work');
    if (t.zone === 'danger') attention(tools.gloves ? 1 : 2);
    else attention(-0.4);
    drainBattery(1);
    if (t.done >= t.work) { ev.push('task-done'); S.nerve = Math.min(100, S.nerve + 4); }
    antagonist(ev);
    return out(ev);
  }
  /* The thing acts on its thresholds after player actions and room events. */
  function antagonist(ev) {
    if (S.over) return;
    if (S.attention >= 100) {
      S.struck++;
      if (S.lastAct === 'hold-steady') { ev.push('strike-dodged'); attention(-60); nerveHit(4, 'strike'); }
      else { ev.push('strike'); attention(-45); nerveHit(18, 'strike'); }
      S.lastAct = null;
    } else if (S.attention >= 75) ev.push('thing-advances');
    else if (S.attention >= 50) ev.push('thing-watches');
  }
  function drainBattery(n) { S.battery = Math.max(0, S.battery - n); }
  /* Room/scene events feed the loop (the scene stays the content; this is the game reading it). */
  function onRoomEvent(kind) {
    if (S.over) return out([]);
    const ev = [];
    if (kind === 'face-reveal') { nerveHit(10, 'sight'); ev.push('nerve-hit'); }
    if (kind === 'replay-strike') { nerveHit(12, 'sight'); ev.push('nerve-hit'); }
    if (kind === 'flinch') { attention(15); S.lastAct = 'flinch'; }
    if (kind === 'hold-steady') { S.lastAct = 'hold-steady';
      if (S.attention >= 90) { S.struck++; ev.push('strike-dodged'); S.attention = 40; S.attentionPeak = Math.max(S.attentionPeak, 100); nerveHit(4, 'strike'); }
      else attention(-10); }
    if (kind === 'truth') { S.truths = Math.min(3, S.truths + 1); S.nerve = Math.min(100, S.nerve + 3); }
    if (kind === 'touch-kill') attention(8);
    antagonist(ev);
    return out(ev);
  }
  /* Step to the doorway: breathe. Nerve back, Attention down, battery/time spent. */
  function doorway() {
    if (S.over) return out([]);
    S.actions++; S.lastAct = 'doorway';
    S.nerve = Math.min(100, S.nerve + 6); attention(-6); drainBattery(2);
    return out(['doorway']);
  }
  function useItem(id, stock) {
    if (S.over || !stock || !stock[id]) return out([]);
    const ev = ['used-' + id];
    if (id === 'battery') S.battery = Math.min(100, S.battery + 40);
    if (id === 'coffee') S.nerve = Math.min(100, S.nerve + 25);
    if (id === 'sedative') attention(-30);
    S.actions++;
    return out(ev);
  }
  function objectives() {
    return [
      { id: 'secure', label: 'Secure the room — earn the boa\'s truth (deal with the thing)', done: S.truths >= 3 ? true : secured() },
      { id: 'document', label: 'Document what happened — find the 3 truths', done: S.truths >= 3, note: S.truths + ' of 3' },
      { id: 'clean', label: 'CLEAN the room to 100% — that\'s the job', done: cleanPct() >= 100, note: cleanPct() + '%' },
      { id: 'decide', label: 'Decide the thing\'s fate — KEEP / LEAVE / DESTROY', done: !!S.over && S.over !== 'fled' && S.over !== 'left' }
    ];
  }
  function secured() { return S.truths >= 1 && S.attention < 70; }
  function climaxReady() { return !S.over && S.truths >= 3 && cleanPct() >= 100; }
  function grade() {
    if (S.over === 'fled') return 'Fled';
    const c = cleanPct();
    if (c >= 100 && S.truths >= 3 && S.nerve >= 50) return 'S';
    if (c >= 90 && S.truths >= 3) return 'A';
    if (c >= 70) return 'B';
    if (c >= 50) return 'C';
    if (c > 0) return 'D';
    return 'D';
  }
  function endHouse(how) {
    if (S.over) return S.results;
    S.over = how; // 'decided' | 'left' | 'fled'
    let pay = 0;
    if (how === 'decided') {
      pay = Math.round(S.fee * cleanPct() / 100) + S.truths * 25
        + (S.attentionPeak >= 75 ? 40 : S.attentionPeak >= 50 ? 20 : 0)
        + (tools.blacklight ? 25 : 0);
    } else if (how === 'left') {
      pay = Math.round(S.fee * cleanPct() / 100 * 0.5);
    }
    const score = how === 'fled' ? 0 : cleanPct() * 2 + S.truths * 50 + Math.round(S.nerve / 2) + (how === 'decided' ? 100 : 0);
    S.results = { how, clean: cleanPct(), truths: S.truths, nerve: Math.round(S.nerve), attentionPeak: Math.round(S.attentionPeak),
      actions: S.actions, pay, score, grade: grade(), struck: S.struck };
    return S.results;
  }
  function decide() { return endHouse('decided'); }
  function leaveEarly() { return endHouse('left'); }
  function flee() { return endHouse('fled'); }
  function out(events) {
    return { events, clean: cleanPct(), nerve: Math.round(S.nerve), attention: Math.round(S.attention), battery: Math.round(S.battery),
      truths: S.truths, objectives: objectives(), climax: climaxReady(), over: S.over,
      tasks: S.tasks.map(t => ({ id: t.id, label: t.label, done: Math.floor(t.done), work: t.work, complete: t.done >= t.work, zone: t.zone })) };
  }
  function snapshot() { return JSON.parse(JSON.stringify({ ...S, tasks: S.tasks.map(t => ({ ...t })) })); }
  return { work, onRoomEvent, doorway, useItem, objectives, climaxReady, decide, leaveEarly, flee, snapshot,
    get state() { return out([]); } };
}

/* Endings, re-keyed (Howard revamp): score + kept + fled, not kept alone.
   Called without campaign data, the original kept-count behavior is preserved
   (the anthology harness plays it that way). */
function endingForRevamp(kept, camp) {
  const fled = (camp && camp.fled) || 0, score = camp && typeof camp.score === 'number' ? camp.score : null;
  if (kept >= 8) return 'the-house-keeps-you';
  if (kept >= 4 && fled >= 2) return 'the-house-keeps-you'; // what he ran from followed him home
  if (kept >= 4 && score !== null && score < 900) return 'the-house-keeps-you'; // a sloppy, haunted man is easy to keep
  if (kept >= 4) return 'the-shelf';
  if (fled >= 2) return 'the-shelf'; // he kept his fear instead — it sits on the shelf like family
  return 'clean-hands';
}

if (typeof window !== 'undefined') window.TWK_GAME = { createHouseGame, HOUSE_TASKS, SHOP, endingForRevamp };
if (typeof module !== 'undefined') module.exports = { createHouseGame, HOUSE_TASKS, SHOP, endingForRevamp };

/* THE THINGS WE KEEP — a story-anthology game in the Black Salt story-kit pattern:
   scene -> talk/choose -> consequence -> save, told in Chestnut Morris's voice.
   Locations grounded in our own maps: Kansas City in 3D city-data.js (districts,
   avenues, streets, hubs) — see LOCATIONS.md for the trace per episode.
   All people and events are fictional. Streets are real. */
const EPISODES = [
 { n:1, title:"Big Mama's Boa", city:"Kansas City, MO", place:"Prospect Ave & 31st St — Paseo & Prospect district",
   map:"KC3D city-data.js: Prospect Ave x=215, 31st St z=215, district 'paseo'",
   body:["The call said 'animal removal, deceased owner.' The house on Prospect smelled of fried food, cedar shavings, and something muskier underneath. Big Mama fed half the block from this kitchen — and fed something else in the back room.",
         "The boa was fourteen feet of patience, curled in a converted closet with a heat lamp still burning. It hadn't eaten in weeks. It watched Chestnut the way rent watches a man — without blinking. Animal control came, took the snake, left the shed skin hanging on the door like a curtain."],
   thing:"A single perfect shed skin, head to tail, translucent as a communion veil — and a feeding ledger in Big Mama's hand: names, dates, and every name on the last page crossed out except one. Chestnut's.",
   item:"Big Mama's Shed Skin", line:"A snake don't shed what it was. It sheds proof it outgrew it. Question is what I'm still wearing.",
   keep:"You roll the skin gentle as a blueprint and take the ledger too. That night it hangs itself over your closet door. You did not hang it there.",
   leave:"You leave the skin on its nail. Driving off, every porch on Prospect seems to have one curtain too many, and all of them sway when you pass.",
   destroy:"You burn the skin in the sink. It doesn't curl — it relaxes, like something finally allowed to stop holding a shape. The ledger's last page burns first. Your name goes up smiling." },
 { n:2, title:"Eight Legs on Prospect", city:"Kansas City, MO", place:"Prospect Ave & 39th St",
   map:"KC3D city-data.js: Prospect Ave x=215, 39th St z=295",
   body:["A tarantula breeder's duplex, condemned after the pipes burst. Two hundred enclosures, most empty, lids chewed or lifted from inside. The neighbors swore they heard scratching in the walls at night, all of them, in rhythm.",
         "Chestnut found the nursery in the ceiling joists: egg sacs like gray fruit, and a notebook — a breeding record that stopped being about spiders around page forty and started being about the neighbors. Their schedules. Their sleeping hours."],
   thing:"One unhatched egg sac, warm as a fresh biscuit, that pulses — slowly — in time with your own heart. Or is that your heart matching it?",
   item:"The Warm Egg Sac", line:"Everything alive wants out. Man's the only animal builds the cage, locks it, then acts surprised at the scratching.",
   keep:"You keep it in a jar by the bed for the warmth. Some nights there are two pulses in the room. Some nights there's only one, and it isn't yours slowing down — it's both of you agreeing.",
   leave:"You seal the house and go. For a month, every manhole cover on Prospect has eight pale legs drawn in chalk. The city paints over them. The chalk comes back.",
   destroy:"You crush and burn the sac under a paint can lid. The sound it makes is small and, God help you, disappointed. The walls of the duplex go quiet mid-scratch — all at once, like a choir cut off." },
 { n:3, title:"The Gator on 39th", city:"Kansas City, MO", place:"39th St & Truth Ave (Troost Ave)",
   map:"KC3D city-data.js: Truth Ave · Troost x=95, 39th St z=295",
   body:["Somebody kept an alligator in a bathtub off 39th and fed it rotisserie chickens and, the neighbors said, secrets. When the water got shut off, the gator got out through a rotted floor and into the storm drains, where the whole East Side could hear it bellowing under the grates.",
         "They found the man a week later, peaceful in his recliner, television on, slippers set neat by the tub — both slippers. The gator was never found. Only the bathtub, drained, with claw marks climbing out. And going back down. And climbing out."],
   thing:"A gator tooth the size of a thumb, still wet, sitting in the exact center of the dry tub. Under it, scratched into the porcelain in a shaky hand: IT GOES HOME WHEN IT'S HUNGRY.",
   item:"The Wet Gator Tooth", line:"You can take a wild thing out the swamp. You can't take the swamp out of it — you just teach it your address.",
   keep:"You pocket the tooth. It stays wet. Weeks later, on rainy nights, something under your street answers your faucet when you run the bath — a low note, patient as plumbing.",
   leave:"You leave the tooth in the tub. The city fills the drain that week, but old men on 39th still stop at that grate, mid-sentence, the way you stop when somebody calls your name from far off.",
   destroy:"You drop the tooth down the deepest drain yourself, so it can go home the fast way. The bellow that comes up is not anger. It's gratitude. That is somehow worse." },
 { n:4, title:"The Bug Man", city:"Kansas City, MO", place:"18th & Vine district",
   map:"KC3D city-data.js: Vine St x=175, 18th St z=95, district 'vine', landmark 18TH & VINE",
   body:["In the Vine district, in a brick building that once heard better music, an exterminator died owning ten thousand insects. Pinned, labeled, loved. Roaches in regimental rows. Beetles like black jewelry. He knew every tenant's business because his bugs went everywhere first.",
         "His logbooks listed addresses, dates — and conversations. Things said in kitchens at 2 a.m. that nobody repeated. The last entry, in fresher ink than a dead man should own: 'Morris, C. Cleanup. Arrives Thursday.'"],
   thing:"His master logbook, and one living specimen in a jar with no label and no holes in the lid — a beetle that turns, wherever you set the jar down, to face you.",
   item:"The Bug Man's Logbook", line:"A man who listens through walls ain't hearing secrets. He's hearing himself — the part he keeps in other people's houses.",
   keep:"You keep the logbook. It gains entries. Your address. Your dates. Your 2 a.m. kitchen words, in handwriting that is almost — almost — yours.",
   leave:"You leave the book open on his table, a professional courtesy. The beetle in the jar turns to watch you go. You tell yourself glass is glass. You check your own walls for a month.",
   destroy:"You burn the logbook page by page. The jar, empty now, still has a beetle-shaped shadow in it at certain hours. Some information, once collected, collects itself." },
 { n:5, title:"Rat Season", city:"Kansas City, MO", place:"River Market — the Missouri Riverfront",
   map:"KC3D city-data.js: district 'riverfront', River Market landmark x=-60 z=-28; spec: Missouri River band z<-70",
   body:["Spring flood took the River Market low ground, and when the Missouri gave the houses back, it kept the basements a while longer. Chestnut's crew pumped out a row of them. In the last basement, the waterline on the wall was not a line. It was a border — below it, everything had been arranged.",
         "Bones sorted by size. Bottle caps in a spiral. And a dry shelf above the water, where the rat colony had carried one thing to safety, the way you'd carry a baby or a Bible: a child's red shoe, kept clean through a flood."],
   thing:"The red shoe, dry as Sunday, and inside it — folded with terrible care — a list of every house on the block, with the flooded ones marked, and yours, two miles uphill, marked too. In advance.",
   item:"The Red Shoe List", line:"Water don't hate you. Water just remembers every low place you ever tried to forget. So do rats. So do I, now.",
   keep:"You take the shoe. On the next rainy night, your basement — dry for twenty years — has one wet footprint in it. Small. Five toes. And a sixth mark you don't study too close.",
   leave:"You leave the shoe on its shelf, above the water, where its owners wanted it. The flood list stays folded. Some mail you don't open because it isn't yours. It arrives anyway, eventually. But not tonight.",
   destroy:"You burn the list unread and drop the shoe in the river that made it holy. The current takes it the wrong way — upstream — just long enough for you to see it go." },
 { n:6, title:"Everybody Eats", city:"Kansas City, MO", place:"Truth Ave (Troost Ave) & 31st St — Truth Ave Corridor",
   map:"KC3D city-data.js: Truth Ave · Troost x=95, 31st St z=215, district 'truthave'",
   body:["The house on Truth Ave fed everybody. Church suppers, rent parties, plates left on porches up and down Troost — the old woman cooked like hunger was a personal insult. After the funeral, the family asked Chestnut to clear the kitchen. The stove was still warm. The funeral was in March. This was June.",
         "Every pot was full. Every dish was somebody's favorite — dishes for people whose names the family didn't know, at addresses that don't exist anymore, in a hand that wrote 'eat, baby' on every lid. The cooking had not stopped. It had just lost its cook."],
   thing:"One covered dish, still steaming, labeled in that hand: FOR THE CLEANUP MAN. Under the lid is the exact meal your grandmother made the last time you ever saw her. You have never told anyone what it was. You are the only living person who knows.",
   item:"The Cleanup Man's Dish", line:"Grief is just love with nowhere to sit down. Sometimes it pulls up a stove.",
   keep:"You eat one bite — refusing felt like a cruelty — and take the dish home. Your kitchen, some mornings, smells like somebody already started. The dish is never quite empty. You stop checking what's in it. That's the arrangement.",
   leave:"You set the dish on the porch, where plates on this street have always gone, and you do not look back. Behind you, a screen door opens. Closes. Opens. The street takes care of its own.",
   destroy:"You empty the dish into the earth of her garden and wash it three times. The steam that rises spells nothing. It just rises, the way steam does, the way the dead are supposed to. You choose to believe it." },
 { n:7, title:"Pretty Bird", city:"Kansas City, MO", place:"The Paseo & 18th St",
   map:"KC3D city-data.js: The Paseo x=155, 18th St z=95",
   body:["A parrot outlived its owner by eleven days, alone in a house off the Paseo, and in those eleven days it said everything. The neighbors called in a noise complaint, then a welfare check, then — one of them — a priest. The bird knew the dead woman's voice better than she had. It did her laugh. It did her praying. It did the argument from the last night, both sides.",
         "Animal control took a silent bird in a covered cage. Whatever had been talking had finished. On the answering machine, under a dozen condolences, was one message the family begged Chestnut to erase and he swore he did."],
   thing:"The answering machine tape. On it, in the dead woman's voice — a voice the parrot could do, a voice the parrot is no longer anywhere near — your name, and the words: 'He's in the walls of the next house too. Tell him I said pretty bird.'",
   item:"The Answering Machine Tape", line:"A voice is a thing a body lends out. Trouble starts when it don't come back on time.",
   keep:"You keep the tape. Your own machine at home starts answering on the first ring, in your voice, before you can reach it. Callers say you sound tired. Callers say you sound like you're reading.",
   leave:"You leave the tape sealed in the house for the family to find or not find. The parrot, wherever it is, learns one new word that month. The word is your name. Birds learn what they're taught. You never taught it.",
   destroy:"You erase the tape twice and cut it for good measure. That night every bird on the Paseo goes silent at the same moment, the way a room does when somebody walks in. Then, one by one, they start again — a half-beat off." },
 { n:8, title:"No Pets Allowed", city:"Kansas City, MO", place:"Prospect Ave & 12th St",
   map:"KC3D city-data.js: Prospect Ave x=215, 12th St z=30",
   body:["The rental row off 12th and Prospect had a landlord with one rule, painted on every door: NO PETS ALLOWED. When he died, Chestnut's crew opened twelve units. Eleven were empty the way poor people's homes get emptied — fast, and by other people. The twelfth was full of pet food. Bowls in every room. Beds made in closets. Water dishes, fresh. Twelve years of receipts for food, toys, vet bills — and not one animal, ever, in any record, in any photograph.",
         "The lease in the twelfth unit was signed in the landlord's own hand. The tenant's name was the landlord's name, spelled backwards. The rent was paid in cash, monthly, in envelopes, to himself. Something had been living there, being fed, being loved, being hidden — by the only man with the keys."],
   thing:"The twelfth unit's collar, sized for something that walks upright when it can, laid on the made bed — with a tag engraved: IF FOUND, DO NOT RETURN. HE KNOWS THE WAY.",
   item:"The Twelfth Collar", line:"Every rule a man paints on a door is a confession about his own house. Read the doors, you read the man.",
   keep:"You take the collar. Some nights it is not where you left it. Some nights there's warmth in it, like it just came off a neck. You have started leaving a water dish by your door. You tell yourself it's for strays.",
   leave:"You leave the collar on the bed and lock the unit behind you — the only lock you ever set gently. Walking out, you hear, from the twelfth unit, the sound of a tenant coming home: keys, a sigh, a dish set down. You keep walking. That's the job.",
   destroy:"You cut the collar and burn the tag. The metal takes a long time to give up the words. IF FOUND melts last — and for one second the smoke over Prospect smells like a home-cooked meal in an empty house." },
 { n:9, title:"The Fish Room", city:"St. Louis, MO", place:"Cherokee St & Gravois Ave — a brick two-flat, South St. Louis",
   map:"Repo STL maps: maps/streets/stl-cherokee-street.json — Cherokee Street + Gravois Avenue ways",
   body:["The second route took Chestnut across the state, I-70 in a truck that smelled of bleach and old coffee, to a brick two-flat off Cherokee where a man had turned one room into the river. Forty tanks. Catfish from the Mississippi, blind and bearded, circling in green light. The room had no windows and one chair, facing the biggest tank, the way you'd face a television or an altar.",
         "The man hadn't drowned, whatever the family feared. He'd dried out — that's the coroner's word, dried — in that chair, in a room full of water he never drank. The fish were fed. The fish were fat. The fish, the neighbors said, had been fed on schedule the whole month since."],
   thing:"The big tank holds one fish too many. It has the man's slow blink. It has his mole, there, by the mouth. It rises when you enter the room, the way a man rises from his chair when company comes.",
   item:"The Tank Key", line:"A man can pour his whole life into a thing and call it a hobby. Pour long enough, the thing starts holding the man.",
   keep:"You take the tank key and a promise you don't remember making. At home, your faucet runs a second longer than you turned it. Your dreams develop a current. Something in you has started circling, slowly, in green light.",
   leave:"You drain nothing, feed everything one last time, and leave the key with the family. On the drive back to Kansas City you cross the Missouri at dusk, and the whole river, for one mile, keeps pace with the truck.",
   destroy:"You empty the big tank into the storm drain that runs to the river, and the fish goes home the way water goes home — without hurrying and without thanks. The blink it gives you at the grate is the last dry thing about it." },
 { n:10, title:"Little Brother", city:"St. Louis, MO", place:"St. Louis Ave — North City, St. Louis",
   map:"Repo STL maps: maps/streets/stl-the-ville.json + stl-old-north.json — Saint Louis Avenue way",
   body:["North City, in a house on St. Louis Avenue, a family raised four children and a fifth presence they called Little Brother. He had a plate at the table. He had a stocking at Christmas. He had rules: don't photograph the corner of the parlor, don't ask who tracked the small prints in from the garden in January, don't ever, ever set a place for six.",
         "The family didn't die and didn't flee. They grew up, grew old, and moved — all four, on the same day, to four different cities — leaving the house, the parlor, and the place-setting, in trust, with instructions that the cleanup man was to be paid double and asked nothing. Chestnut was asked nothing. He noticed everything. That's the same thing, done quietly."],
   thing:"The fifth place-setting, washed and put away wet this morning. And in the parlor corner, at exactly a child's height, a handprint in the paint that is — the crew measured it twice — very slowly getting bigger.",
   item:"The Fifth Place-Setting", line:"A family ain't the people in the photograph. It's the chairs nobody's allowed to move.",
   keep:"You take the plate home, because leaving a fed thing unfed felt like the true cruelty. Your table now seats one more than you set for. Guests count the plates and go quiet, and you find you've cooked too much. Every time. Exactly one plate too much.",
   leave:"You wash the plate, dry it properly this time, and put it back in the cabinet with its family. The handprint, as you leave, has stopped growing. Or it has finished. You drive home under a sky the color of parlor paint and you do not stop in that neighborhood again. It stops in yours, though. Once. Years later. A knock, at a child's height.",
   destroy:"You break the plate on the hearth — and the house makes a sound no house should know: small, and shocked, and betrayed. The handprint is gone from the paint. It's on the inside of your truck windshield for one breath's fog, the whole drive home." },
 { n:11, title:"Forever Home", city:"St. Louis, MO", place:"Delmar Blvd — the Delmar Divide, St. Louis",
   map:"Repo STL maps: maps/streets/stl-delmar-loop.json — Delmar Boulevard way",
   body:["Real-estate language did this one. A house on Delmar, sold eleven times in eleven years, always 'charming,' always 'priced to move,' always back on the market by spring with the paint still fresh. Every buyer left in the night. Every buyer left everything. The agent — the eleventh — finally hired Chestnut to find out what the house was keeping.",
         "It was keeping them. Not their bodies — their arrangements. Eleven living rooms, layered like sediment: eleven televisions facing eleven chairs, eleven tables set for eleven dinners, each room a family's whole life, preserved, dusted, and — this is the part the agent screamed at — recently rearranged. The house didn't haunt its people out. It adopted them, one room at a time, and kept the furniture the way it remembered them sitting."],
   thing:"In the twelfth room — the house has eleven — there is a twelfth living room. The furniture is yours. The chair is worn where you wear it. On the table is today's newspaper, and the photograph above the mantel is of this house, and in its window, very small, a man is standing. He's holding a mop.",
   item:"The Twelfth Room Key", line:"Every house wants to be a forever home. That's the sales pitch and the threat, in the same words.",
   keep:"You take the twelfth key because a man should own the door to his own ending. At home, your hallway has started, very slightly, to have a room at the end of it that the floor plan doesn't mention. You haven't opened it. The key is warm.",
   leave:"You leave the key in the twelfth room and sell nothing, tell nothing — some listings a man just walks away from. The house on Delmar stays off the market one year, two. In the third year it sells, charming, priced to move. The cleanup call, when it comes, has your name already on the work order. In your handwriting.",
   destroy:"You burn the twelfth room's photograph over the stove, all eleven burners lit by nobody. The house settles — eleven rooms exhaling, one room holding its breath. It can hold it a long time. Longer than you. That's fine. That's the deal you made." },
 { n:12, title:"Lost and Found", city:"St. Louis, MO", place:"Soulard — S 9th St, by the river, St. Louis",
   map:"Repo STL maps: maps/streets/stl-soulard.json — South 9th Street way",
   body:["The last job on the St. Louis route was a lost-and-found that had never been a business — a Soulard storefront where a woman took in the city's mislaid things for fifty years and gave them back, she claimed, to the people they'd been lost from. Umbrellas. Wedding rings. One glass eye. She died with ten thousand items tagged in her hand: names, dates, and a column she called 'still looking' and a column she called 'already found them.' The dead, Chestnut understood, standing in that kind light, were the second column.",
         "Everything was claimed within the month — families came from three states for a glove, a key, a father's lighter. Everything except the box under the counter, tagged in her hand with the cleanup man's name. She had died twenty years before Chestnut took his first cleanup job. She had been expecting him a while."],
   thing:"The box holds one item from every house Chestnut has ever cleaned — including houses he hasn't cleaned yet, tagged in her hand, in the future tense. On top lies an item from a house with a roasting smell, at an address he knows better than any on either route. His own.",
   item:"The Lost-and-Found Box", line:"Nothing's lost. It's just waiting somewhere to be found by the wrong man at the right time. I ought to know. I'm both.",
   keep:"You take the box home. Of course you do — it's yours, it was always yours, that's the horror of it. It sits in your hallway, and items in it shift at night, finding each other, the way lost things in this city have always found each other. Through you.",
   leave:"You leave the box under her counter where fifty years of lost things were safe. The storefront is a café now. Sometimes a customer finds a glove in their coat that isn't theirs, with a tag, in a dead woman's hand, with their name spelled right. The city keeps its system. You just stopped being its address.",
   destroy:"You burn the box in the riverfront wind off the Mississippi, tag by tag. The future-tense tags burn slowest. One — the roasting one — won't catch at all, until you stop trying to burn it and just read the address aloud. Then it goes up like it was waiting to be said." }
];
const FINALE = { n:13, title:"Chestnuts Roasting", city:"Kansas City, MO", place:"Chestnut's own house — The Paseo at 31st St",
  map:"KC3D city-data.js: The Paseo x=155, 31st St z=215; HUBS.paseo = {x:155,z:215,'Paseo hub'}",
  body:"Christmas week, back in Kansas City, the call comes in on Chestnut's own phone, in his own dispatcher's voice, for his own address off the Paseo. Furnace fire. One occupant. Cleanup authorized. He goes home the way he's gone into thirteen hundred houses — gloves on, bucket in hand, philosopher in his chest keeping the fear filed down to a size a man can carry. The house is warm. Something is roasting. The smell is sweet, and nutty, and wrong in a way that lives under the tongue." };
/* Sentience (fiction): the things are aware minds, and what is KEPT knows the Bag.
   Kept items are not inert — each carries its tale's sentience profile (from
   boa-room.js DAMAGE_MODEL when loaded) and a weight equal to its tale's place
   on the escalation curve, which the finale reads. In our docs we describe this
   truthfully as scripted, state-driven behavior — the software is not sentient. */
const SENTIENCE = (typeof DAMAGE_MODEL !== 'undefined') ? DAMAGE_MODEL.map(d => ({ tale: d.tale, wants: d.sentience.wants, weight: d.severity })) : [];
function keptWeight(keptCount) { return SENTIENCE.slice(0, keptCount).reduce((a, s) => a + s.weight, 0); }
function endingFor(kept, choice, camp){
  const TEXTS = {
   'the-house-keeps-you': { id:'the-house-keeps-you', title:'ENDING — THE HOUSE KEEPS YOU',
    body:"You brought home eight, nine, ten, eleven pieces of other people's endings, and a house is just a bag with rooms. In the kitchen, everything you kept has arranged itself — skin over the door, dish on the stove, collar by the water bowl you don't remember filling, a fifth plate set beside yours. The roasting smell is the smell of a chestnut over a fire: a hard shell, splitting, giving up what's inside. Chestnut sits down at his own table, in his own twelfth room, and eats, because everybody eats. The cleanup, when the next man comes, will take a while. You left a lot behind. You always did reveal who you were." },
   'the-shelf': { id:'the-shelf', title:'ENDING — THE SHELF',
    body:"You kept some. Not everything — you're not a fool — but some, and some is a shelf, and a shelf is a promise. On Christmas week the kept things behave: the dish stays empty, the sac stays still, the tooth dries, almost, by the fire. Chestnut roasts chestnuts in a pan on his own stove like his grandmother taught him, and eats them hot, and tells the shelf — out loud, the way you talk to family — 'That's all. That's the whole collection.' From the hallway, politely, something accepts the terms. For this year. A shelf can hold. A man just has to know what a shelf is for: keeping, yes — and keeping count." },
   'clean-hands': { id:'clean-hands', title:'ENDING — CLEAN HANDS',
    body:"You came home nearly empty, and empty, it turns out, is a kind of armor. The roasting smell fades by midnight into what it always should have been: chestnuts in a pan, a working man's Christmas, a house with nothing in it that belongs to anybody else's ending. Chestnut washes his hands at his own sink — the last step of every job, the first step of being home — and the water runs clear, and stays clear, and the drains of Kansas City say nothing at all. What people leave behind reveals who they were. What a man refuses to carry reveals who he is. He sleeps. The city, for one night, cleans up after itself." } };
  let id;
  if (camp && typeof endingForRevamp !== 'undefined') id = endingForRevamp(kept, camp);
  else id = kept >= 8 ? 'the-house-keeps-you' : kept >= 4 ? 'the-shelf' : 'clean-hands';
  return TEXTS[id];
}
/* ---------- browser engine (story-kit pattern: scene, choice, consequence, save) ---------- */
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  let S = { idx:0, kept:[], haunt:0, done:false, money:50, score:0, fled:0, tools:{}, stock:{ battery:0, coffee:0, sedative:0 } };
  try { const s = localStorage.getItem('twk-save'); if (s) { const old = JSON.parse(s); S = { ...S, ...old, tools: old.tools || {}, stock: { battery:0, coffee:0, sedative:0, ...(old.stock || {}) } }; $('btn-resume').hidden = false; $('btn-reset').hidden = false; } } catch(e){}
  const save = () => { try { localStorage.setItem('twk-save', JSON.stringify(S)); } catch(e){} };
  const show = id => { for (const s of ['screen-intro','screen-tale','screen-outcome','screen-end','screen-scene','screen-results','screen-shop']) $(s).hidden = s !== id; window.scrollTo(0,0); };
  /* ---------- Stage 1: Tale 1 plays as the Boa Room (boa-room.js + boa-3d.js + boa-audio.js) ---------- */
  let room = null, roomTarget = null, sceneFinishText = '';
  /* ---------- GAMIFICATION (revamp): the loop that makes the room a game ---------- */
  let game = null, lastTruths = 0, sawFace = false;
  function renderGame() { if (!game) return; const st = game.state;
    $('game-objectives').innerHTML = st.objectives.map(o => '<li class="' + (o.done ? 'done' : '') + '">' + (o.done ? '☑' : '☐') + ' ' + o.label + (o.note ? ' — ' + o.note : '') + '</li>').join('');
    $('meter-clean').style.width = st.clean + '%'; $('meter-nerve').style.width = st.nerve + '%';
    $('meter-attention').style.width = st.attention + '%'; $('meter-battery').style.width = st.battery + '%';
    $('meter-labels').textContent = 'Clean ' + st.clean + '% · Nerve ' + st.nerve + ' · Boa Attention ' + st.attention + ' · Light ' + st.battery + '%';
    const tb = $('game-tasks'); tb.innerHTML = '';
    for (const t of st.tasks) { const b = document.createElement('button'); b.className = 'task' + (t.complete ? ' done' : ''); b.dataset.task = t.id;
      b.innerHTML = '<strong>' + (t.complete ? '✓ ' : '') + t.label + '</strong><span>' + t.done + ' / ' + t.work + (t.zone === 'danger' ? ' · IN ITS REACH — its Attention rises' : '') + ' · tap or hold to work</span>';
      b.disabled = t.complete || !!st.over;
      let iv = null; const step = () => doWork(t.id);
      b.onclick = step;
      b.onpointerdown = () => { if (iv) return; iv = setInterval(step, 240); };
      b.onpointerup = b.onpointerleave = () => { clearInterval(iv); iv = null; };
      tb.appendChild(b); }
    const ub = $('game-items'); ub.innerHTML = '';
    for (const id of ['battery','coffee','sedative']) { const n = S.stock[id] || 0; if (!n) continue;
      const b = document.createElement('button'); b.className = 'gitem'; b.textContent = 'Use ' + id + ' (' + n + ')'; b.onclick = () => useItem(id); ub.appendChild(b); }
    if (window.TWK_BOA3D) window.TWK_BOA3D.apply({ state: { boaAdvance: st.attention >= 75 ? 2 : st.attention >= 50 ? 1 : 0 } });
  }
  function afterGame(events) { renderGame(); if (!game) return;
    if (events.includes('strike')) { sceneSay('The Boa — IT STRIKES', 'Too loud, too fast, too close — the great head comes off the coil like a dropped piano and your nerve pays for the lesson before your body can. HOLD STEADY when it is watching hardest. That is the dodge. That is the whole dodge.'); if (window.TWK_AUDIO) window.TWK_AUDIO.crunch(1); }
    if (events.includes('strike-dodged')) { sceneSay('Chestnut (inward)', 'It came — and you were stone. The strike spends itself on the chair leg and the room recalibrates around a man who did not run. Your nerve is singed. Your nerve is intact.'); }
    if (game.state.over === 'fled') endHouseEarly('fled');
    else if (room && room.climaxReady() && game.climaxReady()) $('scene-climax').hidden = false;
  }
  function doWork(id) { if (!game || game.state.over) return; const r = game.work(id); afterGame(r.events); }
  function useItem(id) { if (!game) return; const r = game.useItem(id, S.stock); if (r.events.includes('used-' + id)) { S.stock[id]--; save(); } afterGame(r.events); }
  function endHouseEarly(how) { if (!game) return; const r = how === 'fled' ? (game.snapshot().results || game.flee()) : game.leaveEarly();
    if (how === 'fled') S.fled++;
    S.money += r.pay; S.score += r.score; S.idx++; save();
    if (window.TWK_BOA3D) window.TWK_BOA3D.stop(); if (window.TWK_AUDIO) window.TWK_AUDIO.toneStop();
    showResults(r, how === 'fled' ? 'He breaks. The bucket drops, the door takes him, and the house keeps everything it was keeping — including, this time, the fee.' : 'He banks what the room will give up and leaves the rest to its owner. Partial clean. Partial pay. A working man knows when a house is done being worth it.');
  }
  function showResults(r, note) { S.phase = 'results'; hud();
    $('results-title').textContent = 'Tale 1 — ' + (r.how === 'fled' ? 'HOUSE FAILED: HE FLED' : r.how === 'left' ? 'LEFT EARLY' : 'HOUSE COMPLETE');
    $('results-grade').textContent = r.grade;
    $('results-body').innerHTML = (note ? '<p>' + note + '</p>' : '') + (sceneFinishText ? '<p>' + sceneFinishText + '</p>' : '')
      + '<p>Clean: <strong>' + r.clean + '%</strong> · Truths: <strong>' + r.truths + ' of 3</strong> · Nerve left: <strong>' + r.nerve + '</strong> · Times struck: <strong>' + r.struck + '</strong> · Actions: <strong>' + r.actions + '</strong></p>'
      + '<p>Cleanup fee paid: <strong>$' + r.pay + '</strong> (in-game only) · Score banked: <strong>' + r.score + '</strong> · Campaign score: <strong>' + S.score + '</strong> · Fees banked: <strong>$' + S.money + '</strong></p>';
    sceneFinishText = ''; show('screen-results'); }
  function renderShop() { const done = S.idx; const tb = $('shop-items'); tb.innerHTML = '';
    $('shop-money').textContent = 'Fees banked: $' + S.money + ' (in-game money — it buys gear, never anything real)';
    for (const it of window.TWK_GAME.SHOP) { const row = document.createElement('div'); row.className = 'shop-row';
      const owned = it.kind === 'tool' && S.tools[it.id]; const locked = it.unlock > done; const count = it.kind === 'consumable' ? (S.stock[it.id] || 0) : 0;
      row.innerHTML = '<div><strong>' + it.label + ' — $' + it.price + '</strong><p class="fine">' + it.blurb + '</p></div>';
      const b = document.createElement('button'); b.className = 'gitem';
      b.textContent = owned ? 'OWNED' : locked ? 'Unlocks after Tale ' + it.unlock : 'Buy' + (count ? ' (' + count + ' carried)' : '');
      b.disabled = owned || locked || S.money < it.price;
      b.onclick = () => { if (S.money < it.price) return; S.money -= it.price; if (it.kind === 'tool') S.tools[it.id] = true; else S.stock[it.id] = (S.stock[it.id] || 0) + 1; save(); hud(); renderShop(); };
      row.appendChild(b); tb.appendChild(row); }
    $('shop-loadout').textContent = 'Loadout — tools: ' + (Object.keys(S.tools).filter(k => S.tools[k]).join(', ') || 'bare hands') + ' · carried: battery ×' + (S.stock.battery || 0) + ', coffee ×' + (S.stock.coffee || 0) + ', sedative ×' + (S.stock.sedative || 0);
    show('screen-shop'); }
  function sceneSay(who, text) { $('scene-who').textContent = who; $('scene-text').textContent = text; }
  function renderTargets() { const box = $('scene-targets'); box.innerHTML = '';
    for (const t of window.BOA_ROOM.BOA_TARGETS) { const b = document.createElement('button'); b.className = 'target' + (roomTarget === t.id ? ' sel' : '');
      b.innerHTML = '<strong>' + t.label + '</strong><span>' + t.hint + '</span>'; b.onclick = () => selectTarget(t.id); box.appendChild(b); } }
  function renderActions() { const box = $('scene-actions'); box.innerHTML = ''; if (!room || !roomTarget) return;
    for (const o of room.optionsFor(roomTarget)) { const b = document.createElement('button'); b.className = 'action'; b.textContent = o.label;
      b.onclick = () => doAction(roomTarget, o.id); box.appendChild(b); } }
  function selectTarget(id) { roomTarget = id; renderTargets(); renderActions();
    if (window.TWK_BOA3D) window.TWK_BOA3D.apply({ walkTo: id });
    if (window.TWK_AUDIO) window.TWK_AUDIO.rustle(); }
  function doAction(target, action) { const res = room.act(target, action);
    sceneSay(res.who, res.text);
    if (game && !game.state.over) { const ev = [];
      if (target === 'bigmama' && action === 'examine' && !sawFace) { sawFace = true; ev.push(...game.onRoomEvent('face-reveal').events); }
      if (target === 'lamp' && action === 'skin') ev.push(...game.onRoomEvent('touch-kill').events);
      if (target === 'boa' && action === 'flinch') ev.push(...game.onRoomEvent('flinch').events);
      if (target === 'boa' && action === 'hold-steady') ev.push(...game.onRoomEvent('hold-steady').events);
      if (res.events.includes('replay-start')) setTimeout(() => { if (game && !game.state.over) afterGame(game.onRoomEvent('replay-strike').events); }, 3800);
      if (res.truths > lastTruths) { for (let i = lastTruths; i < res.truths; i++) ev.push(...game.onRoomEvent('truth').events); lastTruths = res.truths; }
      afterGame(ev); }
    if (window.TWK_AUDIO) { if (res.events.includes('sound-crunch-soft')) { window.TWK_AUDIO.crunch(0.5); window.TWK_AUDIO.spurt(); }
      if (res.cerebral >= 2) window.TWK_AUDIO.heartbeat(0.3); if (res.events.includes('boa-advance')) window.TWK_AUDIO.rustle(); }
    if (window.TWK_BOA3D) window.TWK_BOA3D.apply({ events: res.events, state: res.state, walkTo: target });
    $('scene-truths').textContent = 'Truths earned: ' + res.truths + ' of 3 · Clean: ' + (game ? game.state.clean : 0) + '%' + ((res.climax && game && game.climaxReady()) ? ' — documented AND cleaned. The room is done with you. Decide below.' : ' — the choice comes when the room is documented AND cleaned to 100%.');
    if (res.climax && game && game.climaxReady()) $('scene-climax').hidden = false;
    renderActions(); }
  function startScene() { S.phase = 'tale'; hud(); room = window.BOA_ROOM.createBoaRoom(); roomTarget = null; sceneFinishText = '';
    game = window.TWK_GAME ? window.TWK_GAME.createHouseGame(1, { tools: S.tools, baselineAttention: Math.min(40, keptWeight(S.kept.length)) }) : null;
    lastTruths = 0; sawFace = false; renderGame();
    $('scene-climax').hidden = true; $('scene-truths').textContent = 'Truths earned: 0 of 3 — work the room. The choice comes when the room is done with you.';
    sceneSay('The Room — Prospect Ave & 31st St', 'The flashlight finds her face first. Half of it. Then the coil in her chair, then the animal wearing it, then the rest of the room she fed a block from. Animal control has not come yet. Nobody is coming but you. Work the room, Chestnut. Everyone in it is waiting on something specific.');
    renderTargets(); renderActions(); show('screen-scene');
    if (window.TWK_AUDIO) { window.TWK_AUDIO.unlock(); window.TWK_AUDIO.toneStart(); }
    const cv = $('view3d'); let started = null;
    if (window.TWK_BOA3D) started = window.TWK_BOA3D.start(cv, id => selectTarget(id));
    if (!started) { let tries = 0; const iv = setInterval(() => { tries++;
      if (window.TWK_BOA3D && window.TWK_BOA3D.start(cv, id => selectTarget(id))) { clearInterval(iv); $('scene-3d-note').hidden = true; }
      else if (tries > 12) { clearInterval(iv); $('scene-3d-note').hidden = false; } }, 250); } }
  document.querySelectorAll('#scene-climax button').forEach(b => b.onclick = () => { if (!room) return;
    const fin = room.finish(b.dataset.schoice); sceneFinishText = fin.text;
    if (window.TWK_AUDIO) window.TWK_AUDIO.crunch(0.35);
    if (window.TWK_BOA3D) window.TWK_BOA3D.stop(); if (window.TWK_AUDIO) window.TWK_AUDIO.toneStop();
    if (game && !game.state.over) { const c = b.dataset.schoice; const e = EPISODES[0];
      if (c === 'keep') { S.kept.push(e.item); S.haunt = Math.min(100, S.haunt + 8); }
      if (c === 'destroy') S.haunt = Math.min(100, S.haunt + 2);
      sceneFinishText = fin.text + ' ' + e[c];
      const r = game.decide(); S.money += r.pay; S.score += r.score; S.idx++; save(); showResults(r, null); return; }
    choose(b.dataset.schoice); });
  $('btn-doorway').onclick = () => { if (game && !game.state.over) { const r = game.doorway(); sceneSay('The Doorway', 'He steps to the door and breathes like a man, not a worker. Behind him the room settles its coil. Nerve back. Attention down. The job is still there when he turns around — that is the cruelty and the mercy of doorways.'); afterGame(r.events); } };
  $('btn-leave').onclick = () => { if (game && !game.state.over) endHouseEarly('left'); };
  $('btn-flee').onclick = () => { if (game && !game.state.over) { game.flee(); endHouseEarly('fled'); } };
  $('btn-results-shop').onclick = () => renderShop();
  $('btn-results-next').onclick = () => { if (S.idx >= EPISODES.length) finale(); else tale(S.idx); };
  $('btn-shop-next').onclick = () => { if (S.idx >= EPISODES.length) finale(); else tale(S.idx); };
  /* ---------- warning gate: the first thing seen, an informed tap ---------- */
  $('btn-warning').onclick = () => { $('screen-warning').hidden = true; $('app').hidden = false;
    if (window.TWK_AUDIO) window.TWK_AUDIO.unlock(); window.scrollTo(0,0); };
  function hud(){ $('progress').textContent = 'Tale ' + Math.min(S.idx + (S.phase==='tale'?1:0), 13) + ' of 13'; $('haunt-label').textContent = 'Haunting: ' + S.haunt + '%';
    const ml = $('money-label'); if (ml) ml.textContent = 'Fees banked: $' + S.money + ' · Score: ' + S.score;
    $('haunt-fill').style.width = S.haunt + '%';
    $('bag-items').innerHTML = S.kept.length ? S.kept.map(k => '<span>' + k + '</span>').join('') : '<em>Empty. For now.</em>'; }
  function tale(i){ if (i === 0 && window.BOA_ROOM) { startScene(); return; } const e = EPISODES[i]; S.phase = 'tale'; hud();
    $('tale-kicker').textContent = 'TALE ' + e.n + ' OF 13 · ' + e.city.toUpperCase();
    $('tale-title').textContent = e.title; $('tale-street').textContent = '📍 ' + e.place;
    $('tale-body').innerHTML = e.body.map(p => '<p>' + p + '</p>').join('');
    $('thing-text').textContent = e.thing; $('chestnut-line').textContent = 'Chestnut: “' + e.line + '”'; show('screen-tale'); }
  function finale(){ S.phase = 'finale'; hud(); const names = S.kept.length ? S.kept.join(' · ') : 'nothing at all';
    $('tale-kicker').textContent = 'TALE 13 OF 13 · KANSAS CITY, MO'; $('tale-title').textContent = FINALE.title;
    $('tale-street').textContent = '📍 ' + FINALE.place;
    $('tale-body').innerHTML = '<p>' + FINALE.body + '</p><p>In your bag, brought home across two cities: <strong>' + names + '</strong>. Haunting: ' + S.haunt + '%.</p>';
    $('thing-text').textContent = 'Your own house. Your own table. Everything you kept, waiting in the warm.';
    $('chestnut-line').textContent = "Chestnut: “A man is the sum of what he couldn't leave behind.”"; show('screen-tale'); }
  function choose(c){ if (S.phase === 'finale') { const e = endingFor(S.kept.length, c, { fled: S.fled, score: S.score }); S.done = true; save();
      $('end-title').textContent = e.title; $('end-body').innerHTML = '<p>' + e.body + '</p>';
      $('end-stats').textContent = 'Kept: ' + S.kept.length + ' of 12 · Haunting: ' + S.haunt + '% · Ending: ' + e.id; show('screen-end'); return; }
    const e = EPISODES[S.idx];
    if (c === 'keep') { S.kept.push(e.item); S.haunt = Math.min(100, S.haunt + 8); }
    if (c === 'destroy') S.haunt = Math.min(100, S.haunt + 2);
    $('outcome-title').textContent = e.title + ' — ' + (c === 'keep' ? 'You kept it.' : c === 'leave' ? 'You left it.' : 'You destroyed it.');
    $('outcome-body').innerHTML = (sceneFinishText ? '<p>' + sceneFinishText + '</p>' : '') + '<p>' + e[c] + '</p>'; sceneFinishText = '';
    $('outcome-haunt').textContent = c === 'keep' ? 'It goes in the bag. The bag goes home. Haunting: ' + S.haunt + '%' : 'The bag stays ' + (c === 'leave' ? 'lighter' : 'lighter — mostly') + '. Haunting: ' + S.haunt + '%';
    S.idx++; save(); hud(); show('screen-outcome'); }
  document.querySelectorAll('#choices button').forEach(b => b.onclick = () => choose(b.dataset.choice));
  $('btn-next').onclick = () => { if (S.idx >= EPISODES.length) finale(); else tale(S.idx); };
  $('btn-start').onclick = () => { S = { idx:0, kept:[], haunt:0, done:false, money:50, score:0, fled:0, tools:{}, stock:{ battery:0, coffee:0, sedative:0 } }; save(); tale(0); };
  $('btn-resume').onclick = () => { if (S.done) { $('btn-again').click(); } else if (S.idx >= EPISODES.length) finale(); else tale(S.idx || 0); };
  $('btn-reset').onclick = () => { S = { idx:0, kept:[], haunt:0, done:false }; save(); tale(0); };
  $('btn-again').onclick = () => { try { localStorage.removeItem('twk-save'); } catch(e){} S = { idx:0, kept:[], haunt:0, done:false, money:50, score:0, fled:0, tools:{}, stock:{ battery:0, coffee:0, sedative:0 } }; tale(0); };
  hud();
  /* ---------- headless autotest hook (?autotest=1 plays Tale 1 AS A GAME to results+shop; ?autotest=flee breaks and runs) ---------- */
  if (new URLSearchParams(location.search).has('autotest')) {
    const mode = new URLSearchParams(location.search).get('autotest');
    const log = document.createElement('div'); log.id = 'autotest-log'; document.body.appendChild(log);
    const step = (name, fn, delay) => setTimeout(() => { try { fn(); log.textContent += '|' + name + ':OK'; } catch (e) { log.textContent += '|' + name + ':FAIL:' + e.message; } }, delay);
    step('warning', () => { if ($('screen-warning').hidden) throw Error('warning not first'); $('btn-warning').click(); if ($('screen-intro').hidden) throw Error('intro not shown'); }, 300);
    step('start', () => $('btn-start').click(), 700);
    step('scene', () => { if ($('screen-scene').hidden) throw Error('scene not shown'); if (!document.querySelectorAll('#scene-targets button').length) throw Error('no targets'); }, 1100);
    if (mode === 'flee') {
      step('game-hud', () => { if ($('game-panel').hidden) throw Error('no game panel'); if (!document.querySelectorAll('#game-objectives li').length) throw Error('no objectives'); if (!document.querySelectorAll('#game-tasks button').length) throw Error('no tasks'); }, 1400);
      step('work', () => { const b = document.querySelector('[data-task="pool"]'); b.click(); b.click(); if ($('meter-clean').style.width === '0%') throw Error('clean meter did not move'); }, 1800);
      step('nerve-hit', () => doAction('bigmama', 'examine'), 2200);
      step('flee', () => $('btn-flee').click(), 2600);
      step('results', () => { if ($('screen-results').hidden) throw Error('no results'); if ($('results-grade').textContent !== 'Fled') throw Error('grade not Fled: ' + $('results-grade').textContent); log.textContent += '|AUTOTEST-DONE'; document.title = 'AUTOTEST-DONE'; }, 3100);
    } else if (mode !== 'scene') {
      step('ledger', () => doAction('ledger', 'read-last'), 1500);
      step('night', () => doAction('bigmama', 'ask-night'), 1900);
      step('steady', () => doAction('boa', 'hold-steady'), 2300);
      step('game-hud', () => { if (!document.querySelectorAll('#game-objectives li').length) throw Error('no objectives'); if (!document.querySelectorAll('#game-tasks button').length) throw Error('no tasks'); }, 2600);
      step('clean', () => { for (const id of ['pool','chair','walls','floor','remains']) { const b = document.querySelector('[data-task="' + id + '"]'); let g = 0; while (!b.classList.contains('done') && g++ < 30) b.click(); } if ($('meter-clean').style.width !== '100%') throw Error('clean not 100%: ' + $('meter-clean').style.width); }, 3000);
      step('climax-ready', () => { if ($('scene-climax').hidden) throw Error('climax locked'); }, 3400);
      step('keep', () => document.querySelector('#scene-climax button[data-schoice="keep"]').click(), 3800);
      step('results', () => { if ($('screen-results').hidden) throw Error('no results'); const g = $('results-grade').textContent; if (!/^[SABCD]$/.test(g)) throw Error('no grade: ' + g); if (!/Shed Skin/.test($('bag-items').textContent)) throw Error('bag missing skin'); if (!/fee paid: \$/.test($('results-body').textContent)) throw Error('no pay line'); }, 4300);
      step('shop', () => { $('btn-results-shop').click(); if ($('screen-shop').hidden) throw Error('no shop'); if (!document.querySelectorAll('.shop-row').length) throw Error('no shop rows'); }, 4800);
      step('buy', () => { const rows = [...document.querySelectorAll('.shop-row')]; const r = rows.find(x => /Battery Pack/.test(x.textContent)); const b = r.querySelector('button'); if (!b.disabled) b.click(); }, 5300);
      step('next', () => $('btn-shop-next').click(), 5800);
      step('tale2', () => { if ($('screen-tale').hidden || !/Eight Legs/.test($('tale-title').textContent)) throw Error('tale 2 not reached intact'); log.textContent += '|AUTOTEST-DONE'; document.title = 'AUTOTEST-DONE'; }, 6300);
    } else { step('scene-shot', () => { log.textContent += '|AUTOTEST-SCENE'; document.title = 'AUTOTEST-SCENE'; }, 3200); }
  }
}
if (typeof module !== 'undefined') module.exports = { EPISODES, FINALE, endingFor, SENTIENCE, keptWeight };
