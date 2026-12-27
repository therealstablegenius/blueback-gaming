// KC3D SIMKIT HUB — one connection for every SimKit lab working in
// Kansas City in 3D. The hub owns the shared pieces the systems must not
// each invent: one EventBus, one Telemetry, one Citizen Standing journal,
// one Citizen Link registry. Through it:
//   • the barbershop on Troost, the works yard in the Bottoms, the rec
//     centre on Swope and the courthouse downtown all write to the same
//     standing and draw from the same citizenry;
//   • the KMKC ambience (the tower frequency as background life) breathes
//     on the same bus as the KMKC scenario deck;
//   • the tunnel registry routes the player out of the city — through
//     basements — with their standing carried, and home again.
// Standing and memory persist on this device only (localStorage), under
// the SimKit schema. Play credits only; fictional citizens; no personal
// data leaves the page.
import { EventBus, Telemetry } from './simkit-core.js';
import { CitizenStanding } from './kc3d-standing.js';
import { CitizenLink } from './kc3d-citizen-link.js';
import { KC3DBarbershop } from './kc3d-barber.js';
import { KC3DWorksYard } from './kc3d-works.js';
import { KC3DRecSwim } from './kc3d-swim.js';
import { Courthouse } from './kc3d-court.js';
import { TUNNELS, TunnelRun } from './kc3d-tunnels.js';
import { KmkcAmbience } from './kmkc-ambience.js';
import { MemoryBook } from './kc-souls.js';

const STANDING_KEY = 'kc3d-standing-1', MEMORY_KEY = 'kc3d-memory-1';
const store = {
  get(k) { try { return globalThis.localStorage ? localStorage.getItem(k) : null; } catch { return null; } },
  set(k, v) { try { if (globalThis.localStorage) localStorage.setItem(k, v); } catch {} },
};

export class KC3DSimKit {
  constructor() {
    this.bus = new EventBus();
    this.telemetry = new Telemetry(this.bus);
    this.standing = CitizenStanding.restore(store.get(STANDING_KEY) || '', { bus: this.bus });
    this.memory = new MemoryBook(
      () => { try { return JSON.parse(store.get(MEMORY_KEY) || 'null'); } catch { return null; } },
      (d) => store.set(MEMORY_KEY, JSON.stringify(d)),
    );
    this.citizens = new CitizenLink({ standing: this.standing, bus: this.bus, memory: this.memory });
    this.barber = new KC3DBarbershop({ citizens: this.citizens, standing: this.standing, bus: this.bus });
    this.works = new KC3DWorksYard({ citizens: this.citizens, standing: this.standing, bus: this.bus });
    this.swim = new KC3DRecSwim({ citizens: this.citizens, standing: this.standing, bus: this.bus });
    this.court = new Courthouse({ citizens: this.citizens, standing: this.standing, bus: this.bus });
    this.ambience = new KmkcAmbience();
    this.tunnels = TUNNELS;
    this.bus.on('standing', () => this.persist());
  }
  persist() { store.set(STANDING_KEY, this.standing.serialize()); }
  /** Begin a descent: a TunnelRun for the registry entry, at street level. */
  tunnelRun(id) {
    const t = TUNNELS.find((x) => x.id === id); if (!t) throw Error('Unknown tunnel: ' + id);
    return new TunnelRun(t, { standing: this.standing });
  }
  /** Walk a tunnel to its passage and enter: returns the route to travel. */
  goTunnel(id) {
    const run = this.tunnelRun(id);
    while (!run.atPassage) run.descend();
    return run.enter();
  }
  log(meta = {}) { return this.telemetry.json({ game: 'kc-3d-simkit', ...meta }); }
}

/**
 * The standing panel: every district, its value and band, rendered with
 * textContent only. Re-renders when the standing journal moves.
 */
export function mountStandingPanel(el, hub) {
  if (!el) return null;
  const render = () => {
    el.replaceChildren();
    const h = document.createElement('h2'); h.textContent = 'Citizen standing'; el.append(h);
    const city = document.createElement('p');
    city.textContent = `Citywide: ${hub.standing.citywide} — the mean of the districts that know you.`;
    el.append(city);
    const list = document.createElement('ul');
    for (const row of hub.standing.panel()) {
      const li = document.createElement('li');
      li.textContent = `${row.name}: ${row.value} (${row.bandLabel})`;
      list.append(li);
    }
    el.append(list);
    const note = document.createElement('p');
    note.textContent = 'Standing is earned in the city\'s work — the barbershop, the works yard, the rec centre, the courthouse — and it travels with you through the basement tunnels.';
    el.append(note);
  };
  render();
  hub.bus.on('standing', render);
  return { render };
}
