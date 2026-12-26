/** GULF FLEET — the table. Rules and Howard's aim are in fleet-core.js. */
import { THREE, has3D, LOW, STILL } from './walk-kit.js';
import * as F from './fleet-core.js';
import { createFleetOcean, createFleetLiners, FLEET_HORIZON, FLEET_SUN } from './fleet-ocean.js';
import { FleetAudio } from './fleet-audio.js';
import { narrate, soundOn, setSound } from './fleet-narration.js';
const $ = (id) => document.getElementById(id); let splash = () => {}, two = false, boards, turn = 0, phase = 'setup', facts = 0;
const TALK = { hit: ['That was the buffet.', 'I felt that one in the piano.', 'Lucky. Do it again.'], miss: ['Water.', 'You woke a dolphin.', 'I moved. No I didn\u2019t.'], mine: ['I hear plates.', 'That\u2019s one of yours.'], open: 'Place your ships. Tap one to turn it, or shuffle.' };
const pick = (l) => l[Math.floor(Math.random() * l.length)], say = (t) => { $('msg').textContent = t; };
/** Pick one of Howard's lines and speak it too: clip group + the same index. */
const pickN = (l, group) => { const i = Math.floor(Math.random() * l.length); narrate(group + i); return l[i]; };
const SUNK_CLIP = { 'Empress of the Vine': 'sunk-empress', 'Paseo Princess': 'sunk-paseo', 'Midnight Buffet': 'sunk-buffet', 'Second Seating': 'sunk-seating', 'Lido Deck': 'sunk-lido' };
const cells = [$('foe'), $('me')].map((el, w) => Array.from({ length: 100 }, (_, i) => { const b = document.createElement('button'); b.addEventListener('click', () => (w ? spin(i) : shoot(i))); el.append(b); return b; }));
// Presentation only: never attach an unrevealed opponent vessel's identity or shape.
function fleetCellView(board, i, own) {
  const shot = board.shots.get(i);
  const ship = board.ships.find(q => q.cells.includes(i));
  const cls = ship?.sunk ? 'sunk' : shot ? 'hit' : shot === false ? 'miss' : own && ship ? 'ship' : '';
  let shape = '', name = '';
  if (own && ship) {
    const j = ship.cells.indexOf(i);
    shape = (ship.down ? 'v' : 'h') + (j === 0 ? '-start' : j === ship.cells.length - 1 ? '-end' : '-mid');
    name = ship.name;
  }
  return {cls, shape, name, mark: cls === 'sunk' ? '⊗' : cls === 'hit' ? '✕' : cls === 'miss' ? '•' : ''};
}
function draw() {
  const mine = boards[turn], foe = boards[1 - turn];
  [foe, mine].forEach((b, w) => cells[w].forEach((c, i) => {
    const {cls, shape, name, mark} = fleetCellView(b, i, w === 1);
    c.className = cls;
    c.textContent = mark;
    if (shape) c.dataset.hull = shape; else delete c.dataset.hull;
    c.disabled = w ? phase !== 'setup' || !name : phase !== 'play' || b.shots.has(i);
    c.setAttribute('aria-label', F.label(i) + (cls ? ', ' + cls : '') + (name ? ', ' + name : ''));
  }));
  $('setup').hidden = phase !== 'setup'; $('t-foe').textContent = two ? `Player ${2 - turn}’s water` : 'Howard’s water'; $('t-me').textContent = two ? `Player ${turn + 1}’s ships` : 'Your water';
}
function spin(i) { if (phase !== 'setup') return; const b = boards[turn], s = b.ships.find((q) => q.cells.includes(i)); if (!s) return; b.ships = b.ships.filter((q) => q !== s); for (let k = 0; k < s.cells.length; k++) for (const at of [s.cells[k] - k * (s.down ? 1 : 10), s.cells[0] - k * (s.down ? 1 : 10)]) if (b.put(s.k, at, !s.down)) return draw(); b.ships.push(s); say('No room to turn that one.'); narrate('noroom'); }
function fresh(t) { two = t; boards = [new F.Board().random(), new F.Board().random()]; turn = 0; phase = 'setup'; facts = 0; $('fact').textContent = ''; say((two ? 'Player 1. ' : '') + TALK.open); narrate('intro'); draw(); }
function pass(text, then) { $('pass-t').textContent = text; $('pass').hidden = false; $('game').inert = true; $('ready').onclick = () => { $('pass').hidden = true; $('game').inert = false; then(); }; $('ready').focus(); }
$('sail').addEventListener('click', () => { FleetAudio.bell(); if (two && turn === 0) return pass('Player 2, place your ships', () => { turn = 1; say('Player 2. ' + TALK.open); narrate('p2setup'); draw(); }); if (two) return pass('Player 1 fires first', () => { turn = 0; phase = 'play'; say('Player 1, call your shot.'); narrate('p1fires'); draw(); }); phase = 'play'; say('Call your shot. Howard is already writing his down.'); narrate('sail'); draw(); });
$('shuffle').addEventListener('click', () => { FleetAudio.ping(); boards[turn].random(); draw(); }); $('new').addEventListener('click', () => fresh(false)); $('two').addEventListener('click', () => fresh(true));
const paintSound = () => { $('sound').textContent = soundOn() ? 'Sound: on' : 'Sound: off'; };
$('sound').addEventListener('click', () => { setSound(!soundOn()); paintSound(); if (soundOn()) FleetAudio.click(); });
paintSound();
function told(r) { if (!r.sunk) return ''; FleetAudio.sinking(); narrate(SUNK_CLIP[r.sunk.name]); $('fact').textContent = F.FACTS[facts++ % F.FACTS.length]; return ` ${r.sunk.name} is going down. Everybody made the lifeboats.`; }
function shoot(i) {
  if (phase !== 'play') return; const r = boards[1 - turn].fire(i); if (!r) return; FleetAudio.fire(); splash(r.hit); FleetAudio.impact(r.hit); if (r.over) { phase = 'over'; FleetAudio.victory(); narrate(two ? 'pwin' + (turn + 1) : 'victory', r.sunk ? 3200 : 0); draw(); return say(two ? `Player ${turn + 1} has the Gulf.` : `You have the Gulf.${told(r)} Howard is in the last lifeboat, taking tickets.`); }
  if (two) { phase = 'wait'; draw(); say((r.hit ? 'Hit.' : 'Miss.') + told(r)); return setTimeout(() => pass(`Player ${2 - turn}\u2019s turn`, () => { turn = 1 - turn; phase = 'play'; say(`Player ${turn + 1}, call your shot.`); draw(); }), 1300); }
  phase = 'wait'; draw(); const first = r.sunk ? told(r).trim() : r.hit ? `Hit. \u201c${pickN(TALK.hit, 'hit')}\u201d` : `\u201c${pickN(TALK.miss, 'miss')}\u201d`; say(first); setTimeout(() => { if (phase !== 'wait' || two) return; FleetAudio.fire(); const q = boards[0].fire(F.howardAims(boards[0])); splash(q.hit); FleetAudio.impact(q.hit); phase = q.over ? 'over' : 'play'; if (q.over) { FleetAudio.defeat(); narrate('defeat', q.sunk ? 3200 : 0); } draw(); say(q.over ? 'Howard has the Gulf. He also has the late seating.' : `Howard calls ${F.label(q.i)}: ${q.hit ? 'hit. \u201c' + pickN(TALK.mine, 'mine') + '\u201d' : 'miss.'}${told(q)} Your shot.`); }, STILL ? 300 : 1100);
}
fresh(false); window.Fleet = { get boards() { return boards; }, get phase() { return phase; }, shoot, F };
/* the sea behind the table: the game plays the same without it */
if (has3D(false)) {
const R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !LOW }); R.setPixelRatio(Math.min(devicePixelRatio, LOW ? .80 : 1.25)); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 400); scene.background = new THREE.Color(FLEET_HORIZON); scene.fog = new THREE.Fog(FLEET_HORIZON, 60, 260); scene.add(new THREE.HemisphereLight(0xffe3c0, 0x29515e, 1.4)); const sun = new THREE.DirectionalLight(0xffd4a9, 1.7); sun.position.set(...FLEET_SUN); scene.add(sun);
// Keep a conservative automatic tier until physical-device GPU/thermal tests are available.
const compact = LOW || new URLSearchParams(location.search).get('quality') !== 'high';
const uT = { value: 0 }, {sky,water} = createFleetOcean(THREE,uT,compact); scene.add(sky,water);
const liners = createFleetLiners(THREE,compact); scene.add(...liners);
const jet = new THREE.Mesh(new THREE.ConeGeometry(2, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide })); scene.add(jet); let jt = 9; splash = (hit) => { jt = 0; const l = liners[Math.floor(Math.random() * 3)]; jet.material.color.setHex(hit ? 0xffa63d : 0xe9fbff); jet.position.set(l.position.x + (hit ? 0 : 16), 0, l.position.z + (hit ? 4 : 12)); };
let last = performance.now(), hasDrawn = false, lastJet = false;
R.domElement.addEventListener('webglcontextrestored', () => { hasDrawn = false; });
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!STILL) uT.value += dt; jt += dt; const k = Math.min(1, jt / 1.4); jet.scale.set(1 + (STILL ? 0 : k), Math.max(0.01, STILL ? 3 : 16 * Math.sin(k * Math.PI)), 1 + (STILL ? 0 : k)); jet.material.opacity = 0.75 * (1 - k); jet.visible = jt < 1.4; liners.forEach((l, i) => { l.position.y = -0.6 + Math.sin(uT.value * 0.7 + i) * 0.25; l.rotation.z = Math.sin(uT.value * 0.5 + i) * 0.012; }); cam.position.set(0, 9, 12); cam.lookAt(0, 6, -60); const pr = R.getPixelRatio(); let resized = false; if (cam.aspect !== innerWidth / innerHeight || R.domElement.width !== Math.floor(innerWidth * pr)) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight, false); resized = true; }
// Avoid redrawing an unchanged full-screen sea under reduced motion.
if (!STILL || !hasDrawn || resized || jet.visible || lastJet) { R.render(scene, cam); hasDrawn = true; } lastJet = jet.visible; requestAnimationFrame(frame); } requestAnimationFrame(frame);
}
