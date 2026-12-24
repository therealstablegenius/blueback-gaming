/**
 * NPC Vision link: listens to Howard's npc_vision.py running on his own computer (ws://localhost:8765) and lets the
 * residents near you act out its reactions: greeting, engaged, curious, wary, startled, farewell, bored, idle.
 * Each character the script names (Marcus, Dee, or whoever is in its CAST) is played by one of the residents nearest
 * you, the same one until you disconnect. Their lines are shown as plain text and marked as NPC Vision.
 *
 * Off until you switch it on; a NPC VISION ON lamp shows while connected; switching off closes the link and it does
 * not reconnect by itself. Only reaction words arrive here: the camera, its frames and the detector stay in the
 * script on your computer. Anything that isn't a well-formed reaction is ignored.
 */
export const STATES = Object.freeze(['idle', 'bored', 'greeting', 'engaged', 'curious', 'wary', 'startled', 'farewell']);
const clean = (s, n) => String(s ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** One message from the script, checked. Returns null for anything else. */
/** A head turn from the script: { npc, turn: [x, y] in -1..1 as the player sees the screen, or null }. */
export function parseLook(raw) {
  let m; try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!m || m.type !== 'npc_look' || typeof m.npc !== 'string') return null; const npc = clean(m.npc, 40); if (!npc) return null;
  const turn = Array.isArray(m.turn) && m.turn.length === 2 && m.turn.every((v) => Number.isFinite(v) && v >= -1 && v <= 1) ? [m.turn[0], m.turn[1]] : null;
  return { npc, turn };
}
export function parseReaction(raw) {
  let m; try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!m || m.type !== 'npc_reaction' || typeof m.npc !== 'string' || !STATES.includes(m.state)) return null;
  const npc = clean(m.npc, 40); if (!npc) return null;
  const look = Array.isArray(m.look_at) && m.look_at.length === 2 && m.look_at.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) ? [m.look_at[0], m.look_at[1]] : null;
  const turn = Array.isArray(m.turn) && m.turn.length === 2 && m.turn.every((v) => Number.isFinite(v) && v >= -1 && v <= 1) ? [m.turn[0], m.turn[1]] : null;
  return { npc, state: m.state, sync: m.event === 'sync', turn, line: m.event === 'sync' ? '' : clean(m.line, 200), event: clean(m.event, 24), label: clean(m.label, 30), people: Number.isInteger(m.people) && m.people >= 0 ? Math.min(m.people, 20) : 0, look_at: look };
}
/** Who plays whom: the first character named gets the nearest resident, the next the second nearest, and so on. */
export class Casting {
  constructor() { this.roles = new Map(); }
  of(npc, nearest) { if (this.roles.has(npc)) return this.roles.get(npc); const taken = new Set(this.roles.values()), id = nearest.find((i) => !taken.has(i)); if (id === undefined) return null; this.roles.set(npc, id); return id; }
  clear() { this.roles.clear(); }
}

const css = (el, o) => { Object.assign(el.style, o); return el; };
/**
 * nearest() → resident ids nearest you, closest first. act(id, reaction) shows it. say(text) for status.
 * Returns { toggle(), connect(), disconnect(), on }.
 */
export function npcVision({ url = 'ws://localhost:8765', nearest = () => [], act = () => {}, look = () => {}, say = () => {}, Socket = globalThis.WebSocket } = {}) {
  let ws = null, live = false; const cast = new Casting();
  const lamp = css(document.createElement('div'), { position: 'fixed', top: '44px', left: '50%', transform: 'translateX(-50%)', zIndex: '59', background: '#1d2440', border: '1px solid #ac9dff', borderRadius: '10px', padding: '5px 10px', color: '#e8edf5', font: '12px system-ui' });
  lamp.textContent = 'NPC VISION ON · reactions from npc_vision.py on this computer'; lamp.hidden = true; document.body.append(lamp);
  function connect() {
    if (ws) return; try { ws = new Socket(url); } catch (e) { ws = null; say('NPC Vision could not connect: ' + (e.message || e)); return; }
    ws.onopen = () => { live = true; lamp.hidden = false; say('NPC Vision connected. The residents nearest you will react to what your script sees.'); };
    ws.onmessage = (m) => { const g = parseLook(m.data); if (g) { const id = cast.of(g.npc, nearest()); if (id !== null) look(id, g.turn); return; } const r = parseReaction(m.data); if (!r) return; const id = cast.of(r.npc, nearest()); if (id !== null) { act(id, r); if (r.turn) look(id, r.turn); } };
    ws.onclose = () => { const was = live; ws = null; live = false; lamp.hidden = true; cast.clear(); say(was ? 'NPC Vision disconnected.' : 'NPC Vision: nothing answered at ' + url + '. Start npc_vision.py with --ws first.'); };
    ws.onerror = () => {};
  }
  function disconnect() { if (ws) { ws.onclose = null; try { ws.close(); } catch { /* already closed */ } ws = null; say('NPC Vision switched off.'); } live = false; lamp.hidden = true; cast.clear(); }
  return { connect, disconnect, toggle() { if (ws) disconnect(); else connect(); return !!ws; }, get on() { return live; }, cast, lamp };
}
