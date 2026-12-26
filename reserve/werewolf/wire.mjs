// Puts reserve werewolf nights into the live game's own files. The reserve test wires a copy in memory; a preview wires a copy of the
// repository; the weekly release worker runs   node reserve/werewolf/wire.mjs ldn 2 --write
// The first one also teaches the engine to choose a night: /casino-floor/truth-ave.html?city=ldn&night=2. No night, or one that isn't
// there, is night 1, exactly as it was. A night is only downloaded by somebody who asked for it. Running this twice changes nothing.
import {copyFileSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), F = 'axiom0-casino/floor/', two = (n) => String(n).padStart(2, '0');
export const FILES = Object.freeze({city: F + 'truth-ave-city.js', tour: F + 'werewolf-tour.js', atlas: F + 'truth-ave-atlas.js', game: F + 'truth-ave.js', world: F + 'london-nightmare.js', hub: F + 'werewolf.html', build: 'deploy/build-casino.mjs', voices: 'deploy/narrate-lines.mjs'});
export const file = (city, n) => `werewolf-${city}-night-${two(n)}.js`;
/** Every night in the reserve, in the order they were built: [city, night]. */
export const NIGHTS = readdirSync(HERE).map((f) => /^werewolf-([a-z]{3})-night-(\d+)\.js$/.exec(f)).filter(Boolean).map((m) => [m[1], +m[2]]).sort((a, b) => a[1] - b[1] || ['ldn', 'dxb', 'cpt', 'tyo', 'anc'].indexOf(a[0]) - ['ldn', 'dxb', 'cpt', 'tyo', 'anc'].indexOf(b[0]));
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
/** What the engine needs once, for any number of nights. */
function engine(o) {
  if (o.city.includes('export const NIGHT_FILES')) return o; o = {...o};
  o.tour = o.tour.trimEnd() + `\n\n/** One more night in a city that already has one (werewolf-<city>-night-NN.js): the same shape, its own streets, and its own rule. */\nexport function nightCity(makeCity, overseasLinks, m) {\n  const c = m.NIGHT, made = city(makeCity, overseasLinks, c);\n  if (made.leftHand) { const [a, b] = made.transit; [a.lane, b.lane] = [b.lane, a.lane]; for (const t of made.transit.slice(2)) t.lane -= 8; }\n  return { ...made, base: c.base, night: c.night, ways: c.ways, credit: c.credit, Toll: m.Toll || null, TOLL: m.TOLL || null, Rule: m.Rule || null, SAY: m.SAY || null };\n}\n`;
  o.city = swap(o.city, "import { tourCities } from './werewolf-tour.js';", "import { tourCities, nightCity } from './werewolf-tour.js';", 'city import');
  o.city = swap(o.city, 'export const CITY = pick();', `/** Released nights beyond the first: ?city=ldn&night=2. Only somebody who asks for one downloads it; anything else is night 1. */\nexport const NIGHT_FILES = Object.freeze({});\nasync function nightOf(c) {\n  try { const n = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('night') : null, f = n && NIGHT_FILES[c.id + '-' + n]; return f ? nightCity(makeCity, overseasLinks, await import(f)) : c; }\n  catch (err) { console.warn('[night] ', err.message); return c; }\n}\nexport const CITY = await nightOf(pick());`, 'pick');
  o.atlas = swap(o.atlas, 'else if (localCityWays[CITY.id]) this._buildLocalSurfaceStreets(localCityWays[CITY.id]);', 'else if (CITY.ways || localCityWays[CITY.id]) this._buildLocalSurfaceStreets(CITY.ways || localCityWays[CITY.id]);', 'streets');
  let g = swap(o.game, "anc: 'werewolf-in-anchorage' }[CITY.id];", "anc: 'werewolf-in-anchorage' }[CITY.base || CITY.id];", 'policy');
  g = swap(g, "  if (capeTownLocal) {\n", "  if (CITY.ways) $('kc-credit').textContent = CITY.credit;\n  else if (capeTownLocal) {\n", 'credit');
  g = swap(g, "if (atlas.osmStatus === 'live' || atlas.londonStreetCount || capeTownLocal) $('osm-credit')", "if (atlas.osmStatus === 'live' || atlas.londonStreetCount || capeTownLocal || CITY.ways) $('osm-credit')", 'map credit');
  g = swap(g, "((CITY.id === 'ldn' || capeTownLocal) ? 'locally bundled OpenStreetMap streets'", "((CITY.id === 'ldn' || capeTownLocal || CITY.ways) ? 'locally bundled OpenStreetMap streets'", 'source line');
  g = swap(g, '/** One frame of the nightmares. Howard, the police and the crews wait outside while one is open. */', `/** The toll (a night's own rule): eight seconds of humming, then the bell. A man is passed over; a wolf is heard. */
function tollBell(dt, driving) {
  const T = nightmare.toll, L = nightmare.lycan; if (!T || state.mode === 'howard') return;
  const what = T.update(dt, { stage: state.taskIndex, wolf: L.on && !driving, quiet: !!nightmare.run.active || state.inTruth }); if (!what) return;
  audio.speak(CITY.SAY[what]); logEvent('TOLL', { what });
  if (what === 'hum') { audio.playTone(41, CITY.TOLL.hum, 'sine', 0.22); audio.playTone(61.5, CITY.TOLL.hum, 'triangle', 0.06); toast('THE BELL · ' + CITY.TOLL.hum + ' SECONDS' + (L.on ? ' · ' + (touchInput.active ? 'WOLF' : 'F') + ' TO TURN BACK' : ' · STAY A MAN')); return; }
  audio.playTone(82.4, 3.4, 'sine', 0.36); audio.playTone(164.8, 2.6, 'sine', 0.18); audio.playTone(233, 2.2, 'triangle', 0.09); nightmare.howlFx(core.x, core.z);
  if (what === 'spared') { L.gain(CITY.TOLL.feed); toast('THE BELL PASSED OVER YOU · +' + CITY.TOLL.feed + '% LUNAR RAGE'); if (howard.active) howard.stun = Math.max(howard.stun, 3); return; }
  L.on = false; L.rage = Math.max(0, L.rage - CITY.TOLL.rage); wolfShape(false); flash(0.6); hurt(CITY.TOLL.hurt, null); toast('THE BELL HEARD THE WOLF'); if (howard.active && state.phase === 'running') { placeHowardAt(CITY.TOLL.near); howard.stun = Math.max(howard.stun, 1.5); }
}
/** Any other rule a night brings (its own Rule class). It says what happened; this does it: words, sounds, health, rage, and where Howard is. */
let ruleAt = null;
function nightRule(dt) {
  const R = nightmare.rule, L = nightmare.lycan, was = ruleAt; if (!R || state.mode === 'howard') return; ruleAt = { x: core.x, z: core.z };
  const e = R.update(dt, { stage: state.taskIndex, wolf: L.on, quiet: !!nightmare.run.active || state.inTruth, speed: was ? Math.hypot(core.x - was.x, core.z - was.z) / Math.max(dt, 0.001) : 0 }); if (!e) return;
  audio.speak(CITY.SAY[e.say]); logEvent('RULE', { what: e.name }); toast(e.toast); for (const t of e.tones || []) audio.playTone(...t);
  if (e.gain) L.gain(e.gain); if (e.rage) L.rage = Math.max(0, L.rage - e.rage); if (e.flash) flash(e.flash);
  if (howard.active && state.phase === 'running') { if (e.near) placeHowardAt(e.near); if (e.stun) howard.stun = Math.max(howard.stun, e.stun); } if (e.hurt) hurt(e.hurt, null);
}
/** One frame of the nightmares. Howard, the police and the crews wait outside while one is open. */`, 'toll');
  g = swap(g, 'nightmare.tickMoon(dt, state.taskIndex, state.progress); nightmare.tickFx(dt);', 'nightmare.tickMoon(dt, state.taskIndex, state.progress); nightmare.tickFx(dt); if (nightmare.toll) { tollBell(dt, driving); if (state.phase !== \'running\') return; } if (nightmare.rule) { nightRule(dt); if (state.phase !== \'running\') return; }', 'toll tick'); o.game = g;
  let w = swap(o.world, 'this.lycan = new LycanForm();', 'this.lycan = new LycanForm(); this.toll = CITY.Toll ? new CITY.Toll() : null; this.rule = CITY.Rule ? new CITY.Rule() : null;', 'world'); w = swap(w, 'reset() { this.run.reset(); this.lycan.reset();', 'reset() { this.run.reset(); this.lycan.reset(); this.toll?.reset(); this.rule?.reset();', 'reset'); o.world = swap(w, 'labelSprite(SIGN[s.kind],', 'labelSprite(s.sign || SIGN[s.kind],', 'signs');
  let v = swap(o.voices, '/** Everything the narrator can say: name', `/** Werewolf nights released from the reserve: every line each one says. */
const wolf = async (f) => { const load = (x) => import('data:text/javascript;base64,' + Buffer.from(read(x)).toString('base64')), m = await load(f), t = await load('werewolf-tour.js'); return m.lines(t.nightCity((d) => ({...d, transit: [{lane: 0}, {lane: 0}]}), () => null, m).story.scripts).map((text) => [text, f]); };
const WOLF_NIGHTS = [];
/** Everything the narrator can say: name`, 'narrator');
  o.voices = swap(v, "return all;\n}\n/** How it's written", "for (const [text, f] of WOLF_NIGHTS.flat()) put(text, 'HOWARD', f);\n  return all;\n}\n/** How it's written", 'said()');
  return o;
}
/** The live sources, with this night in them. */
export function wire(src, city, n) {
  const f = file(city, n); if (src.city.includes(f)) return {...src}; const o = engine(src);
  o.city = o.city.replace(/export const NIGHT_FILES = Object\.freeze\(\{(.*)\}\);/, (_, a) => `export const NIGHT_FILES = Object.freeze({${a ? a.trimEnd() + ',' : ''} '${city}-${n}': './${f}' });`);
  o.voices = o.voices.replace(/const WOLF_NIGHTS = \[(.*)\];/, (_, a) => `const WOLF_NIGHTS = [${a ? a + ', ' : ''}await wolf('${f}')];`);
  o.build = swap(o.build, "'werewolf-tour.js',", `'werewolf-tour.js','${f}',`, 'build list');
  if (city === 'ldn') o.hub = swap(o.hub, '      <a class="ww-cta" href="/london">PLAY LONDON</a>', `      <a class="ww-cta" href="/london">PLAY LONDON</a>\n      <a class="ww-ghost" href="/casino-floor/truth-ave.html?city=ldn&amp;night=${n}">NIGHT ${n}</a>`, 'hub link');
  if (city === 'dxb') o.hub = swap(o.hub, '      <a class="ww-cta" href="/dubai">PLAY DUBAI</a>', `      <a class="ww-cta" href="/dubai">PLAY DUBAI</a>\n      <a class="ww-ghost" href="/casino-floor/truth-ave.html?city=dxb&amp;night=${n}">NIGHT ${n}</a>`, 'hub link');
  if (city === 'cpt') o.hub = swap(o.hub, '<a class="ww-cta" href="/cape-town">AFRICA · CAPE TOWN</a>', `<a class="ww-cta" href="/cape-town">AFRICA · CAPE TOWN</a><a class="ww-ghost" href="/casino-floor/truth-ave.html?city=cpt&amp;night=${n}">CAPE TOWN NIGHT ${n}</a>`, 'hub link');
  if (city === 'tyo') o.hub = swap(o.hub, '<a class="ww-cta" href="/tokyo">JAPAN · TOKYO</a>', `<a class="ww-cta" href="/tokyo">JAPAN · TOKYO</a><a class="ww-ghost" href="/casino-floor/truth-ave.html?city=tyo&amp;night=${n}">TOKYO NIGHT ${n}</a>`, 'hub link');
  return o;
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, readFileSync(new URL(f, root), 'utf8')]));
export function install(city, n, root = new URL('../../', HERE)) {
  const out = wire(read(root), city, n), floor = new URL(F, root), names = JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[`${city}-${n}`] || []; copyFileSync(new URL(file(city, n), HERE), new URL(file(city, n), floor));
  for (const x of names) copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(`said-voice/${x}.mp3`, floor)); const said = new URL('said.json', floor), have = new Set(JSON.parse(readFileSync(said, 'utf8')).said.split(' ')); for (const x of names) have.add(x); writeFileSync(said, JSON.stringify({said: [...have].sort().join(' ')}));
  for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const [,, city, n, go] = process.argv; if (!NIGHTS.some(([c, k]) => c === city && k === +n) || go !== '--write') { console.error('node reserve/werewolf/wire.mjs <city> <night> --write   ' + NIGHTS.map((x) => x.join(' ')).join(', ')); process.exit(1); } install(city, +n); console.log(`${city} night ${n} is in the live files. Now run the build and every test.`); }
