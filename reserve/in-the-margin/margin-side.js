// IN THE MARGIN: the side expeditions, the pages at the back of the Ledger. What every one of them shares: the voice, the words on screen, the
// choices, the ending, the save and the cards in the Library. Each expedition brings its own rules and scene. Copied in by reserve/in-the-margin/wire.mjs.
export const SIDE_KEY = 'inTheMargin.side.v1';
export function loadSide(storage) { try { const s = JSON.parse((storage || localStorage).getItem(SIDE_KEY)); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch { return {}; } }
export function storeSide(id, end, storage) { const s = loadSide(storage); s[id] = { end }; try { (storage || localStorage).setItem(SIDE_KEY, JSON.stringify(s)); } catch {} return s; }
/** The same file name the site's narrator gives a line (axiom0-casino/floor/narrator.js; the reserve test compares them). */
export function clip(text) { let a = 2166136261, b = 5381; for (const c of String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()) { const k = c.codePointAt(0); a = Math.imul(a ^ k, 16777619); b = (Math.imul(b, 33) + k) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const el = (tag, more = {}, ...kids) => { const e = Object.assign(document.createElement(tag), more); e.append(...kids); return e; };

/** One line at a time, on screen and out loud. With the sound off, the words stay up long enough to read. */
export class Voice {
  constructor(muted, folder = 'assets/side-voice/') { this.muted = muted; this.folder = folder; this.q = []; this.now = null; this.sound = null; }
  get quiet() { return !this.now && !this.q.length; }
  say(lines, then) { for (const l of typeof lines === 'string' ? [['', lines]] : lines) this.q.push(l); if (then) this.q.push(then); }
  /** Something that can't wait: only when nobody is talking. */
  aside(text) { if (this.quiet) this.say(text); }
  stop() { this.q = []; this.end(); }
  end() { if (this.sound) { this.sound.pause(); this.sound = null; } this.now = null; }
  step(dt) {
    if (this.now) { this.now.t -= dt; if (this.sound && this.muted()) { this.sound.pause(); this.sound = null; } if (this.sound ? this.sound.ended || this.sound.error || this.now.t < -25 : this.now.t <= 0) this.end(); }
    while (!this.now && this.q.length) { const l = this.q.shift(); if (typeof l === 'function') { l(); continue; } this.now = { who: l[0], text: l[1], t: 1 + l[1].length / 17 }; if (!this.muted()) { const a = this.sound = new Audio(this.folder + clip(l[1]) + '.mp3'); a.play().catch(() => { if (this.sound === a) this.sound = null; }); } }
    return this.now;
  }
}
/** A page of the Ledger over the game: some words and one or more buttons. The mountain waits while it's up. */
function page(kids, picks, done) {
  const card = el('div', { className: 'modal-card' }, ...kids), box = el('div', { className: 'modal side-page' }, card); card.style.cssText = 'max-width:520px;max-height:92dvh;overflow:auto;text-align:left';
  picks.forEach(([id, text]) => { const b = el('button', { className: 'btn', type: 'button', textContent: text }); b.style.cssText = 'display:block;width:100%;margin-top:.55rem;min-height:46px'; b.dataset.pick = id; b.onclick = () => { box.remove(); done(id); }; card.append(b); });
  for (const n of ['keydown', 'keyup']) box.addEventListener(n, (e) => { e.stopPropagation(); if (n === 'keyup' || e.repeat) return; const bs = [...box.querySelectorAll('button')], i = bs.indexOf(document.activeElement), d = /^(ArrowDown|KeyS)$/.test(e.code) || (e.code === 'Tab' && !e.shiftKey) ? 1 : /^(ArrowUp|KeyW|Tab)$/.test(e.code) ? -1 : 0; if (d) { e.preventDefault(); bs[(i + d + bs.length) % bs.length].focus(); } else if (/^Digit[1-9]$/.test(e.code)) bs[+e.code[5] - 1]?.click(); });
  if (document.pointerLockElement) document.exitPointerLock(); document.body.append(box); box.querySelector('button').focus({ preventScroll: true }); return box;
}
const p = (text, cls = '') => { const e = el('p', { textContent: text, className: cls }); e.style.cssText = 'margin:.55rem 0;line-height:1.5'; return e; };
/** Start expedition E on the mountain. g: what expedition.js hands over. Returns { step, dispose, state }. */
export function begin(E, g) {
  const V = new Voice(() => g.audio.muted), msg = document.getElementById('hud-msg'), here = {}; let box = null, over = false, shown = null;
  const api = { ...g, voice: V, ask(q, then) { box = page([p(q.q, 'guru-line')], q.picks, (id) => { box = null; then(id); }); }, get waiting() { return !!box; },
    finish(how) { over = true; const e = E.endings[how]; storeSide(E.id, how); V.stop(); V.say(e.text); box = page([el('h3', { textContent: e.title }), p(e.text)], [['leave', 'Back to the Library']], () => { box = null; document.getElementById('btn-quit').click(); }); } };
  const S = E.scene(api); V.say(E.blurb); V.say(E.rule);
  box = page([el('p', { className: 'kicker', textContent: 'FROM THE BACK OF THE LEDGER' }), el('h3', { textContent: E.name }), p(E.blurb), p(E.rule), p('True: ' + E.facts.join(' ') + ' ' + E.invented, 'fine'), p('Streets ' + E.credit, 'mono fine')], [['go', E.take || 'Take the lantern']], () => { box = null; V.stop(); S.start(); });
  return { state: S, voice: V, get page() { return box; }, get over() { return over; },
    step(dt, now) {
      const P = g.player; if (box) { if (!here.pos) { here.pos = P.pos.clone(); } P.pos.copy(here.pos); P.vel.set(0, 0, 0); } else here.pos = null;
      const line = V.step(dt); if (line) { msg.textContent = line.who ? `${line.who}: ${line.text}` : line.text; msg.classList.toggle('show', !box); shown = line; } else if (shown) { shown = null; msg.classList.remove('show'); }
      S.step(dt, { ...now, waiting: !!box });
    },
    dispose() { V.stop(); if (box) box.remove(); S.dispose?.(); } };
}
/** The cards in the Library. */
export function sideBoard(list, play) {
  const board = document.getElementById('side-board'); if (!board) return; const done = loadSide(); board.textContent = '';
  for (const E of list) { const got = E.endings[done[E.id]?.end], c = el('button', { type: 'button', className: 'card' }, el('h3', { textContent: E.name }), el('p', { className: 'modes mono', textContent: E.place.toUpperCase() }), el('p', { className: 'tag', textContent: E.blurb }), el('span', { className: 'state mono', textContent: got ? `WRITTEN: ${got.title.toUpperCase()}` : 'OPEN THE PAGE' })); c.dataset.state = got ? 'climbed' : 'open'; c.dataset.side = E.id; c.onclick = () => play(E); board.append(c); }
}
