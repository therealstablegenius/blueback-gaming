/**
 * THE GAY AREA — the scenario player. Runs the nine cerebral-action scenarios
 * (the-gay-area-scenarios.js, ruled by the-gay-area-core.js) inside the Misfits
 * story engine, alongside Howard's book: the engine speaks the script; when a
 * chapter reaches the point where the script says the player acts, the engine
 * hands the moment to this module, and the level is PLAYED — then the script
 * resumes. Every line this module speaks through talk() is quoted from the book
 * (scenario `quotes` / exchange quotes, battery-verified). Everything else it
 * shows is interface text: prompts, labels, and stage directions for the player.
 */
import { THREE, $, W, eye, keys, g, scene, snd, say, goal, until, pause, talk, ask, extra, fade, at, stand, walkable, touch } from './story-kit.js';
import { saga } from './story-engine.js';
import { Wheels } from './ales-core.js';
import { sedan } from './ales-models.js';
import {
  ANCHORS, CAPTURE, createRun, addRecord, addAlly, escapeOptions,
  applyCapture, applyEscape, failStep, completeLevel, assembleTestimony,
} from './the-gay-area-core.js';
/* The flashback bank (author's order, 2026-12-27): the council-session
 * reel, chopped as data — seek-and-stop ranges into the one master file. */
import { REEL, FLASHBACK_KINDS, LEVEL_DISTRICTS, nextFlashback } from './the-gay-area-flashbacks.js';
/* The run-from-hell action layer (staged/generated, composed by the
 * author's full-stack order): player input -> action rig -> escape-cable
 * runner; the runner's cable tension is the run's second sense. */
import { createEscapeCableRunner } from './escape_cable_runner.js';
import { createGtaActionRig } from './gta_action_rig.js';
import { createCableTensionAudio } from './cable_tension_audio.js';
/* The staged texture + witness layers, composed onto the flashback frame:
 * the cue wiring under its ward allowlist, the district preset composition,
 * and a second instance of the draw-only rig telemetry prop. */
import { nextTheaterCue } from './staged-theater-cue-wiring.js';
import { resolveDistrictPreset, composeDistrictInputs } from './staged-district-preset-wiring.js';
import { createRigTelemetryProp } from './rig_telemetry_prop.js';

/* ---------------- the run state, kept with the saga ---------------- */
const SAVE_KEY = 'the-gay-area.record';
function loadState() {
  const s = createRun(); const saved = saga.get()[SAVE_KEY];
  if (saved) for (const k of Object.keys(s)) if (saved[k] !== undefined) s[k] = saved[k];
  s.flags = saved?.flags || {};
  return s;
}
function saveState(S) { const { flags, ...rest } = S; saga.set(SAVE_KEY, { ...rest, flags }); }

/* ---------------- small staging helpers ---------------- */
function glow(x, z, color = 0xffe6a8, s = 1.1) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d');
  const gr = k.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  k.fillStyle = gr; k.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.scale.set(s, s, 1); sp.position.set(x, 1.3, z); scene.add(sp); return sp;
}
const clear = (marks) => { for (const m of marks) { scene.remove(m); if (m.parent) m.parent.remove(m); } };
/** Walk to a point; guard(dt) may return 'caught'/'spotted' to interrupt. */
async function walkTo(ctx, x, z, r = 2.2, guard = null) {
  g.mode = walkable(ctx.ok());
  let verdict = null;
  await until(() => {
    if (guard) { const v = guard(); if (v) { verdict = v; return true; } }
    return Math.hypot(x - eye.x, z - eye.z) < r;
  });
  return verdict;
}
function darkFigure(ctx, name, x, z) {
  const p = ctx.personFor(name);
  p.traverse((q) => { if (q.isMesh) q.material = new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, opacity: 0.85 }); });
  at(p, x, 0, z); scene.add(p); return p;
}

/* ---------------- the content note, and the safety settings, from Level 1 ----------------
 * Two player-chosen settings, offered before any capture can occur (the author's
 * own production notes): the ward-scene skip, and reduced flashing. The default
 * experience is the author's direction at full strength — three screens and the
 * strobe; the settings are the player's to choose, never the game's. */
