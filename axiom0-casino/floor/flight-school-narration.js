// ===== FLIGHT SCHOOL — narration player (STAGED — do not wire until the Release Cue step) =====
// Recorded narration for the Flight School lesson loop in KC-3D.
// Ziggy voice avocado_v2:vdc_12430, MP3 mono 64 kbps.
// Wiring: copy clips/ to the serve root as narration/flight-school/ (or set NARR_BASE),
// place this file beside the flight-school floor module and import {playNarration, stopNarration}.
// playNarration(idOrText) resolves by line id AND by exact text; returns false when no clip matches.
const NARR_BASE = 'narration/flight-school/';
const NARRATION = { /* id -> clip filename, from narration-manifest.json */
  "fs-welcome": "fs-welcome.mp3",
  "fs-choose": "fs-choose.mp3",
  "fs-meet-kcmo": "fs-meet-kcmo.mp3",
  "fs-meet-stl": "fs-meet-stl.mp3",
  "fs-meet-chicago": "fs-meet-chicago.mp3",
  "fs-meet-okc": "fs-meet-okc.mp3",
  "fs-teach-prop": "fs-teach-prop.mp3",
  "fs-teach-prop-short": "fs-teach-prop-short.mp3",
  "fs-teach-cowl": "fs-teach-cowl.mp3",
  "fs-teach-cowl-short": "fs-teach-cowl-short.mp3",
  "fs-teach-wing-l": "fs-teach-wing-l.mp3",
  "fs-teach-wing-l-short": "fs-teach-wing-l-short.mp3",
  "fs-teach-tire": "fs-teach-tire.mp3",
  "fs-teach-tire-short": "fs-teach-tire-short.mp3",
  "fs-teach-sump": "fs-teach-sump.mp3",
  "fs-teach-sump-short": "fs-teach-sump-short.mp3",
  "fs-teach-tail": "fs-teach-tail.mp3",
  "fs-teach-tail-short": "fs-teach-tail-short.mp3",
  "fs-teach-runup-mags": "fs-teach-runup-mags.mp3",
  "fs-teach-runup-mags-short": "fs-teach-runup-mags-short.mp3",
  "fs-teach-controls-free": "fs-teach-controls-free.mp3",
  "fs-teach-controls-free-short": "fs-teach-controls-free-short.mp3",
  "fs-takeoff": "fs-takeoff.mp3",
  "fs-landing": "fs-landing.mp3",
  "fs-signoff": "fs-signoff.mp3",
  "fs-send": "fs-send.mp3",
};
const NARR_BY_TEXT = { /* exact line text -> id */
  "Welcome to the school hangar. Take a moment to settle in, meet your instructor, and walk the aircraft together before the lesson day begins.": "fs-welcome",
  "Choose the instructor you would like to learn with. Each instructor tells the lesson in their own way, but the standard you are graded to stays the same.": "fs-choose",
  "You must be my student. I\u2019m Della Ward \u2014 I\u2019ll be the voice in your ear and the hands that stay close. Every rule I teach you has a story, and I tell them all, because a rule with a story sticks.": "fs-meet-kcmo",
  "Ray Okafor. We go at your pace here \u2014 there is no clock on learning, only a standard, and we\u2019ll reach it together, one honest item at a time.": "fs-meet-stl",
  "Kowalski. We walk, we check, we fly. Short words, long standards. Keep up and you\u2019ll be fine.": "fs-meet-chicago",
  "Sam Delgado, Oklahoma City. Glad you\u2019re here. We\u2019ll do this properly and kindly \u2014 ask me anything, twice if you need to.": "fs-meet-okc",
  "A propeller lives a harder life than any other part on her \u2014 every blade takes the full pull of the engine, thousands of times a minute, and a stone nick is a crack with a head start. Old hands run a palm along the blade the way you\u2019d read a letter from a friend: slowly, feeling for the one word that\u2019s wrong. The rule exists because a blade that lets go does not give warnings on the day \u2014 it gives them here, on the ground, to hands that bother to look.": "fs-teach-prop",
  "Prop: smooth arc, no nicks, spinner tight. A nick is a crack with a head start.": "fs-teach-prop-short",
  "Birds love a warm engine the way we love a porch, and they build fast \u2014 a nest against the baffling can choke her cooling or worse, and it has grounded more aeroplanes than any mechanical failure you\u2019ll ever meet. But the cowl opens for a bigger reason: everything that can kill an engine whispers before it shouts. A chafed hose, a weeping fitting, a loose clamp \u2014 on the ground they\u2019re a story you get to finish. In the air they finish it themselves.": "fs-teach-cowl",
  "Cowl open. Nests, chafing, weeps \u2014 on the ground they\u2019re stories. In the air they\u2019re endings.": "fs-teach-cowl-short",
  "Control surfaces are a promise the aeroplane makes to your hands, and this is where you check she can keep it. Hinges wear a hair at a time; a pin backs out a hair at a time; fabric and skin tell you with a wrinkle or a stain before they tell you with a failure. Pilots who walk the wing slowly are not being fussy \u2014 they are reading the only honest document on the field.": "fs-teach-wing-l",
  "Wing: surfaces free, hinges honest. Read the wing like a document.": "fs-teach-wing-l-short",
  "Your thumb tells you more than the gauge sometimes \u2014 a soft tire doesn\u2019t announce itself in the cockpit; it announces itself at sixty knots, pulling her sideways on the roll, when your hands are busiest and the runway is narrowest. More than one good pilot has been embarrassed by a tire that was only a little soft and a crosswind that was only a little strong. Crouch. It takes four seconds. The rule is four seconds long because the lesson was expensive.": "fs-teach-tire",
  "Tire: thumb it. Soft shows at sixty knots, not in the cockpit.": "fs-teach-tire-short",
  "Water is heavier than fuel and patient as sin \u2014 it settles to the lowest point and waits, and the lowest point is exactly where the engine drinks. Aeroplanes sit out in the rain; tanks breathe with the weather; a cap seal ages. So we drain the sump and hold the cup to the light, because water in the sample on the ground is a story \u2014 and water in the fuel line at three hundred feet is a silence. Every pilot who ever landed in a field they didn\u2019t choose wishes they\u2019d looked at the cup one more time.": "fs-teach-sump",
  "Sump: drain, read the cup in the light. Water waits at the bottom, where the engine drinks.": "fs-teach-sump-short",
  "The tail is small and far away and easy to skip, which is exactly why the rule walks you back there. The rudder is your steering in the air and your dignity in a crosswind, and it lives where nobody looks \u2014 where a hinge can fret, a cable can fray, a wasp can build. Stop to stop, with your own hand: if she can\u2019t steer on the ground, she will not learn how in the sky.": "fs-teach-tail",
  "Tail: rudder stop to stop. If she can\u2019t steer here, she won\u2019t learn it up there.": "fs-teach-tail-short",
  "Two magnetos, two sets of plugs, because one spark is a hope and two are a system. The mag check is the engine confessing before witnesses: run her on each mag alone and listen. A small, even drop says both systems carry their share. Roughness says one of them is lying \u2014 fouled plugs, a tired mag \u2014 and the rule is absolute because the confession only happens here, at full voice, on the ground. Pilots who flew on a rough mag anyway have all told the same story afterward, from the ground, about the field they didn\u2019t reach.": "fs-teach-runup-mags",
  "Mags: each alone. Small drop is health. Rough is a message \u2014 you don\u2019t argue, you taxi back.": "fs-teach-runup-mags-short",
  "Free AND correct \u2014 two words because they are two different accidents. Free is the control that moves; correct is the control that moves the surface the way your hand believes. Aeroplanes have come out of maintenance with cables crossed and flown exactly once. The check takes ten seconds, in a parked aeroplane, with your eyes on the surfaces \u2014 the cheapest insurance ever sold, bought by people who learned what the other kind costs.": "fs-teach-controls-free",
  "Controls: free AND correct. Ten seconds, eyes on the surfaces.": "fs-teach-controls-free-short",
  "Wheels up. Settle into the climb, breathe easy, and fly the circuit ahead one leg at a time.": "fs-takeoff",
  "Back on the ground. Taxi in at a walking pace, shut her down in order, and let the aeroplane rest.": "fs-landing",
  "The lesson is graded and written into your game logbook. The book keeps the honest record of what was flown today, so you can see where you stand and what comes next.": "fs-signoff",
  "Your flight is in the logbook. Members can send the video of this flight \u2014 enter a phone number, an email, we take it from there.": "fs-send",
};
let narrAudio = null;
function playClip(id) {
  const file = NARRATION[id];
  if (!file) return false;
  try {
    if (!narrAudio) narrAudio = new Audio();
    narrAudio.src = NARR_BASE + file;
    const p = narrAudio.play();
    if (p && p.catch) p.catch(() => {});
    return true;
  } catch { return false; }
}
export function stopNarration() {
  try { if (narrAudio) { narrAudio.pause(); narrAudio.removeAttribute('src'); } } catch {}
}
export function playNarration(idOrText) {
  try {
    if (!idOrText || typeof idOrText !== 'string') return false;
    const id = NARRATION[idOrText] ? idOrText : NARR_BY_TEXT[idOrText];
    if (!id) return false;
    stopNarration();
    return playClip(id);
  } catch { return false; }
}
