/**
 * The mall's half of being seen: what Howard and the concourse do with what the camera noticed. The camera itself, the
 * choice and the sign are in bb-sense.js; his words are in bb-sense-core.js. He is the only employee, so whoever saw you
 * at the last counter is who you meet at the next one. After nine receipts nobody is on shift and nobody answers.
 */
import { createSense } from './bb-sense.js';
import { HowardSees, gossipLine } from './bb-sense-core.js';
import { createVoices } from './voices.js';

const ease = (a, b, k) => a + (b - a) * Math.min(1, k), ARM = 1; // the arm on the player's left as he faces them
export function howardSees({ W, eye, g, visit, howard, say, STILL, LOW }) {
  const voices = createVoices(), quiet = () => visit.empty || !!visit.over || !g.on, S = { wave: 0, duck: 0, down: 0, lean: 0, drop: 0, x: 0, away: 0, dark: 0, told: 0, line: '' };
  const talk = (t, urgent = true) => { if (!t || quiet()) return; S.line = t; say('\u201c' + t + '\u201d', 3 + t.length / 16); voices.say('HOWARD', t, { urgent }); };
  const WHAT = { wave: 'waved at the clerk', handsup: 'put your hands up at the register', dark: 'sat there in the dark' };
  const sense = createSense({ who: 'Howard', hearNote: 'Howard\u2019s answers are written into the game. Your words aren\u2019t sent to Blueback or to any AI.', lampAt: { left: '14px', bottom: 'auto', top: LOW ? 'calc(166px + env(safe-area-inset-top))' : 'calc(112px + env(safe-area-inset-top))' },
    onOpen: (on) => { W.held = on || ['talk', 'panel'].some((id) => !document.getElementById(id).hidden); W.keys.clear(); if (!on && g.on && !W.held) W.lock(); if (on) voices.unlock(); },
    onTalk: (on) => { if (on) voices.stop(); },
    onHeard: (text) => { if (quiet()) return; if (!text) return say('He leans in. He didn\u2019t catch that.', 3.5); talk(him.answer(text)); },
    onEvent: (e, d) => {
      if (e === 'off') { S.away = S.dark = 0; return; } if (e === 'leave') { S.away = 1; if (!quiet()) say('Everybody stopped when you got up.', 6); return; }
      if (e === 'arrive' || e === 'return') S.away = 0; if (e === 'dark') S.dark = 1; if (e === 'light') S.dark = 0;
      if (e === 'wave') S.wave = 2.6; if (e === 'handsup') S.duck = 2.4;
      const what = e === 'thing' ? `came in with ${d.text}` : WHAT[e]; if (what) sense.notes.tell('Howard', what, 'the mall');
      talk(him.line(e, d));
    } });
  const him = new HowardSees(sense.notes);
  return { sense, him, S, get away() { return S.away > 0 && sense.on; },
    /** The player's own body in the game: ducking and leaning move the view, never the feet. */
    view(dt) { const on = sense.here && !STILL, b = sense.body, duck = sense.on && b.pose === 'duck'; S.drop = ease(S.drop, duck ? 0.8 : 0, dt * 7); S.lean = ease(S.lean, on ? Math.max(-0.25, Math.min(0.55, b.lean)) : 0, dt * 5); S.x = ease(S.x, on ? b.x : 0, dt * 6);
      const f = b.pose === 'leanin' || b.pose === 'leanout' ? S.lean * 0.6 : 0; W.off.x = eye.dx * f - eye.dz * S.x * 0.12; W.off.z = eye.dz * f + eye.dx * S.x * 0.12; W.off.y = -S.drop; },
    /** After animateHuman, which resets the pose. His body already faces the player; the rest is where you really are. */
    pose(dt, t, at) { const r = howard.userData.rig; if (!r) return; const near = Math.max(0.8, Math.hypot(eye.x - at.x, eye.z - at.z)), side = sense.here ? S.x * 0.9 : 0, want = Math.atan2(eye.x - eye.dz * side - at.x, eye.z + eye.dx * side - at.z) - howard.rotation.y;
      const turn = Math.atan2(Math.sin(want), Math.cos(want)); S.neck = ease(S.neck ?? 0, Math.max(-1, Math.min(1, turn)), dt * 5); r.neck.rotation.y = S.neck; r.neck.rotation.x = ease(S.nod ?? 0, Math.min(0.45, S.drop * 0.9 / near), 1);
      S.wave = Math.max(0, S.wave - dt); S.duck = Math.max(0, S.duck - dt); S.up = ease(S.up ?? 0, S.wave > 0 ? 1 : 0, dt * 7); S.down = ease(S.down, S.duck > 0 ? 1 : 0, dt * (S.duck > 0 ? 9 : 3)); S.bow = ease(S.bow ?? 0, sense.here && sense.body.pose === 'leanin' ? 1 : 0, dt * 3);
      r.spine.rotation.x += S.bow * 0.32 + S.down * 0.35; r.neck.rotation.x -= S.bow * 0.2; howard.position.y -= S.down * 0.62;
      const A = r.arms[ARM]; if (S.up > 0.01) { A.sh.rotation.x += -0.35 * S.up; A.sh.rotation.z = A.side * (0.08 + 1.35 * S.up); A.elbow.rotation.x = 0; A.elbow.rotation.z = A.side * S.up * (1.45 + (STILL ? 0 : Math.sin(t * 9) * 0.38)); } else A.elbow.rotation.z = 0;
      if (S.down > 0.01) for (const a of r.arms) { a.sh.rotation.x = -2.5 * S.down; a.elbow.rotation.x = -0.5 * S.down; } },
    /** You reached a counter. Returns true if he had something to say about it. */
    counter(n) { if (!sense.notes.visit) return null; return him.counter(n); },
    /** What a passer-by has heard about you: from another place first, then from the counters here. Null: nothing yet. */
    gossip(k) { const far = sense.notes.heard('the mall', k); if (far) return gossipLine(far); const near = sense.notes.d.told.filter((q) => q.where === 'the mall').at(-1); return near && him.met > 0 ? `The clerk says you ${near.what}. All of the clerks do.` : null; },
    /** Once a visit, somebody you pass already knows. */
    passing(folk) { if (S.told || quiet() || W.held || visit.time < 5) return; const l = sense.notes.heard('the mall'); if (!l) { return; } const f = folk.find((q) => { const dx = q.x - eye.x, dz = q.z - eye.z, d = Math.hypot(dx, dz); return d < 5 && d > 0.5 && (dx * eye.dx + dz * eye.dz) / d > 0.75; }); if (!f) return; S.told = 1; say('Someone you\u2019ve never met: \u201c' + gossipLine(l) + '\u201d', 7); },
  };
}
