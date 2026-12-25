/**
 * THE NARRATOR — every game, read out loud. Howard (Dec 23, 2026): "every game should be narrated with feeling emotion and ferver".
 * It does two things, on every page that loads it, and only for words that have a recording (said.json, said-voice/):
 *   1. A game that asks the browser to talk gets the recorded voice instead of the robot one. Same calls, same events.
 *   2. Words that come up on the screen (captions, goals, warnings, cards, endings) are read when they appear.
 * Words with no recording are left exactly as they were. The words come from the games' own source: deploy/narrate-lines.mjs.
 * One player, woken by the first tap. Lines take turns; stale ones are dropped. Nothing is sent anywhere.
 */
/** Only the words count: no case, no punctuation, no quotes, no emoji. The caption and the recording always agree. */
export const bare = (t) => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** File name for a line, from its words. */
export function name(text) { let a = 2166136261, b = 5381; for (const c of bare(text)) { const k = c.codePointAt(0); a = Math.imul(a ^ k, 16777619); b = (Math.imul(b, 33) + k) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const KEY = 'bb-narrator-off', AGAIN = 40000, STALE = 6000, HERE = /^http/.test(import.meta.url) ? new URL('./', import.meta.url).href : '/casino-floor/';
const hush = () => { const b = new Uint8Array(2044), d = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 2036, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 48000, true); d.setUint32(28, 96000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, 2000, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };

export class Narrator {
  constructor({ have = new Set(), audio = () => new Audio(), from = HERE + 'said-voice/', now = () => performance.now(), off = false } = {}) { Object.assign(this, { have, from, now, off }); this.el = audio(); this.queue = []; this.current = null; this.said = new Map(); this.awake = false; this.log = []; this.failed = 0; this.robot = () => false; this.el.onended = () => this.finish(true); this.el.onerror = () => { if (this.current) { this.failed++; this.finish(false); } }; }
  get on() { return !this.off && !this.shut && globalThis.BBAudio?.enabled !== false; }
  /** The recording for these words, or null. */
  find(text) { if (!text || text.length > 900) return null; const n = name(text); return this.have.has(n) ? n : null; }
  wake() { if (this.awake) return; this.awake = true; if (this.current) return; this.el.src = hush(); this.el.play()?.catch?.(() => { this.awake = false; }); }
  /** From the screen: waits its turn, isn't repeated for a while. */
  read(text) { const clip = this.find(text), t = this.now(); if (!clip || !this.on || !this.awake || t - (this.said.get(clip) ?? -1e9) < AGAIN) return false; this.said.set(clip, t); this.queue.push({ clip, at: t }); if (this.queue.length > 4) this.queue.shift(); if (!this.current) this.next(); return true; }
  /** From a game that called the browser's speech. u: its utterance; it gets its start and end like always. */
  utter(u, clip) { this.said.set(clip, this.now()); this.queue = this.queue.filter((q) => q.clip !== clip); this.queue.push({ clip, u, at: this.now() }); if (!this.current) this.next(); }
  next() { let q = this.queue.shift(); while (q && !q.u && this.now() - q.at > STALE) q = this.queue.shift(); if (!q) return; if (!q.u && this.robot()) { this.queue.unshift(q); clearTimeout(this.later); this.later = setTimeout(() => { if (!this.current) this.next(); }, 400); return; } this.current = q; this.log.push(q.clip); this.el.src = this.from + q.clip + '.mp3'; this.el.volume = q.u?.volume ?? 1; clearTimeout(this.slow); this.slow = setTimeout(() => { if (this.current === q && !this.el.currentTime) this.el.onerror(); }, 9000); const p = this.el.play(); p?.then?.(() => this.tell(q, 'start'))?.catch?.((e) => { if (this.current === q && e?.name !== 'AbortError') this.el.onerror(); }); }
  tell(q, type) { try { q.u?.dispatchEvent?.(new Event(type)); } catch { /* the game's own handler */ } }
  finish() { const q = this.current; this.current = null; clearTimeout(this.slow); if (q) this.tell(q, 'end'); if (!this.current) this.next(); }
  /** Cut off: everything a game queued ends too, the way the browser does it. */
  cancel(all = false) { const mine = this.queue.filter((q) => q.u); this.queue = all ? [] : this.queue.filter((q) => !q.u); if (this.current && (all || this.current.u)) { this.el.pause(); this.finish(); } for (const q of mine) this.tell(q, 'end'); }
  set(on) { this.off = !on; try { localStorage.setItem(KEY, on ? '0' : '1'); } catch { /* not saved */ } if (!on) this.cancel(true); this.paint?.(); }
}

/** Sit between the game and the browser's speech. */
export function takeOver(synth, me) {
  const speak = synth.speak.bind(synth), cancel = synth.cancel.bind(synth), pause = synth.pause.bind(synth), resume = synth.resume.bind(synth), was = (k) => { let p = synth; while (p && !Object.getOwnPropertyDescriptor(p, k)) p = Object.getPrototypeOf(p); const d = p && Object.getOwnPropertyDescriptor(p, k); return () => (d?.get ? d.get.call(synth) : d?.value ?? false); }, talking = was('speaking'), waiting = was('pending'), put = (k, v) => { try { Object.defineProperty(synth, k, { configurable: true, ...v }); } catch { /* a browser that won't allow it */ } };
  me.robot = () => talking(); put('speak', { value: (u) => { const clip = me.on && me.find(u.text); if (!clip) return speak(u); me.utter(u, clip); } }); put('cancel', { value: () => { me.cancel(); cancel(); } }); put('pause', { value: () => { if (me.current?.u) me.el.pause(); pause(); } }); put('resume', { value: () => { if (me.current?.u) me.el.play()?.catch?.(() => {}); resume(); } }); put('speaking', { get: () => !!me.current?.u || talking() }); put('pending', { get: () => me.queue.some((q) => q.u) || waiting() });
}

/** Watch the page for words that have a voice. */
export function watch(me, root = document.body) {
  const seen = new WeakMap(), dirty = new Set(), shown = (e) => e.isConnected && e.getClientRects().length > 0 && !e.closest('.sx8,[data-noread],textarea,input,script,style,[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  const look = (n) => { const t = n.textContent; if (!t || t.length > 900 || t.length < 4) return false; if (seen.get(n) === t && n.nodeType === 3) return false; seen.set(n, t); const e = n.nodeType === 3 ? n.parentElement : n; return !!e && !!me.find(t) && shown(e) && me.read(t); };
  const sweep = (top) => { if (look(top)) return; let n = 0; const w = document.createTreeWalker(top, 5); while (w.nextNode() && n++ < 160) if (look(w.currentNode)) while (w.currentNode.firstChild && w.lastChild()) { /* its parts are already in it */ } };
  const run = () => { timer = 0; if (!me.on || !me.awake) { dirty.clear(); return; } const list = [...dirty].slice(0, 80); dirty.clear(); for (const n of list) { if (!n.isConnected) continue; let up = n.nodeType === 3 ? n.parentElement : n; const chain = [up, up?.parentElement].filter((e) => e && e !== root && e !== document.documentElement); if (!chain.some((e) => look(e)) && up && up !== root) sweep(up); } }; let timer = 0;
  new MutationObserver((list) => { for (const m of list) { if (m.type === 'childList') { for (const a of m.addedNodes) if (a.nodeType === 1 || a.nodeType === 3) dirty.add(a); } else if (m.type !== 'attributes' || !m.target.hidden) dirty.add(m.target); } if (!timer && dirty.size) timer = setTimeout(run, 90); }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  /** The first words on the page, once somebody is here to hear them. */
  const hello = () => setTimeout(() => { let n = 0; for (const e of root.querySelectorAll('h1,h2,p')) if (n < 2 && look(e)) n++; }, 500); return { hello, sweep };
}

/** The switch: one small button on an edge of the screen, moved along the edges to the nearest spot over none of the game's own controls. */
export function spot(W, H, w, h, taken) {
  const over = (x, y) => taken.reduce((sum, [l, t, r, b]) => sum + Math.max(0, Math.min(r, x + w) - Math.max(l, x)) * Math.max(0, Math.min(b, y + h) - Math.max(t, y)), 0), R = Math.max(8, W - w - 8), B = Math.max(8, H - h - 8), all = [];
  for (let x = R; x >= 8; x -= 8) all.push([x, 8]); for (let y = 8; y <= B; y += 8) all.push([R, y], [8, y]); for (let x = R; x >= 8; x -= 8) all.push([x, B]);
  let best = all[0], least = Infinity; for (const [x, y] of all) { const v = over(x, y); if (v < least) { best = [x, y]; least = v; } if (!v) break; } return best;
}
function settle(b) {
  Object.assign(b.style, { position: 'fixed', zIndex: '41', left: '0', top: '0', width: 'auto', minWidth: '0', height: '32px', minHeight: '32px', margin: '0', padding: '0 9px', font: '600 12px/1 system-ui, sans-serif', letterSpacing: '0', textTransform: 'none', whiteSpace: 'nowrap', color: '#f4efe6', background: 'rgba(12, 10, 16, .85)', border: '1px solid rgba(255, 176, 66, .55)', borderRadius: '8px', cursor: 'pointer', pointerEvents: 'auto' });
  if (matchMedia('(pointer: coarse)').matches) b.style.height = b.style.minHeight = '44px';
  for (const k of ['pointerdown', 'mousedown', 'touchstart']) b.addEventListener(k, (e) => e.stopPropagation()); document.body.append(b);
  const place = () => { if (document.hidden) return; const W = innerWidth, H = innerHeight, taken = [];
    for (const e of document.querySelectorAll('button, a, input, select, textarea, [role="button"], [role="slider"], [class*="stick"], [class*="joy"], [class*="pad"], [id*="stick"], [id*="joy"]')) { if (e === b) continue; const q = e.getBoundingClientRect(); if (q.width < 2 || q.height < 2 || q.right <= 0 || q.bottom <= 0 || q.left >= W || q.top >= H || q.width * q.height > W * H * 0.3 || (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue; taken.push([q.left - 6, q.top - 6, q.right + 6, q.bottom + 6]); }
    const x = b.offsetLeft, y = b.offsetTop, w = b.offsetWidth, h = b.offsetHeight; if (b.dataset.at === `${W}x${H}` && !taken.some(([l, t, r, u]) => l < x + w && r > x && t < y + h && u > y)) return; // clear where it is: stay put
    const [nx, ny] = spot(W, H, w, h, taken); b.style.left = nx + 'px'; b.style.top = ny + 'px'; b.dataset.at = `${W}x${H}`; };
  place(); addEventListener('resize', place); setInterval(place, 1000);
}

if (typeof document !== 'undefined' && document.querySelector('script[data-narrator]')) {
  let off = false; try { off = localStorage.getItem(KEY) === '1'; } catch { /* private window */ } const me = globalThis.BBNarrator = new Narrator({ off }); if (globalThis.speechSynthesis) takeOver(speechSynthesis, me);
  const go = () => { const first = !me.awake; me.wake(); if (first) eyes?.hello(); }; let eyes = null; for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, go, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!me.current) return; if (document.hidden) me.el.pause(); else me.el.play()?.catch?.(() => {}); }); addEventListener('blueback-sound', () => { if (globalThis.BBAudio?.enabled === false) me.cancel(true); });
  fetch(HERE + 'said.json').then((r) => (r.ok ? r.json() : { said: '' })).then((d) => { me.have = new Set(d.said.split(' ').filter(Boolean)); }).catch(() => { /* the words are still on the screen */ });
  const ready = () => { eyes = watch(me); const b = document.createElement('button'); b.type = 'button'; b.className = 'bb-say'; b.dataset.noread = ''; me.paint = () => { b.textContent = me.off ? 'Narrator off' : 'Narrator on'; b.style.opacity = me.off ? '.6' : '.9'; b.setAttribute('aria-pressed', String(!me.off)); }; b.addEventListener('click', (e) => { e.stopPropagation(); me.set(me.off); b.blur(); }); me.paint(); settle(b); }; if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
}
