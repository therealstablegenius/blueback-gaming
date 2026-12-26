'use strict';
/* THE THINGS WE KEEP — Stage 2 scene system: TALE 2, EIGHT LEGS ON PROSPECT, as a room you play.
   Deep character play against ONE DISTRIBUTED SENTIENT MIND: hundreds of tarantulas,
   one intelligence. It perceives through the web — vibration is its sight, so what
   the player TOUCHES in this room, the colony FEELS — it signals by drumming on
   silk and by moving as one body, and it remembers stillness and violence alike.
   The dead man was DIGESTED BY SPIDERS (Howard's spec, DAMAGE_MODEL tale 2):
   liquefied from the inside and drained — a collapsed, hollow husk, skin intact,
   the face an unmarked mask over nothing. NOT mauled. NOT the boa's pattern.
   This module is pure logic (no DOM, no THREE) so the harness can play the whole
   scene start-to-climax without a browser. The 3D layer (spider-3d.js) renders
   this state; spider-audio.js carries its voice: strum, drum, wet, skitter.
   All people and events are fictional. The street is real (see LOCATIONS.md). */

const SPIDER_TARGETS = [
  { id: 'husk', label: 'The Breeder — Vance, in his chair', hint: 'He is gone the way a drained cup is gone. The shape stayed. He didn\'t.' },
  { id: 'colony', label: 'The Colony — one mind, hundreds of bodies', hint: 'It feels the room through the web. Everything you touch, it knows.' },
  { id: 'chestnut', label: 'Chestnut — look inward', hint: 'The cleanup man checks his own skin like a room with too many doors.' },
  { id: 'notebook', label: 'The Breeding Record — his notebook', hint: 'It stops being about spiders around page forty. Everybody in this work has a page forty.' },
  { id: 'nursery', label: 'The Nursery — joists, sacs, the warm one', hint: 'Egg sacs like gray fruit overhead. One of them is keeping time with somebody.' },
  { id: 'walls', label: 'The Walls — two hundred enclosures', hint: 'Most lids were lifted from inside. Count them. Then ask what counting proves.' }
];

/* Tale 2's row of the damage model (boa-room.js DAMAGE_MODEL[1]) — the spiders'
   specific work. liveEvent: aftermath. He arrives too late for the man. The
   colony, however, is entirely, presently awake. */
const SPIDER_ROOM_STATE = {
  tale: 2, title: 'Eight Legs on Prospect', creature: 'tarantulas, a colony (hundreds)', liveEvent: 'aftermath',
  severity: 2, blood: 2, cerebral: 2, sound: 2,
  victim: 'the breeder (Vance), M',
  face: 'unmarked from outside — the digestion was internal; the face is a mask over nothing',
  body: 'DIGESTED BY SPIDERS: liquefied from the inside and drained — a collapsed, hollow husk, skin intact, spiders still on it and in it, webbing at every opening',
  sentience: { perceives: 'vibration through web; a colony is one distributed mind', signals: 'drumming on silk; every enclosure lid lifting at once', wants: 'warmth, stillness, and to finish what was started in the walls' }
};

