// CHAMBER SIMS — the operate view for the Afrosphere Chamber of Commerce
// simulator line. One page, the machines behind tabs: every tab is the
// machine's own view, driven by its real core (the same modules the tests
// run). Sessions settle in play credits through chamber-economy.js —
// the guest pays, the citizen operator earns, the Chamber takes its cut,
// and the split lands on the session record. No quizzes anywhere.
import { fixedStepper } from './simkit-core.js';
import { KenworthTriples, KENWORTH_DISCLAIMER } from './kenworth-triples.js';
import { Helicopter, HELI_DISCLAIMER } from './heli-core.js';
import { Checkride, WEATHERS, FLIGHT_DISCLAIMER } from './chamber-flight.js';
import { AIRCRAFT } from './jet-core.js';
import { ChairSim, STYLES, GUARDS, CHAIR_DISCLAIMER } from './barber-chair.js';
import { CrossingSim, UnderpassSim } from './truth-ave-action.js';
import { EvidenceSim, TrialSim, BAYS } from './court-action.js';
import { WalkaroundSim, TowerSim, KMKC_DISCLAIMER } from './kmkc-action.js';
import { DeckSim } from './swim-action.js';
import { DiscoveryFlight, DISCOVERY_ROUTE, DISCOVERY_DISCLAIMER } from './discovery-flight.js';
import { DiscoveryVoice, attachDiscoveryVoice } from './discovery-narration.js';
import { MACHINES, machineById } from './chamber-machines.js';
import { CreditLedger } from './chamber-economy.js';
import { CHAMBER } from './chamber-brand.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#cs-canvas'), ctx = canvas.getContext('2d');
const GOLD = CHAMBER.colors.gold, CREAM = CHAMBER.colors.cream;
const ledger = new CreditLedger(); ledger.fund('guest', 500);
const booked = new Set();
let stopCurrent = null, currentId = null;

