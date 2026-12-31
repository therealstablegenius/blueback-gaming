// KC3D TUNNELS — the way out of the city is down.
//
// Every passage to another Blueback game runs through a basement: you
// enter a building in Kansas City in 3D, go down the stairs, cross the
// basement, and the passage at its end is the other game. Return trips
// come back up through the same basement — except where the far game has
// no basement of its own yet, and then the registry says so plainly and
// the way home is the lobby.
//
// Tunnels are data, not code: this registry is the whole network. A new
// tunnel is a new entry — host building, basement, passage, route, and
// what the traveller carries. What you carry is who you are in the city:
// your citizen standing journal travels with you (same person in every
// game), encoded on the route, restored on return.
import { CitizenStanding } from './kc3d-standing.js';

export const TUNNEL_SCHEMA = 'blueback-simkit-1';

export const TUNNELS = Object.freeze([
  {
    id: 'courthouse-basement', name: 'The Courthouse Basement',
    hostBuilding: { name: 'The County Courthouse', district: 'city-hall', street: 'E 12th St', cross: 'Oak St' },
    basement: {
      name: 'the records level',
      descent: ['Through the courthouse lobby, past the clerk\'s window.', 'Down the marble stairs, one flight, to the records level.', 'Along the vault corridor, past the old holding cells.'],
      passage: 'The service door at the end of the vault corridor — it opens on a courtroom that is not in this building.',
      signage: 'RECORDS · HOLDING · COURT BELOW',
    },
    toGame: { name: 'The Yard Court', route: { kind: 'floor', href: 'court-3d.html' } },
    carry: ['standing', 'citizenry'],
    returnVia: 'same-basement',
    returnNote: 'The Court sits on the same floor of the city; its door back opens into the vault corridor, and the stairs take you up.',
  },
  {
    id: 'riverfront-basement', name: 'The Riverfront Basement',
    hostBuilding: { name: 'The Riverfront Warehouse', district: 'river-market', street: 'W 5th St', cross: 'Wyandotte St' },
    basement: {
      name: 'the boathouse level',
      descent: ['In through the warehouse door, between the crates.', 'Down the iron stairs to the boathouse level, below the flood-line marks painted on the wall.', 'Past the stored oars and the lantern shelf.'],
      passage: 'The river gate in the basement wall — it opens on the water, and a boat is waiting.',
      signage: 'BOATHOUSE · RIVER GATE · MIND THE WATERLINE',
    },
    toGame: { name: 'River Run', route: { kind: 'floor', href: 'river-run.html' } },
    carry: ['standing', 'citizenry'],
    returnVia: 'same-basement',
    returnNote: 'Dock the run and the river gate lets you back into the boathouse level; the iron stairs take you up.',
  },
  {
    id: 'department-store-basement', name: 'The Department Store Basement',
    hostBuilding: { name: 'The Old Department Store', district: 'crossroads', street: 'Main St', cross: 'E 20th St' },
    basement: {
      name: 'the service arcade',
      descent: ['Through the store\'s front doors, past the counters.', 'Down the wide stairs the shoppers were never meant to use, to the service arcade.', 'Along the arcade, past the freight lift and the shuttered repair bench.'],
      passage: 'The arcade door at the far end — it opens on a mall that has been waiting for its opening shift.',
      signage: 'SERVICE ARCADE · STAFF ONLY · THE MALL BELOW',
    },
    toGame: { name: 'Howard Mall', route: { kind: 'floor', href: 'howard-mall.html' } },
    carry: ['standing', 'citizenry'],
    returnVia: 'same-basement',
    returnNote: 'The Mall\'s service door opens back into the arcade; the wide stairs take you up to Main St.',
  },
  {
    id: 'troost-underpass', name: 'The Troost Underpass',
    hostBuilding: { name: 'The Underpass Building', district: '35th-prospect', street: 'Troost Ave', cross: 'E 31st St' },
    basement: {
      name: 'the underpass room',
      descent: ['In off Troost, through the narrow door by the barber pole.', 'Down the tiled stairs to the underpass room, where the street noise goes quiet.', 'Across the room, under the avenue itself.'],
      passage: 'The underpass continues east — and the street on the other side is Truth Ave.',
      signage: 'UNDERPASS · EAST TO TRUTH AVE',
    },
    toGame: { name: 'Truth Ave', route: { kind: 'floor', href: 'truthave.html' } },
    carry: ['standing', 'citizenry'],
    returnVia: 'same-basement',
    returnNote: 'The underpass runs both ways; walk it west and the tiled stairs bring you up to Troost.',
  },
  {
    id: 'stone-lodge-cellar', name: 'The Stone Lodge Cellar',
    hostBuilding: { name: 'The Stone Lodge', district: 'west-bottoms', street: 'W 9th St', cross: 'Mulberry St' },
    basement: {
      name: 'the root cellar',
      descent: ['Through the lodge\'s side door, past the cold room.', 'Down the stone stairs — and down again, deeper than the building is tall.', 'Across the root cellar, where the air smells of earth and rain.'],
      passage: 'The mountain door set in the cellar wall — it opens on Mt Mandingo, and the Keeper of the Ledger is expecting you.',
      signage: 'ROOT CELLAR · THE MOUNTAIN DOOR · KNOCK FIRST',
    },
    toGame: { name: 'In the Margin', route: { kind: 'world', href: 'https://inthemargin.bluebackgaming.com' } },
    carry: ['standing', 'citizenry'],
    returnVia: 'lobby',
    returnNote: 'In the Margin has no basement of its own yet: the mountain door lets you in, and the way home is the casino lobby. Stated plainly, until that game grows a cellar door of its own.',
  },
]);