async function contentNote(S) {
  const pick = await ask('', 'THE GAY AREA \u2014 a story about a grieving kid, a family that stopped listening, and a ward that should not exist. It carries anti-gay harassment, coercive treatment, grief, and references to suicide. No self-harm methods are shown. In some scenes Jordan is taken to the ward; those scenes can be shortened.', [
    'Begin', 'Begin \u2014 and skip the ward scenes (their escapes and consequences still play)',
  ]);
  S.skipCaptureCinematic = pick === 1;
  if (!S.skipCaptureCinematic) {
    const flash = await ask('', 'The ward scenes use flashing strobe light, in blocks, while the screens play. You can reduce the flashing \u2014 the scenes, the screens, and the sound stay the same; only the light changes.', [
      'Full strength \u2014 the strobe as the author directed', 'Reduced flashing \u2014 a steady, dim pulse instead of the strobe',
    ]);
    S.reducedFlashing = flash === 1;
  }
  S.introDone = true; saveState(S);
}

/* ---------------- THE WARD — capture, and the screens ----------------
 * Staging, per the author's direction (Amendments 1 and 2): the room is the
 * author's own Protocol 04 conditioning theater (protocol-04-theater.html,
 * built from his module in docs/scripts/the-gay-area/) — Jordan restrained in
 * the chair, three screens on the wall playing the author's own recordings a
 * second apart, the wireframe cortex over the chair, the strobe in the room's
 * lights. The player endures, answers with the script's exchange, and the
 * escape runs. The player performs no technique, ever.
 * Safety (the author's production notes): with reduced flashing chosen, the
 * theater holds a steady dim pulse and the strobe never fires. With the skip
 * on, the room never loads at all: one summary card, then the escape — which
 * is gameplay, and always plays. */
function screenOverlay(S) {
  const wrap = document.createElement('div');
  wrap.id = 'ward-screen';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:60;background:#050505;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;';
  /* The room itself: the author's Protocol 04 conditioning theater, built as
   * protocol-04-theater.html — Jordan in the chair, the three screens on the
   * wall, the cortex over him, the strobe in the room's own lights. It reads
   * the player's choices from the query: sound, and flash=full|reduced. With
   * reduced flashing the theater holds a steady dim pulse; the strobe never
   * fires. The game keeps only the frame, the caption, and the hum. */
  const frame = document.createElement('iframe');
  frame.title = 'Protocol 04 \u2014 the conditioning theater';
  frame.src = `protocol-04-theater.html?sound=${snd.on ? 1 : 0}&flash=${S.reducedFlashing ? 'reduced' : 'full'}`;
  frame.style.cssText = 'width:min(96vw,1500px);flex:1 1 auto;min-height:0;border:10px solid #1a1a1a;background:#000;box-shadow:0 0 80px rgba(255,255,255,.08);';
  const cap = document.createElement('p');
  cap.style.cssText = 'color:#cfc8b8;font:15px/1.5 Georgia,serif;max-width:680px;text-align:center;margin:0;';
  cap.textContent = 'The ward screens. Jordan is in the middle of the room, facing them. He did not choose the film \u2014 and it does not stop.';
  wrap.append(frame, cap); document.body.append(wrap);
  /* The fluorescent hum of the room: the story engine's own synth (story-kit
   * snd.motor), low under the screens. The theater's binaural pulse is the
   * author's own layer, click-started inside the room, under the clips. */
  try { if (snd.on) snd.motor(110, 0.035, 0.012, 240); } catch { /* the screens carry the scene */ }
  return {
    wrap,
    stop() {
      frame.remove();
      try { snd.motor(0, 0, 0); } catch { /* */ }
    },
  };
}