function credits() { $('#cs-credits').textContent = ledger.balance('guest'); }
function holdBtn(label, down, up) {
  const b = document.createElement('button'); b.textContent = label;
  const on = (e) => { e.preventDefault(); b.classList.add('held'); down(); };
  const off = () => { b.classList.remove('held'); up && up(); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  return b;
}
function tapBtn(label, fn, cls) { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', fn); return b; }
function keys() {
  const set = new Set();
  const dn = (e) => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault(); set.add(e.key.toLowerCase()); };
  const up = (e) => set.delete(e.key.toLowerCase());
  addEventListener('keydown', dn); addEventListener('keyup', up);
  return { set, release() { removeEventListener('keydown', dn); removeEventListener('keyup', up); } };
}
function loop(stepFn, draw) {
  const stepper = fixedStepper(stepFn);
  let raf, last = performance.now();
  const frame = (now) => { stepper(Math.min(0.25, (now - last) / 1000)); last = now; draw(); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
function report(title, card) {
  const lines = [title];
  for (const d of card.decisions || []) lines.push(`${d.ok ? 'HELD ' : 'MISSED'} — ${d.label}${d.note ? ': ' + d.note : ''}`);
  if (card.score !== undefined && card.score !== null) lines.push(`Score: ${card.score}`);
  $('#cs-report').textContent = lines.join('\n');
}
function hud(pairs) { $('#cs-hud').innerHTML = pairs.map(([k, v]) => `<span>${k}: <b>${v}</b></span>`).join(''); }
function bookbar(m) {
  const bar = $('#cs-bookbar'); bar.innerHTML = '';
  const price = document.createElement('span');
  price.innerHTML = `Seat: <b>${m.priceCredits} play credits</b> · Grade ${m.grade.now} · hosted by ${m.operator.role}`;
  bar.append(price);
  const b = tapBtn(booked.has(m.id) ? 'Session settled — run her again' : 'Book this session', () => {
    const r = ledger.settle({ guest: 'guest', operator: m.operator.role, machineId: m.id, standing: +$('#cs-standing').value });
    if (!r.ok) { $('#cs-ledger-note').textContent = 'Refused: ' + r.note; return; }
    booked.add(m.id); credits();
    $('#cs-ledger-note').textContent = '';
    $('#cs-session').textContent = `${r.record.guestSees}\n${r.record.operatorSees}\nSplit — operator ${r.record.split.operator} · Chamber ${r.record.split.chamber} · venue ${r.record.split.venue} (play credits)`;
    b.textContent = 'Session settled — run her again';
  });
  bar.append(b);
}
function scaffold(m, blurb, disclaimer) {
  if (stopCurrent) stopCurrent();
  $('#cs-dom').innerHTML = ''; $('#cs-controls').innerHTML = ''; canvas.style.display = '';
  $('#cs-name').textContent = m.name;
  $('#cs-grade').textContent = `AEROSPACE GRADE ${m.grade.now}`;
  $('#cs-blurb').textContent = blurb;
  $('#cs-disclaimer').textContent = disclaimer || '';
  bookbar(m);
  currentId = m.id;
  document.querySelectorAll('#cs-tabs button').forEach(x => x.classList.toggle('on', x.dataset.id === m.id));
}

// ---------------------------------------------------------------------------
const MOUNTS = {};
MOUNTS['kenworth-triples'] = (m) => {
  scaffold(m, 'Walk the rig (inspect the stations in order), load her on the pad, mind the air — below 60 psi the throttle is dead and below 40 the spring brakes hold. Drive the gate and the River Market dock; back her into the bay. Keys: W/S throttle, A/D steer, B brake, C build air.', KENWORTH_DISCLAIMER);
  const sim = new KenworthTriples(); const K = keys(); const touch = { throttle: 0, steer: 0, brake: false, air: false };
  const c = $('#cs-controls');
  const stations = document.createElement('div');
  for (const st of sim.stations) stations.append(tapBtn('Inspect ' + st.id, () => { sim.inspect(st.id); }));
  c.append(stations);
  const loads = document.createElement('div');
  for (const n of [1, 2, 3]) loads.append(tapBtn(`Load trailer ${n}: 8t`, () => sim.setLoad(n, 8000)), tapBtn(`Unload ${n}`, () => sim.setLoad(n, 0)));
  loads.append(tapBtn('Drop tail', () => sim.dropTail()), tapBtn('Hook up', () => sim.hookUp()));
  c.append(loads);
  const drive = document.createElement('div');
  drive.append(
    holdBtn('▲ Throttle', () => touch.throttle = 1, () => touch.throttle = 0),
    holdBtn('▼ Reverse', () => touch.throttle = -1, () => touch.throttle = 0),
    holdBtn('◀', () => touch.steer = -1, () => touch.steer = 0),
    holdBtn('▶', () => touch.steer = 1, () => touch.steer = 0),
    holdBtn('BRAKE', () => touch.brake = true, () => touch.brake = false),
    holdBtn('BUILD AIR', () => touch.air = true, () => touch.air = false));
  c.append(drive);
  const input = () => ({
    throttle: (K.set.has('w') || K.set.has('arrowup') ? 1 : 0) + (K.set.has('s') || K.set.has('arrowdown') ? -1 : 0) + touch.throttle,
    steer: (K.set.has('a') || K.set.has('arrowleft') ? -1 : 0) + (K.set.has('d') || K.set.has('arrowright') ? 1 : 0) + touch.steer,
    brake: K.set.has('b') || touch.brake, air: K.set.has('c') || touch.air,
  });
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440); const s = sim.state();
    const px = (x) => 360 + x * 3.1, pz = (z) => 400 - z * 3.1;
    ctx.strokeStyle = '#33333d'; ctx.strokeRect(px(-14), pz(14), 28 * 3.1, 28 * 3.1);
    ctx.fillStyle = GOLD; ctx.fillText('PAD', px(-14), pz(16));
    ctx.fillStyle = '#3f9e58'; ctx.fillRect(px(52), pz(84), 8, 8); ctx.fillText('MARKET', px(46), pz(88));
    ctx.fillStyle = '#888'; ctx.fillRect(px(-3), pz(-49), 6 * 3.1, 3); ctx.fillText('BACKING BAY', px(-10), pz(-46));
    for (const p of s.parts) {
      ctx.save(); ctx.translate(px(p.x), pz(p.z)); ctx.rotate(-p.yaw);
      ctx.fillStyle = p.kind === 'tractor' ? '#14532d' : p.kind === 'dolly' ? '#555' : '#23232b';
      ctx.strokeStyle = GOLD; const L = (p.kind === 'tractor' ? 7.3 : p.kind === 'dolly' ? 2.2 : 8.5) * 3.1;
      ctx.fillRect(-4, -L / 2, 8, L); ctx.strokeRect(-4, -L / 2, 8, L); ctx.restore();
    }
    hud([['Speed', s.speed + ' m/s'], ['Air', s.psi + ' psi'], ['Loads', s.loads.join('/') + ' kg'], ['Coupled', s.coupled], ['Worst hitch', s.maxArt + '°'], ['Fuel', s.fuel + ' L'], ['Walk-around', s.walkDone ? 'DONE' : 'open'], ['Hash', s.hash]]);
    report('Kenworth Triple Bottom', sim.reportCard());
  };
  stopCurrent = loop((dt) => sim.step(dt, input()), draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['afrosphere-one'] = (m) => {
  scaffold(m, 'Start the engine and let her spool. Collective is the slider (or W/S); cyclic on the arrows; pedals Q/E. She sits lighter in ground effect and twists against the collective — pedal it out. Land her back on a pad, gently.', HELI_DISCLAIMER);
  const sim = new Helicopter(); const K = keys(); const touch = { col: 0, cycP: 0, cycR: 0, pedal: 0 };
  const c = $('#cs-controls');
  c.append(tapBtn('Start engine', () => sim.startEngine()), tapBtn('Cut engine', () => sim.stopEngine()));
  const row = document.createElement('div');
  row.append(
    holdBtn('COLLECTIVE ▲', () => touch.col = 0.25, () => touch.col = 0),
    holdBtn('COLLECTIVE ▼', () => touch.col = -0.25, () => touch.col = 0),
    holdBtn('◀ cyclic', () => touch.cycR = -1, () => touch.cycR = 0),
    holdBtn('▶ cyclic', () => touch.cycR = 1, () => touch.cycR = 0),
    holdBtn('NOSE ▼', () => touch.cycP = 1, () => touch.cycP = 0),
    holdBtn('NOSE ▲', () => touch.cycP = -1, () => touch.cycP = 0),
    holdBtn('PEDAL L', () => touch.pedal = -1, () => touch.pedal = 0),
    holdBtn('PEDAL R', () => touch.pedal = 1, () => touch.pedal = 0));
  c.append(row);
  const input = () => ({
    colDelta: (K.set.has('w') ? 0.3 : 0) + (K.set.has('s') ? -0.3 : 0) + touch.col,
    cycP: (K.set.has('arrowdown') ? 1 : 0) + (K.set.has('arrowup') ? -1 : 0) + touch.cycP,
    cycR: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.cycR,
    pedal: (K.set.has('q') ? -1 : 0) + (K.set.has('e') ? 1 : 0) + touch.pedal,
  });
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440); const s = sim.state();
    const gy = 380 - Math.min(24, s.agl) * 4;
    ctx.fillStyle = '#1d2b1d'; ctx.fillRect(0, 380, 720, 60);
    ctx.fillStyle = GOLD; ctx.fillRect(300, 376, 120, 5); ctx.fillText('KMKC PAD', 330, 396);
    ctx.fillStyle = '#23232b'; ctx.strokeStyle = GOLD;
    const hx = 360 + Math.max(-300, Math.min(300, s.x * 2)), hy = 380 - s.agl * 4 - 14;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(s.roll);
    ctx.fillRect(-26, -8, 52, 14); ctx.strokeRect(-26, -8, 52, 14);
    ctx.beginPath(); ctx.moveTo(-34, -14); ctx.lineTo(34, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -4); ctx.lineTo(52, -12); ctx.stroke(); ctx.restore();
    if (s.vrs) { ctx.fillStyle = '#ff9c8a'; ctx.fillText('SETTLING WITH POWER — unload and drive out', 200, 40); }
    hud([['AGL', s.agl + ' m'], ['Density alt', s.densityAltM + ' m'], ['σ', s.sigma], ['OAT', s.oatC + ' °C'], ['Rotor', Math.round(s.rotor * 100) + '%'], ['Collective', s.collective], ['Hover coll. here', s.hoverCollective], ['Ground effect', '×' + s.groundEffect], ['V/S', s.vy + ' m/s'], ['Drift', s.speed + ' m/s'], ['Fuel', s.fuel + ' L'], ['Hover time', s.hoverTime + ' s']]);
    report('Afrosphere One', sim.reportCard());
  };
  stopCurrent = loop((dt) => sim.step(dt, input()), draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['chamber-flight'] = (m) => {
  scaffold(m, 'Pick your aircraft and your weather, then fly the KMKC checkride: full power, rotate at Vr, climb out, work the pattern, land on the strip. Throttle W/S, stick on the arrows, rudder Q/E, F flaps, G gear, B brakes.', FLIGHT_DISCLAIMER);
  let ride = null; const K = keys(); const touch = { throttle: 0, pitch: 0, roll: 0, yaw: 0, brakes: false };
  const c = $('#cs-controls');
  const sel = document.createElement('select');
  for (const id of Object.keys(AIRCRAFT)) { const o = document.createElement('option'); o.value = id; o.textContent = AIRCRAFT[id].name; if (id === 'skylark') o.selected = true; sel.append(o); }
  const wx = document.createElement('select');
  for (const w of Object.values(WEATHERS)) { const o = document.createElement('option'); o.value = w.id; o.textContent = w.label; wx.append(o); }
  c.append(sel, wx, tapBtn('Start checkride', () => { ride = new Checkride(sel.value, { weather: wx.value }); }));
  const row = document.createElement('div');
  row.append(
    holdBtn('THROTTLE ▲', () => touch.throttle = 0.25, () => touch.throttle = 0),
    holdBtn('THROTTLE ▼', () => touch.throttle = -0.25, () => touch.throttle = 0),
    holdBtn('NOSE ▲', () => touch.pitch = 1, () => touch.pitch = 0),
    holdBtn('NOSE ▼', () => touch.pitch = -1, () => touch.pitch = 0),
    holdBtn('◀ BANK', () => touch.roll = -1, () => touch.roll = 0),
    holdBtn('BANK ▶', () => touch.roll = 1, () => touch.roll = 0),
    holdBtn('BRAKES', () => touch.brakes = true, () => touch.brakes = false),
    tapBtn('FLAPS', () => { if (ride) ride.jet.flaps = (ride.jet.flaps + 1) % 3; }),
    tapBtn('GEAR', () => { if (ride) ride.jet.gear = !ride.jet.gear; }));
  c.append(row);
  let lever = 0;
  const input = () => {
    lever = Math.max(0, Math.min(1, lever + ((K.set.has('w') ? 0.3 : 0) + (K.set.has('s') ? -0.3 : 0) + touch.throttle) / 60));
    return {
      throttle: lever,
      pitch: (K.set.has('arrowup') ? 1 : 0) + (K.set.has('arrowdown') ? -1 : 0) + touch.pitch,
      roll: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.roll,
      yaw: (K.set.has('q') ? -1 : 0) + (K.set.has('e') ? 1 : 0) + touch.yaw,
      brakes: K.set.has('b') || touch.brakes,
    };
  };
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    ctx.fillStyle = '#23232b'; ctx.fillRect(348, 20, 24, 400); ctx.strokeStyle = GOLD; ctx.strokeRect(348, 20, 24, 400);
    ctx.fillStyle = GOLD; ctx.fillText('KMKC 01', 336, 14);
    if (!ride) { ctx.fillStyle = CREAM; ctx.fillText('Start the checkride to roll.', 290, 220); hud([['Aircraft', sel.value]]); return; }
    const s = ride.state();
    const px = 360 + Math.max(-340, Math.min(340, s.pos.x / 6)), pz = 220 + Math.max(-200, Math.min(200, s.pos.z / 12));
    ctx.save(); ctx.translate(px, pz); ctx.rotate(s.heading); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore();
    hud([['Aircraft', s.name], ['Phase', s.phase], ['IAS', s.kt + ' kt'], ['AGL', s.aglFt + ' ft'], ['Throttle', s.throttle], ['Flaps', s.flaps], ['Gear', s.gear ? 'down' : 'up'], ['Stall', s.stall ? 'STALL' : '—'], ['Liftoff', s.liftoffKt ? s.liftoffKt + ' kt / ' + s.rollM + ' m' : '—']]);
    report('Chamber Flight checkride', ride.reportCard());
  };
  stopCurrent = loop((dt) => { if (ride) ride.step(dt, input()); }, draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['the-chair'] = (m) => {
  scaffold(m, 'The client is in the chair and the style is on the card. Comb the zone, then work it: drag across a row to stroke — fast strokes miss hair, heavy pressure with a bare blade nicks. Guards set the floor. The grade reads the head, not your intentions.', 'Fictional barbering simulator. Lengths, tools and grades are game abstractions.');
  let sim = null, clientStyle = 'mid_fade'; const c = $('#cs-controls');
  const styleSel = document.createElement('select');
  for (const id of Object.keys(STYLES)) { const o = document.createElement('option'); o.value = id; o.textContent = id.replace(/_/g, ' '); styleSel.append(o); }
  const toolSel = document.createElement('select');
  for (const t of ['clippers', 'shears', 'trimmer', 'razor', 'comb']) { const o = document.createElement('option'); o.value = t; o.textContent = t; toolSel.append(o); }
  const guardSel = document.createElement('select');
  for (const g of GUARDS) { const o = document.createElement('option'); o.value = g; o.textContent = 'guard ' + g + 'mm'; if (g === 3) o.selected = true; guardSel.append(o); }
  const press = document.createElement('input'); press.type = 'range'; press.min = 0; press.max = 100; press.value = 50;
  c.append(styleSel, toolSel, guardSel, document.createTextNode('pressure'), press,
    tapBtn('New client', () => { clientStyle = styleSel.value; sim = new ChairSim({ style: clientStyle }); }),
    tapBtn('Reference cut (watch a master)', () => { if (sim) { import('./barber-chair.js').then(B => { B.referenceCut(sim); }); } }));
  sim = new ChairSim({ style: clientStyle });
  // pointer strokes on the head chart
  let drag = null;
  const cellAt = (e) => { const r = canvas.getBoundingClientRect(); const x = (e.clientX - r.left) * (720 / r.width), y = (e.clientY - r.top) * (440 / r.height); const zone = Math.floor((y - 60) / 56); const sec = Math.floor((x - 90) / 58); return { zone, sec, x, y }; };
  const pd = (e) => { const { zone, sec } = cellAt(e); if (zone < 0 || zone > 4) return; drag = { zone, from: sec, last: performance.now(), x: e.clientX }; };
  const pm = (e) => { if (!drag) return; const { sec, x } = cellAt(e); drag.to = sec; drag.speedPx = Math.abs(e.clientX - drag.x); drag.x = e.clientX; };
  const pu = () => {
    if (!drag || !sim) { drag = null; return; }
    const speed = Math.max(0.3, Math.min(2, (drag.speedPx || 30) / 30));
    sim.stroke({ tool: toolSel.value, zone: drag.zone, from: Math.min(drag.from, drag.to ?? drag.from), to: Math.max(drag.from, drag.to ?? drag.from), speed, pressure: press.value / 100, guard: +guardSel.value, target: sim.target[drag.zone] });
    drag = null;
  };
  canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm); canvas.addEventListener('pointerup', pu);
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    ctx.fillStyle = CREAM; ctx.fillText('ZONE', 20, 44); ctx.fillText('head chart — length per section (mm), gold line = the style\u2019s target', 90, 44);
    const ZN = ['Temple', 'Low sides', 'Nape', 'Crown', 'Beard / outline'];
    for (let z = 0; z < 5; z++) {
      ctx.fillStyle = CREAM; ctx.fillText(ZN[z], 8, 60 + z * 56 + 34);
      for (let s = 0; s < 10; s++) {
        const len = sim.field[z][s], t = sim.target[z];
        const h = Math.max(3, len * 1.7);
        ctx.fillStyle = Math.abs(len - t) <= 1.6 ? '#3f9e58' : '#8a6d1f';
        ctx.fillRect(90 + s * 58, 60 + z * 56 + (44 - h), 50, h);
        ctx.fillStyle = GOLD; ctx.fillRect(90 + s * 58, 60 + z * 56 + (44 - t * 1.7), 50, 2);
        ctx.fillStyle = CREAM; ctx.font = '10px system-ui'; ctx.fillText(len.toFixed(0), 90 + s * 58 + 18, 60 + z * 56 + 52);
      }
    }
    ctx.font = '15px system-ui';
    const g = sim.grade();
    hud([['Style', clientStyle], ['Grade (live)', g.grade], ['Band', g.band], ['Strokes', g.strokes], ['Missed hairs', g.missed], ['Nicks', g.nicks], ['Edges', Math.round(g.edge * 100) + '%'], ['Chair time', g.timeSec + ' s']]);
    report('The Chair — ' + clientStyle.replace(/_/g, ' '), sim.reportCard());
  };
  stopCurrent = loop(() => {}, draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointermove', pm); canvas.removeEventListener('pointerup', pu); };
};

MOUNTS['truth-ave-crossing'] = (m) => {
  scaffold(m, 'Four lanes of Troost at 33rd, gaps that open and close. You walk — arrows or the pad. Getting across is the whole curriculum; near misses are counted, not forgiven.', 'Fictional street-crossing game. Real streets reward real patience: look both ways out there too.');
  const sim = new CrossingSim(); const K = keys(); const touch = { x: 0, z: 0 };
  const c = $('#cs-controls');
  c.append(
    holdBtn('◀', () => touch.x = -1, () => touch.x = 0), holdBtn('▲ CROSS', () => touch.z = 1, () => touch.z = 0),
    holdBtn('▼ BACK', () => touch.z = -1, () => touch.z = 0), holdBtn('▶', () => touch.x = 1, () => touch.x = 0));
  const input = () => ({ x: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.x, z: (K.set.has('arrowup') ? 1 : 0) + (K.set.has('arrowdown') ? -1 : 0) + touch.z });
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    const px = (x) => 360 + x * 13, pz = (z) => 220 - z * 16;
    ctx.fillStyle = '#1a1a20'; ctx.fillRect(0, pz(11.5), 720, pz(-11.5) - pz(11.5));
    ctx.strokeStyle = GOLD; ctx.setLineDash([8, 8]); for (const lz of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(0, pz(lz)); ctx.lineTo(720, pz(lz)); ctx.stroke(); } ctx.setLineDash([]);
    const card = sim.reportCard();
    for (const car of card.state.cars) { ctx.fillStyle = '#7a2d20'; ctx.fillRect(px(car.x) - 28, pz([ -7.5, -2.5, 2.5, 7.5][car.lane]) - 9, 56, 18); }
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(px(card.state.px), pz(card.state.pz), 7, 0, 7); ctx.fill();
    ctx.fillStyle = CREAM; ctx.fillText('near curb', 12, pz(-11) + 16); ctx.fillText('far curb — home', 12, pz(11) - 6);
    hud([['State', card.state.state], ['Time', sim.t.toFixed(1) + ' s'], ['Near misses', sim.nearMisses], ['Score', card.score ?? '—']]);
    report('Truth Ave — Crossing at 33rd', card);
  };
  stopCurrent = loop((dt) => sim.step(dt, input()), draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['truth-ave-underpass'] = (m) => {
  scaffold(m, 'Stack the load by hand — every crate is height you carry — then drive the Independence Ave underpass. 3.35 m of bridge; the bridge does not move. Keys: W/S throttle, A/D steer.', 'Fictional driving game. Clearance signs in the real world are not suggestions.');
  const sim = new UnderpassSim(); const K = keys(); const touch = { throttle: 0, steer: 0 };
  const c = $('#cs-controls');
  c.append(tapBtn('Stack a crate', () => sim.stack()), tapBtn('Unstack', () => sim.unstack()), tapBtn('Roll', () => sim.roll()));
  const row = document.createElement('div');
  row.append(holdBtn('▲ Throttle', () => touch.throttle = 1, () => touch.throttle = 0), holdBtn('◀', () => touch.steer = -1, () => touch.steer = 0), holdBtn('▶', () => touch.steer = 1, () => touch.steer = 0), holdBtn('▼ Brake/reverse', () => touch.throttle = -1, () => touch.throttle = 0));
  c.append(row);
  const input = () => ({ throttle: (K.set.has('w') ? 1 : 0) + (K.set.has('s') ? -1 : 0) + touch.throttle, steer: (K.set.has('a') ? -1 : 0) + (K.set.has('d') ? 1 : 0) + touch.steer });
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    const px = (x) => 360 + x * 26, pz = (z) => 400 - (z + 30) * 4.6;
    ctx.fillStyle = '#23232b'; ctx.fillRect(px(-4.6), pz(3.2), 9.2 * 26, (6.4) * 4.6);
    ctx.strokeStyle = '#ff9c8a'; ctx.strokeRect(px(-4.6), pz(3.2), 9.2 * 26, 6.4 * 4.6);
    ctx.fillStyle = '#ff9c8a'; ctx.fillText('UNDERPASS — 3.35 m', px(-4.4), pz(5.4));
    ctx.fillStyle = GOLD; ctx.save(); ctx.translate(px(sim.x), pz(sim.z)); ctx.rotate(-(sim.yaw - Math.PI)); ctx.fillRect(-7, -16, 14, 32); ctx.fillStyle = '#8a6d1f'; for (let i = 0; i < sim.crates; i++) ctx.fillRect(-6, -14 + i * 7, 12, 6); ctx.restore();
    const card = sim.reportCard();
    hud([['State', sim.state], ['Crates', sim.crates], ['Load height', sim.loadHeight.toFixed(2) + ' m'], ['Speed', sim.speed.toFixed(1) + ' m/s'], ['Scrapes', sim.scrapes], ['Score', card.score ?? '—']]);
    report('Truth Ave — the Low Bridge', card);
  };
  stopCurrent = loop((dt) => sim.step(dt, input()), draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['court-evidence'] = (m) => {
  scaffold(m, 'The intake table, worked by hand: grab an item off the belt, inspect it (hold — it takes the time it takes), seal it, shelve it in its case bay. Flagged items — broken seals — get inspected and quarantined, never shelved. Custody breaks are things your hands did.', 'Fictional evidence-handling game; invented workflow, no real procedure is taught.');
  canvas.style.display = 'none';
  const sim = new EvidenceSim(); const dom = $('#cs-dom');
  const render = () => {
    dom.innerHTML = '';
    const held = document.createElement('div'); held.className = 'cs-item';
    held.innerHTML = sim.held ? `<span>Holding: <b>#${sim.held.id} ${sim.held.kind}</b> — bay ${sim.held.bay}${sim.held.flagged ? ' · <span class="cs-flag">SEAL BROKEN</span>' : ''} · ${sim.held.state}${sim.held.sealed ? ' · sealed' : ''}</span>` : '<span>Hands empty. The belt provides.</span>';
    dom.append(held);
    const acts = document.createElement('div'); acts.className = 'cs-controls';
    acts.append(
      tapBtn('Inspect (hold)', () => sim.inspect()),
      tapBtn('Seal', () => sim.seal()),
      ...BAYS.map(b => tapBtn('Shelve: ' + b, () => sim.shelve(b))),
      tapBtn('Quarantine', () => sim.quarantine()));
    dom.append(acts);
    for (const it of sim.belt) {
      const row = document.createElement('div'); row.className = 'cs-item';
      row.innerHTML = `<span>#${it.id} — ${it.kind} · bay ${it.bay}${it.flagged ? ' · <span class="cs-flag">seal looks broken</span>' : ''}</span>`;
      row.append(tapBtn('Grab', () => { sim.grab(it.id); render(); }));
      dom.append(row);
    }
    hud([['Shelved', sim.shelved], ['Quarantined', sim.quarantined], ['Custody breaks', sim.breaks], ['Done', sim.done ? 'YES' : 'running']]);
    report('Yard Court — Evidence Handling', sim.reportCard());
  };
  stopCurrent = loop((dt) => { sim.step(dt); render(); }, () => {});
};

MOUNTS['trial-actions'] = (m) => {
  scaffold(m, 'A trial, worked: call your witnesses in your order (one lands harder after the exhibit they corroborate), present exhibits inside their testimony windows, and object inside the flash when an improper question lands. The verdict is computed from the record you build.', 'Fictional courtroom game; invented procedure for play, no legal advice or real process is given.');
  canvas.style.display = 'none';
  const sim = new TrialSim(); const dom = $('#cs-dom');
  const render = () => {
    dom.innerHTML = '';
    const head = document.createElement('div'); head.className = 'cs-item';
    head.innerHTML = `<span>Phase: <b>${sim.phase}</b>${sim.current ? ` — ${sim.current.name} testifying (strength ${sim.current.strength.toFixed(2)}${sim.current.boosted ? ', boosted by their exhibit' : ''})` : ''} · Record: <b>${sim.record.toFixed(2)}</b>${sim.verdict ? ` · Verdict: <b>${sim.verdict}</b>` : ''}</span>`;
    dom.append(head);
    if (sim.objection) { const o = document.createElement('div'); o.className = 'cs-item'; o.innerHTML = '<span class="cs-flag">IMPROPER QUESTION — object now!</span>'; dom.append(o); }
    const acts = document.createElement('div'); acts.className = 'cs-controls';
    acts.append(
      tapBtn('OBJECT', () => sim.object()),
      ...[{ id: 'neighbor', n: 'Call the Neighbor' }, { id: 'officer', n: 'Call the Officer' }, { id: 'clerk', n: 'Call the Records Clerk' }].map(w => tapBtn(w.n, () => sim.call(w.id))),
      tapBtn('Present the Photograph', () => sim.present('photo')),
      tapBtn('Present the Ledger Page', () => sim.present('ledger')));
    dom.append(acts);
    hud([['Objections won', sim.objectionsWon], ['Missed', sim.objectionsMissed], ['Record', sim.record.toFixed(2)], ['Verdict', sim.verdict || '—']]);
    report('Yard Court — Trial Actions', sim.reportCard());
  };
  stopCurrent = loop((dt) => { sim.step(dt); render(); }, () => {});
};

MOUNTS['kmkc-walkaround'] = (m) => {
  scaffold(m, 'Walk the Skylark and work each station with your hands — the findings are in the world, not in a list: the nest only shows if you open the cowl. What you find, you handle. Then call for the runup. Arrows to walk, Work at a station.', KMKC_DISCLAIMER);
  const sim = new WalkaroundSim(); const K = keys(); const touch = { x: 0, z: 0 };
  const c = $('#cs-controls');
  c.append(tapBtn('Work this station', () => sim.work()), tapBtn('Remedy the finding here', () => sim.remedy()), tapBtn('Call for the runup (depart)', () => sim.depart()));
  const pad = document.createElement('div');
  pad.append(holdBtn('◀', () => touch.x = -1, () => touch.x = 0), holdBtn('▲', () => touch.z = -1, () => touch.z = 0), holdBtn('▼', () => touch.z = 1, () => touch.z = 0), holdBtn('▶', () => touch.x = 1, () => touch.x = 0));
  c.append(pad);
  const input = () => ({ x: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.x, z: (K.set.has('arrowup') ? -1 : 0) + (K.set.has('arrowdown') ? 1 : 0) + touch.z });
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    const px = (x) => 360 + x * 26, pz = (z) => 220 + z * 15;
    ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.ellipse(px(0), pz(0), 30, 130, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(-7), pz(-1)); ctx.lineTo(px(7), pz(-1)); ctx.stroke();
    for (const s of [{ id: 'prop', x: 0, z: -6 }, { id: 'cowl', x: 2.5, z: -4 }, { id: 'wing-l', x: -6, z: 0 }, { id: 'tire', x: -2, z: 2 }, { id: 'sump', x: 3, z: 3 }, { id: 'tail', x: 0, z: 7 }]) {
      ctx.fillStyle = sim.done.has(s.id) ? '#3f9e58' : '#8a6d1f'; ctx.beginPath(); ctx.arc(px(s.x), pz(s.z), 8, 0, 7); ctx.fill();
      ctx.fillStyle = CREAM; ctx.fillText(s.id, px(s.x) + 11, pz(s.z) + 4);
    }
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(px(sim.x), pz(sim.z), 6, 0, 7); ctx.fill();
    const near = sim.near;
    hud([['Stations done', sim.done.size + ' / 6'], ['At', near ? near.name : '—'], ['Findings open', [...sim.found].join(', ') || 'none'], ['Cleared', [...sim.cleared].join(', ') || 'none'], ['Runup', sim.runup ? (sim.runup.rough ? 'ROUGH' : 'CLEAN') : '—']]);
    report('KMKC — the Walkaround', sim.reportCard());
  };
  stopCurrent = loop((dt) => sim.step(dt, input()), draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['kmkc-tower'] = (m) => {
  scaffold(m, 'Live traffic on the scope. Tap a callsign to work it, then give it a heading, an altitude and a speed, and fly it down the funnel across the threshold — slow and low inside the window. Separation is 3 km at the same altitude; the scope keeps score the way the sky would.', KMKC_DISCLAIMER);
  const sim = new TowerSim(); let selected = null;
  const c = $('#cs-controls');
  const csSel = document.createElement('select'); c.append(csSel);
  const vec = (label, fn) => tapBtn(label, () => { if (selected) fn(selected); });
  const cur = () => sim.traffic.find(a => a.cs === selected);
  c.append(
    vec('HDG ◀ 15°', (cs) => { const a = cur(); sim.vector(cs, { hdg: a.hdg - 0.26 }); }),
    vec('HDG ▶ 15°', (cs) => { const a = cur(); sim.vector(cs, { hdg: a.hdg + 0.26 }); }),
    vec('ALT ▼ 150', (cs) => { const a = cur(); sim.vector(cs, { alt: a.alt - 150 }); }),
    vec('ALT ▲ 150', (cs) => { const a = cur(); sim.vector(cs, { alt: a.alt + 150 }); }),
    vec('SPD ▼ 6', (cs) => { const a = cur(); sim.vector(cs, { spd: a.spd - 6 }); }),
    vec('SPD ▲ 6', (cs) => { const a = cur(); sim.vector(cs, { spd: a.spd + 6 }); }),
    vec('DIRECT THRESHOLD', (cs) => { const a = cur(); sim.vector(cs, { hdg: Math.atan2(0 - a.x, -(-46 - a.z)) }); }));
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    const px = (x) => 360 + x * 5.6, pz = (z) => 220 + z * 3.4;
    ctx.strokeStyle = '#33333d'; for (const r of [60, 120, 180]) { ctx.beginPath(); ctx.arc(px(0), pz(0), r, 0, 7); ctx.stroke(); }
    ctx.fillStyle = GOLD; ctx.fillRect(px(0) - 3, pz(-46) - 8, 6, 16); ctx.fillText('THR 01', px(0) + 8, pz(-46));
    csSel.innerHTML = sim.traffic.filter(a => !a.landed).map(a => `<option ${a.cs === selected ? 'selected' : ''}>${a.cs}</option>`).join('') || '<option>—</option>';
    if (!selected && sim.traffic.length) selected = sim.traffic[0].cs;
    for (const a of sim.traffic) {
      if (a.landed) continue;
      ctx.fillStyle = a.cs === selected ? GOLD : CREAM;
      ctx.save(); ctx.translate(px(a.x), pz(a.z)); ctx.rotate(a.hdg); ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.fillText(`${a.cs} ${Math.round(a.alt)}m ${Math.round(a.spd)}`, px(a.x) + 9, pz(a.z));
    }
    hud([['Landed', sim.landed + ' / ' + sim.goal], ['Violations', sim.violations], ['Working', selected || '—'], ['Selected alt/spd', cur() ? Math.round(cur().alt) + ' m / ' + Math.round(cur().spd) + ' m/s' : '—']]);
    report('KMKC — the Tower', sim.reportCard());
  };
  csSel.addEventListener('change', () => { selected = csSel.value; });
  stopCurrent = loop((dt) => sim.step(dt), draw);
};

MOUNTS['rec-deck'] = (m) => {
  scaffold(m, 'The five-point checklist is worked, not recited: walk to each point and do it — latch the gate, test the water, call the office, take the chair, hang the ring. Open early with a critical undone and the session ends on the deck: a save, not a failure. Then watch the water, get to the rail, spot the tired swimmer, and throw true.', 'Fictional pool-deck game; the checklist mirrors the habit, not a certification.');
  const sim = new DeckSim(); const K = keys(); const touch = { x: 0, z: 0 };
  const c = $('#cs-controls');
  c.append(tapBtn('Work this point', () => sim.work()), tapBtn('Open the session', () => sim.openSession()), tapBtn('SPOT (at the rail)', () => sim.spot()), tapBtn('Throw the ring at the swimmer', () => { if (sim.distressed) sim.throwRing(sim.distressed.x); }));
  const pad = document.createElement('div');
  pad.append(holdBtn('◀', () => touch.x = -1, () => touch.x = 0), holdBtn('▲', () => touch.z = -1, () => touch.z = 0), holdBtn('▼', () => touch.z = 1, () => touch.z = 0), holdBtn('▶', () => touch.x = 1, () => touch.x = 0));
  c.append(pad);
  const input = () => ({ x: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.x, z: (K.set.has('arrowup') ? -1 : 0) + (K.set.has('arrowdown') ? 1 : 0) + touch.z });
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    const px = (x) => 360 + x * 17, pz = (z) => 200 + z * 17;
    ctx.fillStyle = '#14405e'; ctx.fillRect(px(-13), pz(-1), 26 * 17, 10 * 17);
    ctx.strokeStyle = GOLD; ctx.strokeRect(px(-16), pz(-11), 32 * 17, 13 * 17);
    for (const p of [{ id: 'gate', x: -14, z: -8 }, { id: 'water', x: 0, z: -8 }, { id: 'office', x: 14, z: -8 }, { id: 'chair', x: 10, z: 0 }, { id: 'ring', x: -10, z: 0 }]) {
      ctx.fillStyle = sim.checks.has(p.id) ? '#3f9e58' : '#8a6d1f'; ctx.beginPath(); ctx.arc(px(p.x), pz(p.z), 8, 0, 7); ctx.fill();
      ctx.fillStyle = CREAM; ctx.fillText(p.id, px(p.x) + 11, pz(p.z) + 4);
    }
    for (const s of sim.swimmers) { ctx.fillStyle = s.tired ? '#ff9c8a' : CREAM; ctx.beginPath(); ctx.arc(px(s.x), pz(s.z), 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(px(sim.x), pz(sim.z), 6, 0, 7); ctx.fill();
    hud([['Checklist', sim.checks.size + ' / 5'], ['At', sim.nearPoint ? sim.nearPoint.name : '—'], ['Session', sim.ended || (sim.open ? 'OPEN' : 'closed')], ['Spot latency', sim.spotLatency === null ? '—' : sim.spotLatency.toFixed(1) + ' s'], ['Rescued', sim.rescued ? 'YES' : '—']]);
    report('The Rec on Swope — Deck Actions', sim.reportCard());
  };
  stopCurrent = loop((dt) => sim.step(dt, input()), draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); };
};

MOUNTS['discovery-flight'] = (m) => {
  scaffold(m, 'The classic intro flight out of Wheeler Downtown Airport, flown by a citizen pilot. GUEST mode: ride along — the pilot works the walkaround and flies the circuit while the city goes by. FIRST LESSON: you work the walkaround, then the controls are yours with the pilot instructing — drift and she cues you; leave the approach tolerances and she takes the landing, as briefed.', DISCOVERY_DISCLAIMER);
  let flight = null, mode = 'guest'; const K = keys(); const touch = { throttle: 0, pitch: 0, roll: 0, walkX: 0, walkZ: 0 };
  const voice = new DiscoveryVoice(); // the flight, fully narrated (discovery-narration.js)
  const c = $('#cs-controls');
  const modeSel = document.createElement('select');
  modeSel.innerHTML = '<option value="guest">Guest — ride along</option><option value="lesson">First lesson — dual controls</option>';
  c.append(modeSel, tapBtn('Begin (walkaround)', () => { mode = modeSel.value; flight = new DiscoveryFlight({ mode }); voice.wake(); attachDiscoveryVoice(flight, voice); }),
    tapBtn('Work station / remedy', () => { if (flight) { const w = flight.work(); if (!w.ok) flight.remedy(); } }),
    tapBtn('Start flight', () => { if (flight) { const r = flight.startFlight(); if (!r.ok) $('#cs-ledger-note').textContent = r.note; } }));
  const pad = document.createElement('div');
  pad.append(
    holdBtn('THR ▲', () => touch.throttle = 0.25, () => touch.throttle = 0), holdBtn('THR ▼', () => touch.throttle = -0.25, () => touch.throttle = 0),
    holdBtn('NOSE ▲', () => touch.pitch = 1, () => touch.pitch = 0), holdBtn('NOSE ▼', () => touch.pitch = -1, () => touch.pitch = 0),
    holdBtn('◀ BANK/WALK', () => { touch.roll = -1; touch.walkX = -1; }, () => { touch.roll = 0; touch.walkX = 0; }),
    holdBtn('BANK/WALK ▶', () => { touch.roll = 1; touch.walkX = 1; }, () => { touch.roll = 0; touch.walkX = 0; }));
  c.append(pad);
  let lever = 0;
  const input = () => {
    if (!flight) return {};
    if (flight.phase === 'preflight') return { x: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.walkX, z: (K.set.has('arrowup') ? -1 : 0) + (K.set.has('arrowdown') ? 1 : 0) + touch.walkZ };
    lever = Math.max(0, Math.min(1, lever + ((K.set.has('w') ? 0.3 : 0) + (K.set.has('s') ? -0.3 : 0) + touch.throttle) / 60));
    return { throttle: lever, pitch: (K.set.has('arrowup') ? 1 : 0) + (K.set.has('arrowdown') ? -1 : 0) + touch.pitch, roll: (K.set.has('arrowleft') ? -1 : 0) + (K.set.has('arrowright') ? 1 : 0) + touch.roll, yaw: 0, brakes: false };
  };
  const draw = () => {
    ctx.clearRect(0, 0, 720, 440);
    ctx.fillStyle = '#23232b'; ctx.fillRect(348, 20, 24, 120); ctx.strokeStyle = GOLD; ctx.strokeRect(348, 20, 24, 120); ctx.fillStyle = GOLD; ctx.fillText('KMKC', 340, 14);
    if (!flight) { ctx.fillStyle = CREAM; ctx.fillText('Pick a mode and begin — the walkaround comes first, as it should.', 190, 220); return; }
    const px = (x) => 360 + x / 16, pz = (z) => 220 + z / 16;
    for (const wp of DISCOVERY_ROUTE) { ctx.fillStyle = flight.visited.includes(wp.id) ? '#3f9e58' : GOLD; ctx.beginPath(); ctx.arc(px(wp.x), pz(wp.z), 6, 0, 7); ctx.fill(); ctx.fillStyle = CREAM; ctx.fillText(wp.name, px(wp.x) + 9, pz(wp.z) + 4); }
    const j = flight.jet;
    ctx.save(); ctx.translate(px(j.pos.x), pz(j.pos.z)); ctx.rotate(j.heading); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore();
    const last = flight.log[flight.log.length - 1];
    hud([['Mode', flight.mode], ['Phase', flight.phase], ['Preflight', flight.walk.done.size + ' / 6 stations'], ['Visited', flight.visited.join(' → ') || '—'], ['AGL', Math.round(j.agl * 3.28084) + ' ft'], ['Takeovers', flight.takeovers], ['Pilot says', last ? last.text : '—']]);
    report('Discovery Flight — Wheeler Downtown Airport', flight.reportCard());
    const log = flight.flightLog();
    $('#cs-session').textContent = 'FLIGHT LOG — ' + log.experience + '\n' + log.log.map(e => `[${e.t}s] ${e.who}: ${e.text}`).join('\n');
  };
  stopCurrent = loop((dt) => { if (flight) flight.step(dt, input()); }, draw);
  const prev = stopCurrent; stopCurrent = () => { prev(); K.release(); voice.stop(); };
};

// ---------------------------------------------------------------------------
// BOOT — tabs for every hosted machine; the registry is the source.
// Machines with their own shipped pages (Sky Run, Apex 300, the dump
// truck) are listed in the registry with their own primary routes.
const HOSTED = ['kenworth-triples', 'afrosphere-one', 'chamber-flight', 'discovery-flight', 'the-chair', 'truth-ave-crossing', 'truth-ave-underpass', 'court-evidence', 'trial-actions', 'kmkc-walkaround', 'kmkc-tower', 'rec-deck'];
const tabsEl = $('#cs-tabs');
for (const id of HOSTED) {
  const mm = machineById(id); if (!mm) continue;
  const b = document.createElement('button'); b.dataset.id = id; b.textContent = mm.name;
  b.addEventListener('click', () => MOUNTS[id](mm));
  tabsEl.append(b);
}
const wanted = new URLSearchParams(location.search).get('machine');
const first = HOSTED.includes(wanted) ? wanted : HOSTED[0];
MOUNTS[first](machineById(first));
credits();
