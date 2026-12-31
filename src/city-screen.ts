// The world map screen in Kansas City in 3D (floor/kc3d/world-map-billboard.js): whether it is up, and the link its button opens.
// Anyone can read it. Only the admin key can change it (machine.ts admin()). A link only: no media is fetched or stored.
import {validUrl, StageFault} from './stage.ts';
export const CITY_SCREEN_SCHEMA = 'CREATE TABLE IF NOT EXISTS city_screen(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL,state_json TEXT NOT NULL,updated INTEGER NOT NULL)';
export type CityScreenState = {on: boolean; url: string; label: string};
export const CITY_SCREEN_DEFAULT: CityScreenState = Object.freeze({on: true, url: 'https://www.cbsnews.com/video/un-backs-new-world-map-showing-africas-true-size/', label: 'Watch the CBS report'});
const bad = (reason: string): never => {throw new StageFault(reason);};

export function validateCityScreen(body: any): CityScreenState {
 if (!body || typeof body !== 'object' || Array.isArray(body)) bad('Invalid screen settings');
 for (const k of Object.keys(body)) if (!['on', 'url', 'label', 'version'].includes(k)) bad('Unexpected field ' + k);
 if (typeof body.on !== 'boolean') bad('On must be true or false');
 if (typeof body.label !== 'string' || body.label.length > 40 || /[\u0000-\u001f]/.test(body.label)) bad('Button text must be 40 characters or fewer');
 const url = validUrl(body.url), label = body.label.trim();
 if (url && !label) bad('Add the button text for this link');
 return {on: body.on, url, label};
}

type Store = {exec: (sql: string, ...a: any[]) => any[]};
export class CityScreen {
 db: Store;
 constructor(db: Store) {this.db = db; this.db.exec(CITY_SCREEN_SCHEMA);}
 read() {
  const row = this.db.exec('SELECT * FROM city_screen WHERE id=1')[0];
  return row ? {version: row.version, updated: row.updated, ...JSON.parse(row.state_json)} : {version: 0, updated: 0, ...CITY_SCREEN_DEFAULT};
 }
 write(body: any, now: number) {
  const next = validateCityScreen(body), prev = this.read();
  if (body.version !== prev.version) throw Object.assign(new StageFault('Someone else changed the screen. Refresh and try again.'), {status: 409});
  this.db.exec('INSERT INTO city_screen VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,state_json=excluded.state_json,updated=excluded.updated', prev.version + 1, JSON.stringify(next), now);
  return this.read();
 }
}