async function wardScene(S, level, ctx, { central = false } = {}) {
  const ev = applyCapture(S, level); saveState(S);
  await fade(async () => {});
  if (S.skipCaptureCinematic) {
    say('The ward. A locked door, a lowered light, screens he did not choose. The scene is skipped; what it costs is not.', 5);
    await pause(2.2);
  } else {
    const ward = screenOverlay(S); W.held = true;
    say(central ? 'The numbered room.' : 'Taken. The ward, again.', 4);
    let answered = false;
    extra([{ label: 'Jordan answers', show: 'E', go: () => { answered = true; } }]);
    const t0 = g.t;
    await until(() => answered || keys.has('KeyE') || g.t - t0 > 75);
    extra([]);
    ward.stop(); ward.wrap.remove(); W.held = false;
    /* The exchange is Howard's, from the book's own account of this mechanic. */
    await talk([['WARD DIRECTOR', CAPTURE.directorLine], ['JORDAN', CAPTURE.jordanLine]]);
  }
  /* The escape is gameplay and always plays, skip or no skip. */
  const opts = escapeOptions(S);
  const pick = await ask('', 'The door is not the only fact in the room. How does Jordan get out?', opts.map((o) => o.label));
  applyEscape(S, opts[pick].id); ev.escapedBy = opts[pick].id; saveState(S);
  say('Out. The record he carries is exactly the record he carried in.', 4);
  return 'escaped';
}

/* ---------------- THE FLASHBACKS — the run from hell ----------------
 * On the run/flee beats (FLASHBACK_KINDS), the action layer below steps
 * the escape-cable runner from the same keys the step handlers read — no
 * new controls. The runner's phase entries are the flashback triggers the
 * author named: the first TAUT_DRAG of a run, and every SNAP_RECOIL — the
 * chamber's words hitting as the cable snaps him back. A flashback is a
 * small frame at the screen's edge: it never takes input (the run's keys
 * keep working under it), it carries a Skip of its own, and it dismisses
 * itself at the cut's end, on error (the reel is HEVC; a browser without
 * HEVC simply never sees it), or on its hard stop. The staged texture
 * rides the frame under the wiring's ward allowlist — Jordan is in these
 * scenes, so the context is "ward" and the SEXY family cannot sound — a
 * second draw-only telemetry instance reads the runner's own cable
 * tension, and district-anchored levels grade the frame through the
 * preset composition. The ward scenes are untouched by all of this. */
let fbCursor = 0, fbActive = false;
let runRig = null, cableAudio = null, cableAudioArmed = false, lastRunnerState = null, tautFlashbackShown = false;

