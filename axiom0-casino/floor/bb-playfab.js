/**
 * Blueback Gaming × Microsoft Azure PlayFab — one small module every game shares.
 *
 * What it gives each game:
 *   - an account per player, created silently the first time they play
 *   - cloud saves, so progress survives a cleared browser or a new phone
 *   - a "player code" the player can type on another device to bring their save over
 *   - leaderboards and gameplay events for the sponsor report
 *
 * Only the public Title ID lives here. The secret key never goes in a browser.
 * With no Title ID set, every call is a no-op and games keep working on local saves.
 *
 * Talks to the PlayFab Client REST API directly: no SDK download, nothing to bundle.
 */

// Paste the Title ID from developer.playfab.com here (e.g. 'A1B2C'). Empty = off.
const DEFAULT_TITLE_ID = '';

const ID_KEY = 'bb-playfab-player';
const TITLE_ID = (() => {
  try { return (globalThis.BB_PLAYFAB_TITLE || localStorage.getItem('bb-playfab-title') || DEFAULT_TITLE_ID).trim(); }
  catch { return DEFAULT_TITLE_ID; }
})();

let session = null, loginPromise = null;
const timers = new Map();

function playerCode() {
  try {
    let id = localStorage.getItem(ID_KEY);
    if (!/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(id || '')) {
      // 16 characters from an alphabet with no 0/O or 1/I, grouped for reading aloud.
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(16));
      id = [...b].map((n) => abc[n % abc.length]).join('').match(/.{4}/g).join('-');
      localStorage.setItem(ID_KEY, id);
    }
    return id;
  } catch { return null; }
}

async function call(path, body, auth = true) {
  if (!TITLE_ID) return null;
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const s = await login();
    if (!s) return null;
    headers['X-Authorization'] = s.ticket;
  }
  try {
    const r = await fetch(`https://${TITLE_ID}.playfabapi.com/Client/${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.code !== 200) {
      if (r.status === 401 && auth) { session = null; loginPromise = null; } // ticket expired: log in again next time
      console.warn('[playfab]', path, (j && (j.errorMessage || j.error)) || r.status);
      return null;
    }
    return j.data;
  } catch (e) { console.warn('[playfab]', path, e.message); return null; }
}

export function login() {
  if (!TITLE_ID) return Promise.resolve(null);
  if (session) return Promise.resolve(session);
  if (!loginPromise) {
    const id = playerCode();
    loginPromise = !id ? Promise.resolve(null) : call('LoginWithCustomID', { TitleId: TITLE_ID, CustomId: id, CreateAccount: true }, false)
      .then((d) => (session = d ? { ticket: d.SessionTicket, playFabId: d.PlayFabId, isNew: !!d.NewlyCreated } : null))
      .finally(() => { if (!session) loginPromise = null; });
  }
  return loginPromise;
}

export const playfab = {
  enabled: !!TITLE_ID,
  titleId: TITLE_ID,

  /** The code a player writes down to restore their save on another device. */
  get code() { return playerCode(); },

  /** Switch this device to another player's code. The page should reload after. */
  useCode(code) {
    const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g)?.join('-');
    if (!/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(c || '')) return false;
    try { localStorage.setItem(ID_KEY, c); } catch { return false; }
    session = null; loginPromise = null;
    return true;
  },

  /** The cloud copy of a save, or null. Saves carry `_at` (ms) so the newer copy wins. */
  async pull(key) {
    const d = await call('GetUserData', { Keys: [key] });
    const v = d && d.Data && d.Data[key] && d.Data[key].Value;
    try { return v ? JSON.parse(v) : null; } catch { return null; }
  },

  /** Upload a save, at most once every few seconds per key. */
  push(key, value, wait = 4000) {
    if (!TITLE_ID) return;
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => { timers.delete(key); call('UpdateUserData', { Data: { [key]: JSON.stringify(value) } }); }, wait));
  },

  /**
   * Merge a local save with its cloud copy. Returns whichever is newer
   * (by `_at`), and uploads the local one if the cloud is older or empty.
   */
  async sync(key, local) {
    const cloud = await this.pull(key);
    if (cloud && (cloud._at || 0) > (local._at || 0)) return cloud;
    if (TITLE_ID) this.push(key, local, 0);
    return local;
  },

  /** Post a score. In PlayFab, set each statistic's aggregation (Max for scores, Min for times). */
  stat(name, value) {
    return call('UpdatePlayerStatistics', { Statistics: [{ StatisticName: name, Value: Math.round(value) }] });
  },

  async leaderboard(name, count = 10) {
    const d = await call('GetLeaderboard', { StatisticName: name, StartPosition: 0, MaxResultsCount: count });
    return d ? d.Leaderboard.map((e) => ({ rank: e.Position + 1, name: e.DisplayName || 'Player', value: e.StatValue })) : [];
  },

  /** The name shown on leaderboards. */
  setName(name) {
    const n = String(name || '').trim().slice(0, 25);
    return n.length >= 3 ? call('UpdateUserTitleDisplayName', { DisplayName: n }) : Promise.resolve(null);
  },

  /** A gameplay event for analytics. No personal details go in the body. */
  event(name, body = {}) {
    return call('WritePlayerEvent', { EventName: name, Body: body });
  },
};

if (typeof window !== 'undefined') window.bbPlayFab = playfab;
