/**
 * Shared player settings for Truth Ave and the Killa City Arena:
 *  - difficulty (bot damage / toughness / payout)
 *  - remappable keys (a capture-phase layer re-issues your key as the game's default key, so every game handler
 *    keeps working unchanged; the old key stops doing that action)
 *  - controller support (standard Gamepad mapping: sticks, triggers, bumpers, face buttons, d-pad)
 *  - subtitle options (on/off, size, solid background) and look sensitivity / invert Y
 * Saved on this device only.
 */
const KEY = 'bb-game-settings-v1';
export const DIFFICULTY = Object.freeze({
  recruit: { id: 'recruit', label: 'RECRUIT', desc: 'Bots hit for 45%, have 80% health. Payouts ×0.75.', dmg: 0.45, hp: 0.8, pay: 0.75, howard: 0.8 },
  runner: { id: 'runner', label: 'RUNNER', desc: 'The intended fight. Bots hit for 70%. Payouts ×1.', dmg: 0.7, hp: 1, pay: 1, howard: 1 },
  killa: { id: 'killa', label: 'KILLA', desc: 'Full-damage bots with 130% health. Payouts ×1.5.', dmg: 1.0, hp: 1.3, pay: 1.5, howard: 1.15 },
});
const DEFAULTS = { difficulty: 'runner', binds: {}, subtitles: { on: true, size: 'm', bg: false }, sens: 1, invertY: false, padSens: 1 };
export function loadSettings() {
  let v = {}; try { v = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { v = {}; }
  const s = { ...DEFAULTS, ...v, subtitles: { ...DEFAULTS.subtitles, ...(v.subtitles || {}) }, binds: { ...(v.binds || {}) } };
  if (!DIFFICULTY[s.difficulty]) s.difficulty = 'runner';
  return s;
}
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }
export const diff = (s) => DIFFICULTY[s.difficulty] || DIFFICULTY.runner;

/* ---------- subtitles ---------- */
export function applySubtitles(s) {
  const b = document.body.classList;
  b.toggle('subs-off', !s.subtitles.on); b.toggle('subs-bg', !!s.subtitles.bg);
  for (const z of ['s', 'm', 'l', 'xl']) b.toggle('subs-' + z, s.subtitles.size === z);
}