function showFlashback(sc) {
  if (fbActive) return;
  const { cut, nextCursor } = nextFlashback(fbCursor); fbCursor = nextCursor; fbActive = true;
  const wrap = document.createElement('div');
  wrap.id = 'flashback';
  wrap.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:55;width:min(44vw,430px);background:#050505;border:10px solid #1a1a1a;box-shadow:0 0 60px rgba(0,0,0,.7);padding:8px;pointer-events:none;';
  const video = document.createElement('video');
  video.src = REEL.file; video.playsInline = true; video.muted = !snd.on; video.preload = 'auto';
  video.style.cssText = 'width:100%;display:block;background:#000;';
  /* District grading: the preset's hue start turns the frame, its fog
   * color rims it; the composed shear input is recorded on the frame.
   * Levels with no district key run ungraded. */
  const presetKey = LEVEL_DISTRICTS[sc.level];
  if (presetKey) {
    const preset = resolveDistrictPreset(presetKey);
    if (preset) {
      const inputs = composeDistrictInputs(preset, 0.65);
      video.style.filter = `hue-rotate(${Math.round(preset.cortexHueStart * 360)}deg)`;
      wrap.style.borderColor = '#' + preset.fogColor.toString(16).padStart(6, '0');
      wrap.dataset.shearInput = inputs.shearInput;
    }
  }
  const cap = document.createElement('p');
  cap.style.cssText = 'color:#cfc8b8;font:13px/1.45 Georgia,serif;margin:6px 0 0;';
  cap.textContent = `${cut.label} \u2014 Council Legislative Session, November 14, 2019.`;
  const cue = nextTheaterCue({ meltdownIndex: 0.65, step: fbCursor, context: 'ward' });
  const bleed = document.createElement('p');
  bleed.style.cssText = 'color:#8fb8aa;font:11px/1.4 monospace;margin:4px 0 0;';
  bleed.textContent = `WARD PA // ${cue.cueId} // ${cue.register} // ${cue.line}`;
  const rigCanvas = document.createElement('canvas');
  rigCanvas.width = 256; rigCanvas.height = 128;
  rigCanvas.style.cssText = 'width:128px;height:64px;display:block;margin-top:6px;';
  const rig = createRigTelemetryProp(rigCanvas);
  const drawRig = () => { try { rig.draw({ timeSec: performance.now() / 1000, meltdownIndex: lastRunnerState ? lastRunnerState.cableTension : 0.65, activeCue: cue }); } catch { /* the frame carries on */ } };
  drawRig();
  const rigTimer = setInterval(drawRig, 500);
  const dismiss = document.createElement('button');
  dismiss.textContent = 'Skip';
  dismiss.style.cssText = 'pointer-events:auto;margin-top:6px;background:#102421;color:#7ef9c6;border:1px solid #35665b;padding:4px 9px;font:11px monospace;cursor:pointer;';
  wrap.append(video, cap, bleed, rigCanvas, dismiss);
  document.body.append(wrap);
  let done = false;
  const finish = () => { if (done) return; done = true; clearInterval(rigTimer); try { video.pause(); } catch { /* */ } wrap.remove(); fbActive = false; };
  dismiss.addEventListener('click', finish);
  video.addEventListener('error', finish);
  video.addEventListener('loadedmetadata', () => { try { video.currentTime = cut.start; } catch { /* */ } });
  video.addEventListener('seeked', () => { video.play().catch(() => { video.muted = true; video.play().catch(() => finish()); }); });
  video.addEventListener('timeupdate', () => { if (video.currentTime >= cut.end) finish(); });
  setTimeout(finish, (cut.end - cut.start + 4) * 1000);
}

/* Step the action layer alongside a run/flee step: the player's movement
 * keys feed the GTA rig, the rig feeds the runner, the runner's tension
 * feeds its audio, and its phase entries fire the flashbacks. Returns the
 * stop function; the step's own handler is never touched. */
function watchRunBeat(sc) {
  if (!runRig) {
    runRig = createGtaActionRig({ runner: createEscapeCableRunner({}), initialLevel: sc.level });
    cableAudio = createCableTensionAudio({});
  }
  runRig.setLevel(sc.level);
  if (!cableAudioArmed) { cableAudioArmed = true; cableAudio.arm().catch(() => {}); }
  let prevPhase = lastRunnerState ? lastRunnerState.phase : 'LOCKED';
  const timer = setInterval(() => {
    const moveX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const moveZ = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    const out = runRig.step(0.05, { moveX, moveZ, sprint: moveX !== 0 || moveZ !== 0 }, 0.65);
    lastRunnerState = out.runnerState;
    cableAudio.update(lastRunnerState.cableTension, 0.05);
    const phase = lastRunnerState.phase;
    if (phase !== prevPhase) {
      if (phase === 'SNAP_RECOIL') showFlashback(sc);
      else if (phase === 'TAUT_DRAG' && !tautFlashbackShown) { tautFlashbackShown = true; showFlashback(sc); }
      prevPhase = phase;
    }
  }, 50);
  return () => clearInterval(timer);
}