export const tunnelById = (id) => TUNNELS.find((t) => t.id === id) || null;

/** Encode a carry packet for the route hash. Local data only; nothing is sent anywhere but the target page. */
export function encodeCarry(packet) {
  const json = JSON.stringify(packet);
  const b64 = typeof Buffer !== 'undefined' ? Buffer.from(json, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(json)));
  return b64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
export function decodeCarry(text) {
  try {
    const b64 = String(text).replaceAll('-', '+').replaceAll('_', '/');
    const json = typeof Buffer !== 'undefined' ? Buffer.from(b64, 'base64').toString('utf8') : decodeURIComponent(escape(atob(b64)));
    const p = JSON.parse(json);
    return p && p.kind === 'kc3d-tunnel-carry' ? p : null;
  } catch { return null; }
}

/**
 * One descent: street → inside → stairs → basement → passage. The stages
 * are the host building's own descent lines; the passage only opens at
 * the bottom, and entering it builds the travel packet from your standing.
 */
export class TunnelRun {
  constructor(tunnel, { standing = null } = {}) {
    if (!tunnel) throw Error('TunnelRun needs a registry entry');
    this.tunnel = tunnel; this.standing = standing;
    this.stages = ['street', 'inside', ...tunnel.basement.descent.map((_, i) => 'descent-' + i), 'basement', 'passage'];
    this.index = 0;
  }
  get stage() { return this.stages[this.index]; }
  get atPassage() { return this.stage === 'passage'; }
  /** What the player sees at the current stage: signage and the way down. */
  look() {
    const t = this.tunnel;
    if (this.stage === 'street') return { stage: 'street', text: `${t.hostBuilding.name}, ${t.hostBuilding.street} at ${t.hostBuilding.cross}.`, signage: t.basement.signage };
    if (this.stage === 'inside') return { stage: 'inside', text: `Inside ${t.hostBuilding.name}. The stairs down are by the wall.`, signage: t.basement.signage };
    if (this.stage.startsWith('descent-')) return { stage: this.stage, text: t.basement.descent[Number(this.stage.split('-')[1])], signage: t.basement.signage };
    if (this.stage === 'basement') return { stage: 'basement', text: `The basement: ${t.basement.name}. The passage is at its end.`, signage: t.basement.signage };
    return { stage: 'passage', text: t.basement.passage, signage: t.basement.signage };
  }
  descend() {
    if (this.atPassage) return this.look();
    this.index = Math.min(this.stages.length - 1, this.index + 1);
    return this.look();
  }
  /** Enter the passage: builds the route URL with your standing carried on it. */
  enter() {
    if (!this.atPassage) throw Error('The passage is at the bottom of the stairs — descend first.');
    const packet = {
      schema: TUNNEL_SCHEMA, kind: 'kc3d-tunnel-carry', tunnel: this.tunnel.id,
      standing: this.standing ? this.standing.serialize() : null,
      carry: this.tunnel.carry,
    };
    const base = this.tunnel.toGame.route.href;
    const url = this.tunnel.toGame.route.kind === 'floor' ? `${base}#carry=${encodeCarry(packet)}` : base;
    return { url, packet, returnVia: this.tunnel.returnVia, returnNote: this.tunnel.returnNote };
  }
  /**
   * Come home: restore the traveller from a carry packet. The standing
   * that returns must be the standing that left — the round-trip is the
   * proof the city is one city.
   */
  static comeHome(packet, opts = {}) {
    if (!packet || packet.kind !== 'kc3d-tunnel-carry') throw Error('Not a tunnel carry packet');
    return { tunnel: packet.tunnel, standing: packet.standing ? CitizenStanding.restore(packet.standing, opts) : null };
  }
}