/* ---------- key remapping ---------- */
const NAMES = { Space: 'SPACE', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL', AltLeft: 'L-ALT', Backquote: '`', BracketLeft: '[', BracketRight: ']', Escape: 'ESC', Tab: 'TAB', Enter: 'ENTER', CapsLock: 'CAPS' };
export const keyName = (code) => NAMES[code] || code.replace(/^Key|^Digit/, '').replace(/^Arrow/, '↑').toUpperCase();
/** actions: [{ id, label, code }] — code is the game's built-in key for that action. */
export function installRemap(actions, getSettings) {
  const SYN = Symbol('remapped');
  const handler = (e) => {
    if (e[SYN] || e.bbDirect || e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const binds = getSettings().binds; if (!binds || !Object.keys(binds).length) return;
    const byCode = {}; for (const a of actions) byCode[binds[a.id] || a.code] = a;
    const a = byCode[e.code];
    if (a && a.code !== e.code) { // your key → the game's key
      e.stopImmediatePropagation(); e.preventDefault();
      const ev = new KeyboardEvent(e.type, { code: a.code, key: e.key, repeat: e.repeat, bubbles: true, cancelable: true }); ev[SYN] = true; window.dispatchEvent(ev);
    } else if (!a && actions.some((x) => x.code === e.code && binds[x.id] && binds[x.id] !== e.code)) {
      e.stopImmediatePropagation(); // the old key no longer does an action you moved
    }
  };
  window.addEventListener('keydown', handler, true); window.addEventListener('keyup', handler, true);
}

/* ---------- controller ---------- */
/**
 * hooks: { move(x, y), look(dx, dy) [radians], fire(bool), aim(bool), press(code, down) — a built-in key code,
 *          active() → is the game in play }
 * map: button index → built-in key code (or 'fire' / 'aim'). Standard mapping (Xbox / PlayStation layout).
 */
export class GamepadInput {
  constructor(hooks, map, getSettings) {
    this.hooks = hooks; this.map = map; this.get = getSettings; this.prev = []; this.connected = false; this.name = '';
    window.addEventListener('gamepadconnected', (e) => { this.connected = true; this.name = e.gamepad.id; hooks.notice?.(`Controller connected: ${e.gamepad.id.replace(/\(.*\)/, '').trim() || 'gamepad'}`); });
    window.addEventListener('gamepaddisconnected', () => { this.connected = false; this.release(); hooks.notice?.('Controller disconnected.'); });
  }
  release() { for (const [i, code] of Object.entries(this.map)) if (this.prev[i]) this._btn(code, false); this.prev = []; this.hooks.move(0, 0); }
  _btn(code, down) { if (code === 'fire') this.hooks.fire(down); else if (code === 'aim') this.hooks.aim(down); else this.hooks.press(code, down); }
  poll(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = [...pads].find((g) => g && g.connected);
    if (!p) return false;
    this.connected = true;
    const dz = (v) => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);
    const s = this.get(), play = this.hooks.active();
    const mx = dz(p.axes[0] || 0), my = dz(p.axes[1] || 0), lx = dz(p.axes[2] || 0), ly = dz(p.axes[3] || 0);
    this.hooks.move(play ? mx : 0, play ? -my : 0);
    if (play && (lx || ly)) { const k = 2.8 * (s.padSens || 1) * dt; this.hooks.look(-lx * Math.abs(lx) * k, -ly * Math.abs(ly) * k * (s.invertY ? -1 : 1)); }
    for (const [i, code] of Object.entries(this.map)) {
      const b = p.buttons[i], on = !!b && (b.pressed || b.value > 0.35);
      if (on !== !!this.prev[i]) { this.prev[i] = on; this._btn(code, on); }
    }
    return true;
  }
}
/** The controller layout shown in the settings panel. */
export const PAD_LABELS = ['A / ✕', 'B / ○', 'X / □', 'Y / △', 'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2', 'VIEW / SHARE', 'MENU / OPTIONS', 'L3', 'R3', 'D-PAD ↑', 'D-PAD ↓', 'D-PAD ←', 'D-PAD →'];

/* ---------- settings panel ---------- */
/** Renders difficulty, subtitles, look, controller map and key remapping into `root`. */
export function renderSettings(root, opts) {
  const { actions, settings, onChange, padMap = {}, padActions = {}, title = 'SETTINGS' } = opts;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const save = () => { saveSettings(settings); applySubtitles(settings); onChange?.(settings); };
  root.textContent = '';
  root.append(el('h3', 'gs-title gold', title));
  // difficulty
  const dWrap = el('div', 'gs-row'); dWrap.append(el('div', 'gs-label mono', 'DIFFICULTY'));
  const dBtns = el('div', 'gs-pills');
  for (const d of Object.values(DIFFICULTY)) {
    const b = el('button', 'gs-pill' + (settings.difficulty === d.id ? ' on' : ''), d.label); b.type = 'button'; b.title = d.desc;
    b.addEventListener('click', () => { settings.difficulty = d.id; save(); renderSettings(root, opts); }); dBtns.append(b);
  }
  dWrap.append(dBtns, el('div', 'gs-hint mono', diff(settings).desc)); root.append(dWrap);
  // subtitles
  const sWrap = el('div', 'gs-row'); sWrap.append(el('div', 'gs-label mono', 'SUBTITLES'));
  const sBtns = el('div', 'gs-pills');
  const tog = (label, on, fn) => { const b = el('button', 'gs-pill' + (on ? ' on' : ''), label); b.type = 'button'; b.addEventListener('click', () => { fn(); save(); renderSettings(root, opts); }); sBtns.append(b); };
  tog(settings.subtitles.on ? 'ON' : 'OFF', settings.subtitles.on, () => { settings.subtitles.on = !settings.subtitles.on; });
  for (const [z, n] of [['s', 'SMALL'], ['m', 'MEDIUM'], ['l', 'LARGE'], ['xl', 'XL']]) tog(n, settings.subtitles.size === z, () => { settings.subtitles.size = z; });
  tog('SOLID BACKGROUND', settings.subtitles.bg, () => { settings.subtitles.bg = !settings.subtitles.bg; });
  sWrap.append(sBtns); root.append(sWrap);
  // look
  const lWrap = el('div', 'gs-row'); lWrap.append(el('div', 'gs-label mono', 'LOOK'));
  const slider = (label, key, min, max) => {
    const l = el('label', 'gs-slider mono'); const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = 0.05; i.value = settings[key];
    const v = el('b', null, `${(+settings[key]).toFixed(2)}×`); i.addEventListener('input', () => { settings[key] = +i.value; v.textContent = `${(+i.value).toFixed(2)}×`; save(); });
    l.append(label + ' ', i, v); lWrap.append(l);
  };
  slider('MOUSE / TOUCH', 'sens', 0.3, 2.5); slider('CONTROLLER', 'padSens', 0.3, 2.5);
  const inv = el('button', 'gs-pill' + (settings.invertY ? ' on' : ''), `INVERT Y: ${settings.invertY ? 'ON' : 'OFF'}`); inv.type = 'button';
  inv.addEventListener('click', () => { settings.invertY = !settings.invertY; save(); renderSettings(root, opts); }); lWrap.append(inv); root.append(lWrap);
  // key remapping
  const kWrap = el('div', 'gs-row'); kWrap.append(el('div', 'gs-label mono', 'KEYBOARD — click an action, then press the new key (ESC cancels)'));
  const grid = el('div', 'gs-keys');
  for (const a of actions) {
    const b = el('button', 'gs-key mono'); b.type = 'button';
    const cur = settings.binds[a.id] || a.code, clash = actions.some((x) => x !== a && (settings.binds[x.id] || x.code) === cur);
    b.append(el('span', null, a.label), el('b', clash ? 'clash' : null, keyName(cur)));
    b.addEventListener('click', () => {
      b.classList.add('listening'); b.lastChild.textContent = 'PRESS A KEY…';
      const cap = (e) => {
        e.preventDefault(); e.stopImmediatePropagation(); window.removeEventListener('keydown', cap, true);
        if (e.code !== 'Escape') { if (e.code === a.code) delete settings.binds[a.id]; else settings.binds[a.id] = e.code; save(); }
        renderSettings(root, opts);
      };
      window.addEventListener('keydown', cap, true);
    });
    grid.append(b);
  }
  const reset = el('button', 'gs-pill', 'RESET KEYS'); reset.type = 'button'; reset.addEventListener('click', () => { settings.binds = {}; save(); renderSettings(root, opts); });
  kWrap.append(grid, reset); root.append(kWrap);
  // controller map
  const pWrap = el('div', 'gs-row'); pWrap.append(el('div', 'gs-label mono', 'CONTROLLER — left stick move · right stick look'));
  const pg = el('div', 'gs-keys');
  for (const [i, code] of Object.entries(padMap)) { const r = el('div', 'gs-key mono'); r.append(el('span', null, padActions[code] || code), el('b', null, PAD_LABELS[i])); pg.append(r); }
  pWrap.append(pg); root.append(pWrap);
}