/* ---------------- step kinds ---------------- */
const HANDLERS = {
  /* Walk the scene and take things up by hand. */
  async gather(step, sc, ctx, S) {
    const marks = [];
    for (const [i, id] of (step.gathers || [step.id]).entries()) {
      const p = ctx.spotAround(i, (step.gathers || [1]).length, 6);
      marks.push(glow(p.x, p.z)); goal(step.label);
      await touch(step.label, p.x, p.z, 2.2);
    }
    clear(marks);
  },

  /* Choose what Jordan himself carries. Nothing is lost; the choice is the meaning. */
  async carry(step, sc, ctx, S) {
    const left = [...step.items];
    while (S.carried.length < step.capacity && left.length) {
      const pick = await ask('', `Room for ${step.capacity - S.carried.length} in Jordan's pockets. Nia carries the rest \u2014 nothing is lost. What does Jordan hold onto himself?`, left);
      S.carried.push(left.splice(pick, 1)[0]); saveState(S);
    }
    say('Chosen. The rest rides with Nia.', 3);
  },

  /* A timed run. The clock is light, or a bus, or a storm \u2014 never Jordan. */
  async sprint(step, sc, ctx, S) {
    for (;;) {
      const here = ctx.here(); const r = here.outside ? 70 : 16;
      const a = eye.yaw, dest = { x: eye.x - Math.sin(a) * r, z: eye.z - Math.cos(a) * r };
      const m = glow(dest.x, dest.z, 0x9aff8a); goal(step.label);
      const t0 = g.t, limit = here.outside ? 45 : 25; let late = false;
      await until(() => { const left = limit - (g.t - t0); ctx.meter(Math.max(0, left / limit), 'time'); if (left <= 0) { late = true; return true; } return Math.hypot(dest.x - eye.x, dest.z - eye.z) < 3; });
      ctx.meter(null); clear([m]);
      if (!late) return;
      failStep(S, sc, step.id); say('The window closed. Again \u2014 everything gathered is still in hand.', 3.5);
    }
  },

  /* Look, before looking is needed. */
  async observe(step, sc, ctx, S) {
    const marks = [];
    for (const [i, spot] of step.spots.entries()) {
      const p = ctx.spotAround(i, step.spots.length, 7);
      marks.push(glow(p.x, p.z, 0x8ad8ff)); goal('Look: ' + spot);
      await touch(spot, p.x, p.z, 2.4); say(spot[0].toUpperCase() + spot.slice(1) + ' \u2014 noted.', 2.4);
    }
    clear(marks);
  },

  /* Defensive positioning only: stand in the ground between the lunge and the ally. */
  async shield(step, sc, ctx, S) {
    const ally = ctx.personFor('NIA'); const ax = eye.x + 2.5, az = eye.z - 2; at(ally, ax, 0, az); scene.add(ally);
    for (let round = 0; round < 2; round++) {
      const zone = { x: (ax + eye.x) / 2 + (round ? 0.8 : -0.4), z: (az + eye.z) / 2 };
      const m = glow(zone.x, zone.z, 0xffa860, 1.5);
      const foe = darkFigure(ctx, 'ATTACKER', ax + 9, az + 3);
      say('He\u2019s coming at her. Get between them.', 2.6);
      let landed = false;
      await until(() => {
        const d = Math.hypot(foe.position.x - ax, foe.position.z - az);
        foe.position.x -= (foe.position.x - ax) / (d || 1) * 0.045; foe.position.z -= (foe.position.z - az) / (d || 1) * 0.045;
        if (d < 1.1) { landed = Math.hypot(eye.x - zone.x, eye.z - zone.z) > 1.7; return true; }
        return false;
      });
      clear([m, foe]);
      if (landed) { failStep(S, sc, step.id); say('It got past you. Again \u2014 position, not force. She\u2019s unhurt.', 3.5); round--; }
      else say('Deflected. Distance made. Nobody uninvolved was touched.', 2.6);
    }
    scene.remove(ally);
  },

  /* Move with someone whose pace is not yours, under pressure. */
  async escort(step, sc, ctx, S) {
    const ally = ctx.personFor(step.allyName || 'WITNESS'); scene.add(ally);
    const here = ctx.here(); const r = here.outside ? 60 : 14; const a = eye.yaw;
    const dest = { x: eye.x - Math.sin(a) * r, z: eye.z - Math.cos(a) * r };
    const m = glow(dest.x, dest.z, 0x9aff8a); goal(step.label);
    const foe = darkFigure(ctx, 'PURSUER', eye.x + Math.sin(a) * 14, eye.z + Math.cos(a) * 14);
    const verdict = await walkTo(ctx, dest.x, dest.z, 3, () => {
      at(ally, eye.x + Math.sin(a + 2.6) * 1.6, 0, eye.z + Math.cos(a + 2.6) * 1.6);
      const d = Math.hypot(foe.position.x - eye.x, foe.position.z - eye.z);
      foe.position.x += (eye.x - foe.position.x) / (d || 1) * 0.055; foe.position.z += (eye.z - foe.position.z) / (d || 1) * 0.055;
      ctx.meter(Math.min(1, d / 14), 'distance');
      return d < 1.0 ? 'caught' : null;
    });
    ctx.meter(null); clear([m, foe]); scene.remove(ally);
    return verdict || undefined;
  },

  /* Attention and speech. The exchanges are Howard's lines; the noticing is the play. */
  async attend(step, sc, ctx, S) {
    S.attention[sc.level] = S.attention[sc.level] || [];
    for (const ex of step.exchanges) {
      ctx.bring(ex.quote.who);
      await talk([[ex.quote.who, ex.quote.text]]);
      const pick = await ask('', 'What does Jordan notice?', ex.notices.map((n) => n.label));
      S.attention[sc.level].push(ex.notices[pick].tag + ':' + ex.notices[pick].label);
      saveState(S);
    }
  },

  /* Arcade driving on the mapped streets, on the engine's own car pattern. */
  async drive(step, sc, ctx, S) {
    if (!ctx.here().outside) { await HANDLERS.sprint(step, sc, ctx, S); return; }
    const a = eye.yaw, dest = { x: eye.x - Math.sin(a) * 110, z: eye.z - Math.cos(a) * 110 };
    const m = glow(dest.x, dest.z, 0x8ad8ff); goal(step.label);
    const car = sedan(0x1a1e26), w = new Wheels({ x: eye.x, z: eye.z, yaw: eye.yaw, top: 18, pull: 6, grip: 1.1 });
    scene.add(car);
    g.mode = { update(dt) { const go = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), st = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0); w.step(dt, W.held ? -1 : go, st); car.position.set(w.x, 0, w.z); car.rotation.y = w.yaw; } };
    await until(() => Math.hypot(dest.x - w.x, dest.z - w.z) < 9 || g.auto);
    stand(w.x, w.z, w.yaw); scene.remove(car); clear([m]);
    g.mode = walkable(ctx.ok());
  },

  /* Assemble a plan from what was observed. Wrong joins cost attention, not worth. */
  async map(step, sc, ctx, S) {
    const order = [...step.rooms]; const placed = []; let wrong = 0;
    while (placed.length < order.length) {
      const left = order.filter((r) => !placed.includes(r));
      const pick = await ask('', placed.length ? `The wing, in order. After ${placed[placed.length - 1]}, what connects?` : 'The wing, in order. Where does a visitor start?', left);
      if (left[pick] === order[placed.length]) { placed.push(left[pick]); say('It connects.', 1.6); }
      else { wrong++; say('That join isn\u2019t on the floor you walked.', 2.2); if (wrong >= 3) { failStep(S, sc, step.id); say('Staff attention. The attempt ends in Jordan\u2019s room \u2014 the map so far is kept.', 3.5); return 'fail'; } }
    }
  },

  /* Move in the gaps of a patrol. Seen is not a fight; it is the ward. */
  async stealth(step, sc, ctx, S) {
    const staff = darkFigure(ctx, 'STAFF', eye.x - 6, eye.z - 8);
    const covers = [0, 1, 2].map((i) => ctx.spotAround(i, 3, 8));
    const marks = covers.map((p) => glow(p.x, p.z, 0xb070ff, 0.8));
    let phase = 0; const clock = setInterval(() => { phase = (phase + 1) % 4; staff.position.x = eye.x - 6 + Math.sin(phase * 1.7) * 3; }, 900);
    try {
      for (const p of covers) {
        const verdict = await walkTo(ctx, p.x, p.z, 1.4, () => (phase % 2 === 1 && Math.hypot(eye.x - p.x, eye.z - p.z) > 1.6 ? 'spotted' : null));
        if (verdict === 'spotted') { clear(marks); return 'caught'; }
      }
    } finally { clearInterval(clock); clear(marks); scene.remove(staff); }
    if (step.quote) { ctx.bring(step.quote.who); await talk([[step.quote.who, step.quote.text]]); }
  },

  /* Junction choices under rising pressure. Trust is the mechanic. */
  async route(step, sc, ctx, S) {
    const streets = [
      ['The lit avenue \u2014 busy, watched, slow', 0], ['The quiet side street \u2014 fast, empty', 1], ['The way Reggie vouched for', 0],
      ['Along the corridor, with the crew\u2019s doors on it', 0], ['The dark shortcut behind the lots', 1], ['The long way, under the streetlights', 0],
      ['Through the all-night crowd', 0], ['The alley the searchers haven\u2019t checked \u2014 or have', 1], ['Prospect, straight on', 0],
    ];
    let pressure = 0;
    for (let j = 0; j < (step.junctions || 3); j++) {
      const trio = streets.slice(j * 3, j * 3 + 3);
      const pick = await ask('', `Junction ${j + 1} of ${step.junctions || 3}. The rain, the searchers, the door ahead. Which street?`, trio.map((t) => t[0]));
      pressure += trio[pick][1];
      ctx.meter(pressure / 3, 'search pressure');
      if (pressure >= 3) { ctx.meter(null); return 'caught'; }
      say(trio[pick][1] ? 'Eyes on that street. Pressure rises.' : 'Good street. On.', 2.2);
    }
    ctx.meter(null);
  },

  /* Stamina is spent by moving and restored at buoys. The crew ends every water fail. */
  async swim(step, sc, ctx, S) {
    let stamina = 1; let px = eye.x, pz = eye.z;
    const legs = [0, 1, 2].map((i) => ctx.spotAround(i, 3, 11));
    const marks = legs.map((p) => glow(p.x, p.z, 0x8ad8ff));
    for (const [i, p] of legs.entries()) {
      goal(i === legs.length - 1 ? step.label : 'Next buoy');
      const verdict = await walkTo(ctx, p.x, p.z, 2, () => {
        const moved = Math.hypot(eye.x - px, eye.z - pz); px = eye.x; pz = eye.z;
        stamina = Math.max(0, stamina - moved * 0.012); ctx.meter(stamina, 'stamina');
        return stamina <= 0 ? 'spotted' : null;
      });
      if (verdict) { failStep(S, sc, step.id); say('The crew has him. Back to the last buoy \u2014 nobody needs another person missing.', 3.5); stamina = 1; }
      stamina = Math.min(1, stamina + 0.45); /* breath at the buoy */
    }
    ctx.meter(null); clear(marks);
  },

  /* Waypoints in the dark. Delay is the only cost the cave charges. */
  async traverse(step, sc, ctx, S) {
    const pts = [0, 1].map((i) => ctx.spotAround(i, 2, 10));
    const marks = pts.map((p) => glow(p.x, p.z, 0xffe6a8, 0.9));
    for (const p of pts) await walkTo(ctx, p.x, p.z, 2);
    clear(marks);
  },

  /* Tell memory from echo; then put the true words back in their order. */
  async reconstruct(step, sc, ctx, S) {
    if (step.fragments) {
      for (const f of step.fragments) {
        for (;;) {
          const pick = await ask(f.quote.who, f.quote.text, ['Larry, as he was', 'An echo \u2014 somebody else\u2019s words']);
          const said = pick === 0 ? 'memory' : 'echo';
          if (said === f.is) { say(f.is === 'memory' ? 'His. Unaltered.' : 'An echo. Named, it loses its disguise.', 2.2); break; }
          say('Listen again. The cave is patient.', 2.2);
        }
      }
    } else {
      say('The cassette, whole. In the order Larry spoke.', 2.6);
      if (step.quote) await talk([[step.quote.who, step.quote.text]]);
    }
  },

  /* Supervised arcade flight: gates, weather, a witness kept calm. Brooks recovers every bad leg. */
  async flight(step, sc, ctx, S) {
    const gates = step.gates || 3; let lat = 0, drift = 0, passed = 0, missed = 0;
    say('Brooks has the authority; Jordan has the controls. Steer with A / D or the arrows. Small corrections.', 4);
    while (passed < gates) {
      const gateAt = (passed % 3 - 1) * 6;
      const t0 = g.t;
      await until(() => {
        drift += ((keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0) + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)) * 0.03 + Math.sin(g.t * 0.7) * 0.004;
        lat += drift; ctx.meter(Math.max(0, 1 - Math.abs(lat - gateAt) / 9), 'the line');
        return g.t - t0 > 4 || g.auto;
      });
      if (Math.abs(lat - gateAt) < 4 || g.auto) { passed++; say(`Gate ${passed} of ${gates}.`, 1.6); }
      else { missed++; if (missed >= 2) { failStep(S, sc, step.id); say('Brooks takes the controls. The leg starts again at the last gate \u2014 story recovery, never wreckage.', 3.5); missed = 0; passed = Math.max(0, passed - 1); } else say('Off the line. Small corrections.', 2); }
      lat = gateAt; drift = 0;
    }
    ctx.meter(null);
  },

  /* Assemble the record; set the boundaries. Nothing here is scored but completeness. */
  async testify(step, sc, ctx, S) {
    if (step.usesRecord) {
      const order = []; const left = () => S.record.filter((e) => !order.includes(e.id));
      while (left().length) {
        const opts = [...left().map((e) => e.label), 'That is the record'];
        const pick = await ask('', order.length ? 'And then?' : 'The table holds everything the playing gathered. What does Jordan present first?', opts);
        if (pick === opts.length - 1) break;
        order.push(left()[pick].id);
      }
      if (!order.length) order.push(...S.record.map((e) => e.id));
      S.testimony = assembleTestimony(S, order, null); saveState(S);
      const t = S.testimony;
      say(t.complete ? 'The whole record: nine truths, each one found by hand.' : `The record as it stands: ${t.anchorsPresented.length} of ${t.anchorsTotal} truths gathered. The gaps testify too.`, 5);
    }
    if (step.boundaries) {
      const pick = await ask('', 'His parents are across the room. No option here requires forgiveness, or disclosure, or reconciliation.', step.boundaries);
      if (S.testimony) S.testimony.boundary = step.boundaries[pick];
      S.boundary = step.boundaries[pick]; saveState(S);
    }
  },

  /* The screen. Endurance, then Jordan's answer. It cannot fail. */
  async endure(step, sc, ctx, S) {
    await wardScene(S, sc.level, ctx, { central: true });
  },
};