function createSpiderRoom() {
  const S = {
    asked: {},          // questions put to the husk's memory: key -> true
    touched: {},        // things handled
    webTouches: 0,      // times the player put vibration into the web
    jerks: 0,           // times the player moved fast / brushed them off (the flinch of this house)
    still: 0,           // times the player held still and let it read him
    truths: { digestion: false, notebook: false, colony: false },
    cerebral: 0,        // 0..3 — what the room is doing to Chestnut's head
    colonyAdvance: 0,   // 0 in the walls, 1 aware, 2 descending, 3 on the floor, coming
    drummedBack: false, // the colony has answered him in rhythm
    finished: null
  };
  const truthsFound = () => ['digestion', 'notebook', 'colony'].filter(k => S.truths[k]).length;
  function escalate(to, events) { if (to > S.cerebral) { S.cerebral = to; events.push('cerebral-' + to); } }
  function out(who, text, events) {
    if (truthsFound() >= 1) escalate(1, events || (events = []));
    if (truthsFound() >= 2) escalate(2, events);
    if (truthsFound() >= 3) escalate(3, events);
    return { who, text, events: events || [], truths: truthsFound(), cerebral: S.cerebral, climax: climaxReady(), state: snapshot() };
  }
  function snapshot() { return JSON.parse(JSON.stringify({ ...S, asked: { ...S.asked }, touched: { ...S.touched }, truths: { ...S.truths } })); }
  function climaxReady() { return truthsFound() >= 3 && !S.finished; }

  function optionsFor(target) {
    if (S.finished) return [];
    switch (target) {
      case 'husk': return [
        { id: 'examine', label: 'Examine him — look at what they did' },
        { id: 'ask-nursery', label: 'Ask him about the nursery' },
        { id: 'ask-neighbors', label: 'Ask him about the neighbors in the book' },
        { id: 'ask-last', label: 'Ask him about the last entry' },
        { id: 'ask-why-me', label: 'Ask him why the back door was left for you' }];
      case 'colony': return [
        { id: 'touch-web', label: 'Touch the web — one strand, gentle' },
        { id: 'hold-still', label: 'Hold completely still and let it read you' },
        { id: 'jerk-back', label: 'Move fast — brush them off you' },
        { id: 'speak', label: 'Speak to it, low — all of it, at once' }];
      case 'chestnut': return [
        { id: 'pulse', label: 'Check your own pulse' },
        { id: 'look-skin', label: 'Look at your own arms' },
        { id: 'say-name', label: 'Say his name out loud, to make it a job again' }];
      case 'notebook': return [
        { id: 'read-breeding', label: 'Read the breeding pages' },
        { id: 'read-late', label: 'Read where it stops being about spiders' }];
      case 'nursery': return [
        { id: 'examine-sacs', label: 'Examine the egg sacs in the joists' },
        { id: 'touch-lid', label: 'Lift one nursery lid' },
        { id: 'warm-sac', label: 'Look at the warm sac — the one keeping time' }];
      case 'walls': return [
        { id: 'count-lids', label: 'Count the enclosures, and the open lids' },
        { id: 'listen', label: 'Put your ear to the wall' }];
      default: return [];
    }
  }

  function act(target, action) {
    if (S.finished) return out('The Room', 'It is done. What was decided in this room stays decided — in every wall of it.', []);
    const ev = [];
    /* ---------------- THE HUSK — the room remembers him; the colony keeps him ---------------- */
    if (target === 'husk') {
      if (action === 'examine') { S.touched.body = true; ev.push('focus-face', 'sound-wet');
        if (!S.truths.digestion) { S.truths.digestion = true;
          return out('The Breeder — what the spiders did',
            'You make yourself look, because looking is the job, and the looking lies to you for a full minute. His face is fine. That is the obscenity of this house: his face is fine — eyes closed, mouth gentle, a mask any undertaker would charge extra for. It is the rest the flashlight keeps failing to believe. The chair holds a shape the way a coat holds a shape on a hook. Press two fingers to the forearm and it gives like a wineskin — because that is the correct noun now. The venom went in at the soft places over nights he slept through, the way you sleep through weather, and the inside of him was liquefied in place, organ by organ, patient as soup, and the colony drank him through the same small doors it entered by. What sits in this chair is the packaging. Skin, hair, the good shirt. Everything he was is distributed now, in hundreds of small bodies, all over this room, still warm from him. TRUTH EARNED: how he died — from the inside, by sips, in his sleep, over days.', ev); }
        return out('The Breeder — what the spiders did',
          'Again, slower, the professional pass. The openings are webbed — ears, nostrils, the corners of the mouth — fine silk stoppers in every door of him, the colony\'s housekeeping. At his collar, movement: not on him. In him. The surface of the husk ripples once, gently, the way a pond answers a stone in another county. They are still in residence. You write nothing down. Some findings a man carries in the part of the notebook he keeps behind his eyes.', ev); }
      S.asked[action] = true;
      if (action === 'ask-nursery') return out('The Breeder (the room, remembering)',
        '“They weren\'t livestock, Morris.” The voice comes out of the walls in this house, plural at the edges. “Livestock you sell. These I was raising the way you raise a congregation. Every sac a sermon. Every molt a testimony.” A dry papery sound, everywhere, like pages. “You\'re standing in the nursery, son. Mind the children. They mind you.”', ev);
      if (action === 'ask-neighbors') return out('The Breeder (the room, remembering)',
        S.truths.notebook
          ? '“You read the late pages, then.” Flat, the way Big Mama\'s voice went flat in the other house — the dead go honest in the same register, you are learning. “Schedules ain\'t spying. Schedules is husbandry. You don\'t feed a colony on crickets alone — a colony eats pattern. Who\'s out. Who\'s asleep. Who\'s warm and alone with the windows up. I was just the first course I ever served them that I loved.”'
          : '“Ask the book, Morris.” The walls again, patient as landlords. “I kept better records of my neighbors than I ever kept of myself. It\'s all wrote down. The colony can\'t read. But it remembers being read to.”', ev);
      if (action === 'ask-last') return out('The Breeder (the room, remembering)',
        S.truths.notebook
          ? '“The last entry ain\'t a confession. It\'s an invitation with a date on it.” The husk does not move. Things inside it do. “I knew what was finishing in me. A man can feel himself being — ” the voice searches, almost shy, “ — decanted. I left the door because a colony that eats its keeper and finds no next keeper turns on the walls, the pipes, the whole street. I chose you the way she chose you, Morris. Out of the whole phone book of the living: the man who comes anyway.”'
          : '“Men always want the last page first.” A papery amusement, from everywhere. “Read the book in order, Morris. The colony insists. It\'s a creature of sequence.”', ev);
      if (action === 'ask-why-me') return out('The Breeder (the room, remembering)',
        S.truths.notebook
          ? '“Because you clean what the city steps over.” The voice is nearly kind, which is worse. “Because you don\'t steal, and you don\'t gossip, and you don\'t run. The colony needed a witness with steady hands, and I needed — ” a pause with legs in it, “ — I needed somebody to find the packaging and understand it wasn\'t the man. The man is the room now, Morris. You\'re talking to the distribution.”'
          : '“You in a hurry to be chosen, son?” The same question Big Mama asked, in another mouth, in another house, and the cold that walks up your back has nothing to do with spiders. “Read my book first. Then ask the room again.”', ev);
    }
    /* ---------------- THE COLONY — one mind; vibration is its eyes ---------------- */
    if (target === 'colony') {
      if (action === 'touch-web') { S.webTouches++; S.touched.web = true; S.colonyAdvance = Math.max(S.colonyAdvance, 1); ev.push('web-ripple', 'sound-strum');
        return out('The Colony', S.webTouches >= 2
          ? 'Again — and this time you feel the answer arrive from four directions at once, a shiver in the strand that is also a shiver in the joists, the walls, the chair. Your touch is news and the news travels at the speed of silk. Bodies reposition without a single one of them hurrying. A mind does not hurry. A mind simply becomes aware, in more places, of the same warm fact: you, still here, still touching its eyes.'
          : 'One strand, two fingers, gentle as a man checking a sleeping child\'s breath — and the whole room inhales. Not a metaphor: every visible spider stills at the same instant, the way a crowd stills, the way one animal stills. The strand sings against your fingertip, a note too fine to hear with the ear you were issued. You have just introduced yourself in the only language this house reads. It knows your weight now. It knows your tempo. It is deciding what a man is.', ev); }
      if (action === 'hold-still') { S.still++;
        if (S.webTouches > 0 && !S.truths.colony) { S.truths.colony = true; S.drummedBack = true; ev.push('drum-signal', 'sound-drum', 'colony-view');
          return out('The Colony — it answers',
            'You go still the way prey goes still, and then — discipline — the way a guest goes still. A minute. Two. Your own heartbeat becomes the loudest furniture in the room. And then, through the floor, through the strand still resting against your wrist, it drums back: not random, not threat — a pattern, tapped on silk by a hundred small drummers sharing one intention. Tap. Tap-tap. Pause. Tap. It is your own pulse, returned to you, slowed down to colony time. It learned it through the web while you were touching things. It is showing you that it can keep what it learns. TRUTH EARNED: this is not hundreds of animals. It is one mind, distributed — and it has been reading you since the door.', ev); }
        return out('The Colony', S.webTouches > 0
          ? 'Still again. The drumming does not repeat — a mind does not repeat itself for emphasis — but the room\'s temperature of attention changes, the way a congregation settles when the sermon turns out to be for them. Somewhere above you, in the joists, sacs sway in a breeze that has not been invented yet.'
          : 'You hold still in a room you have not touched, and the colony approves the way deep water approves of nothing. It is waiting for data. Stillness without contact is just a man standing in the dark, and it has eaten better mysteries than that. Touch its world, Morris. Then be still in it.', ev); }
      if (action === 'jerk-back') { S.jerks++; S.colonyAdvance = Math.min(3, S.colonyAdvance + 1); ev.push('colony-surge', 'sound-skitter');
        return out('The Colony', S.jerks >= 2
          ? 'Fast again — a body on your sleeve, your hand a fist before your mind votes — and the room answers violence with weather. They come down the walls in a single coordinated pour, not at you, around you, a living margin closing on the page. It is not attacking. Learn this, because it matters at the end: it is relocating the part of itself that you keep frightening, the way you would move a child from a stove. You are the stove, Morris. Your fear is a heat it manages.'
          : 'You jerk — something walked across your knuckle with intent — and the skitter that answers is everywhere at once, walls, ceiling, the chair\'s underside, a sound like rain remembering a roof. One mind, startled in a hundred places, settling in one motion. It files the movement. Fast is a word in your language it now knows how to read.', ev); }
      if (action === 'speak') { S.asked.speak = true; ev.push('sound-strum-soft');
        return out('The Colony',
          S.truths.colony
            ? 'You speak low — your name, his name, the street outside — and the drumming under the floor changes key, the way a choir changes when the song turns out to be about them. It cannot understand a word. It understands everything else: breath, tempo, the vibration of a man talking to a room instead of about it. When you stop, the silence it gives back is not empty. It is occupied.'
            : S.webTouches > 0
              ? 'You talk to it the way you talked to the snake in the other house — low, nonsense mostly, a man narrating himself so the room can take his measure. Along the strand your voice arrives as weather: pressure, rhythm, warmth. Bodies orient, all of them, the way sunflowers are said to orient. It has not decided about you. It is visibly, plurally, deciding.'
              : 'You speak into a room you haven\'t touched yet, and your voice comes back off the enclosures like it was mailed to the wrong address. It doesn\'t read sound, Morris. It reads contact. Words are just the envelope. Put your hand on its world first — then talk.', ev); }
    }
    /* ---------------- CHESTNUT — the cerebral layer, one step worse ---------------- */
    if (target === 'chestnut') {
      if (action === 'pulse') { ev.push('sac-pulse');
        return out('Chestnut (inward)',
          S.truths.colony
            ? 'Pulse: yours, and under it — you would swear, and swearing is all you have — a second rhythm keeping time at half speed, the way the colony returned it to you. “A man is a drum other things learn,” Chestnut says to the empty room. “Question is who taught who, just now.”'
            : 'Pulse: steady, mostly, and then not — because overhead, in the joists, one of the gray sacs is pulsing. Slowly. In time with the heart in your wrist. Or your heart, God help you, is matching it. “What people leave behind reveals who they were,” he says, like a man checking a level that keeps moving. “So what\'s it leaving in me?”', ev); }
      if (action === 'look-skin') { if (S.cerebral >= 2) ev.push('husk-breathes');
        return out('Chestnut (inward)', S.cerebral >= 2
          ? 'Your forearms have gone gooseflesh in a pattern — fine, regular, almost woven — and as you watch, the pattern seems to continue past your sleeves, across the backs of your hands, in strands too thin to swear to in court. And in the chair, at the edge of your sight, the husk\'s chest rises. Once. Gently. The way a sleeping man\'s does. There is nothing in there to breathe with, Morris. There are only residents, moving in their sleep, all at once — and a body remembering, in its packaging, the shape of breath.'
          : 'Nothing on your arms. You check twice, which is once more than a man who believed the first check. The skin of this house is fine and everywhere and it has gotten into your attention the way it got into him: through the small doors, while you were looking at the big ones.', ev); }
      if (action === 'say-name') return out('Chestnut (inward)',
        S.truths.notebook
          ? '“Vance,” he says, and the drumming under the floor — you feel it in your shoes — falters for half a beat, the way a heart does at a name in a crowd. It knows his name the way it knows yours now: as a rhythm it once kept. “All right,” Chestnut says. “All right. Let\'s finish your house, Vance. All of it. Every room of you.”'
          : '“Vance,” he says to the chair, because a job goes better with a name on it, and the notebook\'s cover gave him that much. From the walls, unhurried, comes the small dry sound of a hundred bodies rearranging — attention, in the only grammar they share.', ev);
    }
    /* ---------------- THE BREEDING RECORD ---------------- */
    if (target === 'notebook') {
      if (action === 'read-breeding') { S.touched.notebook = true;
        return out('The Breeding Record', 'Molts, matings, feedings — forty pages of beautiful, lunatic husbandry. Species in Latin, tempers in plain speech: “Agatha — shy, drums when content.” “The Choir (enclosure 9) — sing at dusk, do not separate.” He named them. Hundreds of them, he named, and the naming is careful, and the care is the worst exhibit in the room, because a man does not name what he does not love, and love, in a breeder\'s hands, is just appetite with a record book.', ev); }
      if (action === 'read-late') { S.touched.notebook = true;
        if (!S.truths.notebook) { S.truths.notebook = true; ev.push('sound-skitter');
          return out('The Breeding Record', 'Around page forty the book changes its mind about what it is. The entries stop being spiders and start being the street: “Mrs. D. — out 6, home 11, windows up.” “Corner house — boy sleeps porch, warm.” Schedules. Sleeping hours. A feeding chart with the whole block on it. And the last entry, in the big hand of a man being finished: “They are ready for a bigger room. So am I. When it is done, leave the back door for MORRIS, C. — cleanup. He comes anyway. Let him come into a house that is expecting him.” TRUTH EARNED: he was feeding them the neighborhood — and at the end, he served them himself, on purpose, and left you the door.', ev); }
        return out('The Breeding Record', '“He comes anyway. Let him come into a house that is expecting him.” You have been expected in two houses now, by two different dead, in two different hands. You are developing an opinion about being expected, and the opinion is this: it is not a compliment. It is a course, on a menu, arriving in order.', ev); }
    }
    /* ---------------- THE NURSERY ---------------- */
    if (target === 'nursery') {
      if (action === 'examine-sacs') { S.touched.sacs = true; ev.push('sac-pulse');
        return out('The Nursery', 'The joists are orchard-heavy with them: sacs like gray fruit, dozens, each one a room with a hundred tenants not yet born into the argument. The silk is warm — body-warm, house-warm, the accumulated weather of a colony thinking. Under your flashlight the sacs sway, all of them, very slightly, in the same direction, like a field deciding about wind. A field does not decide, Morris. A field is decided about. Keep your grammar straight; the room is listening to it fail.', ev); }
      if (action === 'touch-lid') { S.touched.nurseryLid = true; S.webTouches++; S.colonyAdvance = Math.max(S.colonyAdvance, 1); ev.push('web-ripple', 'sound-strum');
        return out('The Nursery', 'The lid comes up easy — they all do; they were lifted from inside, long ago, and never truly closed again. Under it: not a sac. A molt. Then another. A nursery of empties, skins of the young standing in their rooms like children called downstairs. The colony keeps its outgrown selves the way Big Mama kept a skin on a door. You are noticing a pattern in what this street keeps, and the pattern is noticing you back.', ev); }
      if (action === 'warm-sac') { S.touched.warmSac = true; ev.push('sac-pulse', 'sound-drum-soft');
        return out('The Warm Sac', 'One sac hangs lower than the others, at the height of a man\'s heart if the man were standing where you are — and it is warm as a fresh biscuit, and it pulses. Slowly. In time with your own heart. Or — the room has made this suggestion twice now, and a suggestion twice is a curriculum — your heart is keeping time with it. This is the thing the choice will be about, when the room is done with you: not the husk, not the book. The unborn argument, keeping time. It has never seen you. It knows your tempo by heart. Literally. It learned it the way the colony learns everything: through the floor, through the web, through him.', ev); }
    }
    /* ---------------- THE WALLS ---------------- */
    if (target === 'walls') {
      if (action === 'count-lids') { S.touched.walls = true;
        return out('The Walls', 'Two hundred enclosures, give or take a man\'s nerve. Open lids: all of them, near enough — some raised an inch, some folded back like the covers of read books. Whatever census this house once kept, the count is different now, and the difference is loose in the joists, the pipes, the chair. You stop counting at one hundred and forty, not because the number failed you. Because the counting started to feel like being counted.', ev); }
      if (action === 'listen') { S.touched.walls = true; ev.push('sound-drum-soft');
        return out('The Walls', 'You put your ear to the wall the way you\'d listen at a sickroom door, and the wall — the wall listens back. That is not poetry, that is plumbing of another kind: vibration runs both ways in a webbed house, and your heartbeat just arrived in the walls like a new tenant. Under it, faint, the drumming: not at you. Through you. The house is using your skull as a room with good acoustics, and something in it is practicing.', ev); }
    }
    return out('The Room', 'Nothing answers that — yet. Work the room. Everyone in it is waiting on something specific, and most of them are waiting in the walls.', ev);
  }

  /* The climax: the warm sac, colored by everything the colony remembers. */
  function finish(choice) {
    S.finished = choice;
    const base = { keep: 'You take the warm sac down gentle as a lantern and cradle it like the unborn thing it is.',
      leave: 'You leave the warm sac hanging at the height of a man\'s heart and close the duplex like an eyelid.',
      destroy: 'You crush and burn the sac under a paint can lid, and the sound it makes is small and, God help you, disappointed.' }[choice] || '';
    const memory = S.jerks >= 2
      ? ' All the way down the stairs and out to the truck, the vibration of your leaving travels ahead of you — through railings, pipes, the street\'s own bones — and you understand the colony is not following you. It does not have to. It knows your tempo now, and tempo, to a mind made of web, is an address.'
      : (S.still > 0 && S.webTouches > 0)
        ? ' Behind you the drumming slows, deliberate, almost gentle — the rhythm it returned to you, kept at colony time, like a thing set on a shelf to cool. It read you and it let the door close. Some verdicts are mercies. Some mercies are just a longer strand.'
        : ' Behind you, the room keeps its own counsel in a hundred bodies, the way it kept his.';
    return { who: 'Chestnut (inward)', text: base + memory, events: ['climax-' + choice], state: snapshot() };
  }

  return { targets: SPIDER_TARGETS, optionsFor, act, finish, climaxReady, snapshot, truthsFound };
}

if (typeof window !== 'undefined') window.SPIDER_ROOM = { createSpiderRoom, SPIDER_TARGETS, SPIDER_ROOM_STATE };
if (typeof module !== 'undefined') module.exports = { createSpiderRoom, SPIDER_TARGETS, SPIDER_ROOM_STATE };
