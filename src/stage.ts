// Sankofa Stage queue: what plays on the Oracle world's amphitheater screens.
// Public read (every visitor's stage follows it); writes only through the admin
// key (machine.ts admin()). Links only — no media is stored here. The Genesis
// Rotation is seeded with artist names and no URLs: links are added by the admin.
export const STAGE_SCHEMA = [
 'CREATE TABLE IF NOT EXISTS stage_queue(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL,state_json TEXT NOT NULL,updated INTEGER NOT NULL)',
];
const ENERGY = ['chaos', 'thrash', 'heavy', 'groove', 'jazz', 'ambient'];
const GENESIS: [string, string, number, string][] = [
 ['System of a Down', 'Metal', 120, 'chaos'], ['Scars on Broadway', 'Rock', 128, 'heavy'], ['Maximum the Hormone', 'Metal', 170, 'thrash'],
 ['Vampires on Tomato Juice', 'Metal', 140, 'chaos'], ['Manapart', 'Rock', 110, 'groove'], ['Mr. Bungle', 'Experimental', 132, 'chaos'],
 ['Dog Fashion Disco', 'Experimental', 124, 'chaos'], ['Tardigrade Inferno', 'Metal', 150, 'heavy'], ['Twelve Foot Ninja', 'Metal', 118, 'groove'],
 ['Rage Against the Machine', 'Rock', 96, 'heavy'], ['Serj Tankian', 'Rock', 104, 'heavy'], ['Fair to Midland', 'Rock', 126, 'heavy'],
];
export type StageTrack = {id: string; title: string; artist: string; genre: string; url: string; bpm: number; energy: string; category: string};
export type StageState = {queue: StageTrack[]; loop: boolean; autoRotate: boolean; nowPlaying: {id: string; startedAt: number} | null};

// Live & Local: the same sources the TV Lounge already plays. Mirrors axiom0-casino/floor/stage-presets.js
// (the admin panel's copy); test-oracle-world.mjs fails if the two ever differ.
export const LIVE_LOCAL: StageTrack[] = [
 {id: 'live-kcmo-2', title: 'Fountain City TV — Channel 2 LIVE', artist: 'City of Kansas City, MO', genre: 'Civic', url: 'https://www.youtube.com/channel/UCYYgwhGr1HSqRi_h5uPF2Kg/live', bpm: 90, energy: 'ambient', category: 'Live & Local'},
 {id: 'kc-granicus-14624', title: 'Finance, Governance & Public Safety Committee', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14624', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'kc-granicus-14617', title: 'Finance, Governance & Public Safety Committee', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14617', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'kc-granicus-14613', title: 'Budget Hearing — Mar 5, 2026', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14613', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'kc-granicus-14611', title: 'Budget Hearing — Feb 25, 2026', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14611', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'bbtv-lineup-2027', title: 'Blueback Gaming 2027 Lineup', artist: 'Howard Rice Media', genre: 'Trailer', url: 'https://www.youtube.com/watch?v=RHiXmzqfeEk', bpm: 100, energy: 'groove', category: 'Blueback TV Picks'},
 {id: 'bbtv-kc-bomber', title: 'Kansas City Bomber', artist: "Howard's pick", genre: 'Film', url: 'https://www.youtube.com/watch?v=D3kGIiRRE-s', bpm: 100, energy: 'groove', category: 'Blueback TV Picks'},
 {id: 'bbtv-kc-confidential', title: 'Kansas City Confidential (1952)', artist: "Howard's pick", genre: 'Film', url: 'https://www.youtube.com/watch?v=61nbSaU7ufc', bpm: 90, energy: 'jazz', category: 'Blueback TV Picks'},
];

export function genesisState(): StageState {
 return {queue: [...LIVE_LOCAL.map((t) => ({...t})), ...GENESIS.map(([artist, genre, bpm, energy], i) => ({id: 'genesis-' + (i + 1), title: 'Add official video link', artist, genre, url: '', bpm, energy, category: 'Genesis Rotation'}))],
  loop: true, autoRotate: true, nowPlaying: null};
}