/* ---------------- one scenario, played ---------------- */
export async function playScenario(sc, ctx) {
  const S = loadState();
  if (sc.level === 1 && !S.introDone) await contentNote(S);
  goal(sc.objective);
  for (const step of sc.steps) {
    for (;;) {
      goal(step.label);
      /* Run/flee beats carry the action layer (the runner, its tension
       * audio, and the flashback triggers) alongside the step's own
       * handler; every other step runs exactly as before. */
      const stopWatch = FLASHBACK_KINDS.includes(step.kind) ? watchRunBeat(sc) : null;
      let verdict;
      try { verdict = await HANDLERS[step.kind](step, sc, ctx, S); } finally { if (stopWatch) stopWatch(); }
      if (verdict === 'caught' && sc.capture !== 'none' && sc.capture !== 'story') {
        if (step.kind === 'endure') break; /* the endure step IS the ward; its escape already played */
        await wardScene(S, sc.level, ctx);
        continue; /* resume the step from its checkpoint */
      }
      if (verdict === 'fail') { say('Again, from the checkpoint. What was gathered stays gathered.', 3); continue; }
      break;
    }
  }
  completeLevel(S, sc);
  if (sc.level === 4) addAlly(S, 'reggie');
  if (sc.level === 5) addAlly(S, 'prospect');
  saveState(S);
  const anchor = ANCHORS[sc.anchor];
  if (anchor) say('Into the record: ' + anchor.truth, 7);
  goal('');
}

export const STEP_KINDS = Object.freeze(Object.keys(HANDLERS));