class StageFault extends Error {status = 400;}
const bad = (reason: string) => {throw new StageFault(reason);};
const text = (x: any, max: number, field: string) => (typeof x === 'string' && x.length <= max && !/[\u0000-\u001f]/.test(x) ? x.trim() : bad('Invalid ' + field));

export function validUrl(x: any) {
 if (x === '') return '';
 if (typeof x !== 'string' || x.length > 600) bad('Invalid link');
 let u: URL; try {u = new URL(x);} catch {return bad('Invalid link');}
 if (u.protocol !== 'https:' || u.username || u.password) bad('Links must be https');
 return u.toString();
}

export function validateStage(body: any, now: number): StageState {
 if (!body || typeof body !== 'object' || Array.isArray(body)) bad('Invalid stage state');
 const allowed = ['queue', 'loop', 'autoRotate', 'playNow', 'stop'];
 for (const k of Object.keys(body)) if (!allowed.includes(k)) bad('Unexpected field ' + k);
 if (!Array.isArray(body.queue) || body.queue.length > 80) bad('Queue must be a list of at most 80 tracks');
 const ids = new Set<string>();
 const queue = body.queue.map((t: any) => {
  if (!t || typeof t !== 'object') bad('Invalid track');
  for (const k of Object.keys(t)) if (!['id', 'title', 'artist', 'genre', 'url', 'bpm', 'energy', 'category'].includes(k)) bad('Unexpected track field ' + k);
  const id = text(t.id, 40, 'track id'); if (!/^[a-z0-9-]{4,40}$/.test(id) || ids.has(id)) bad('Invalid track id'); ids.add(id);
  const bpm = Number(t.bpm); if (!Number.isInteger(bpm) || bpm < 40 || bpm > 260) bad('BPM must be 40–260');
  if (!ENERGY.includes(t.energy)) bad('Unknown energy tag');
  return {id, title: text(t.title, 120, 'title'), artist: text(t.artist, 80, 'artist'), genre: text(t.genre ?? '', 40, 'genre'),
   url: validUrl(t.url ?? ''), bpm, energy: t.energy, category: text(t.category ?? '', 40, 'category')};
 });
 if (typeof body.loop !== 'boolean' || typeof body.autoRotate !== 'boolean') bad('Loop and auto-rotate must be true or false');
 let nowPlaying: StageState['nowPlaying'] = null;
 if (body.playNow !== undefined && body.playNow !== null) {
  if (typeof body.playNow !== 'string' || !ids.has(body.playNow)) bad('Play Now must name a queued track');
  nowPlaying = {id: body.playNow, startedAt: now};
 }
 return {queue, loop: body.loop, autoRotate: body.autoRotate, nowPlaying};
}

export async function readStageBody(req: Request) {
 if (!req.headers.get('content-type')?.startsWith('application/json')) throw Object.assign(new StageFault('JSON required'), {status: 415});
 const raw = await req.text();
 if (raw.length > 65536) throw Object.assign(new StageFault('Queue too large'), {status: 413});
 try {return JSON.parse(raw);} catch {return bad('Malformed JSON');}
}

type Store = {exec: (sql: string, ...a: any[]) => any[]};
export class StageQueue {
 db: Store;
 constructor(db: Store) {this.db = db; for (const s of STAGE_SCHEMA) this.db.exec(s);}
 read() {
  const row = this.db.exec('SELECT * FROM stage_queue WHERE id=1')[0];
  if (!row) return {version: 0, updated: 0, ...genesisState()};
  return {version: row.version, updated: row.updated, ...JSON.parse(row.state_json)};
 }
 write(body: any, now: number) {
  const prev = this.read();
  const next = validateStage(body, now);
  // Keep the current track playing unless Play Now or Stop says otherwise.
  if (!next.nowPlaying && body.stop !== true && prev.nowPlaying && next.queue.some((t) => t.id === prev.nowPlaying.id)) next.nowPlaying = prev.nowPlaying;
  const version = (prev.version || 0) + 1;
  this.db.exec('INSERT INTO stage_queue VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,state_json=excluded.state_json,updated=excluded.updated', version, JSON.stringify(next), now);
  return {version, updated: now, ...next};
 }
}
export {StageFault};
