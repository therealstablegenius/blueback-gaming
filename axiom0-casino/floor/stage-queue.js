/**
 * STAGE QUEUE — what the Sankofa Stage plays, and the hidden Admin Stage Controller.
 *
 * State: { queue[], loop, autoRotate, nowPlaying:{id,startedAt}, version }.
 * Sync:  server (GET /api/stage/queue, polled) so every visitor's stage follows the
 *        admin; BroadcastChannel + localStorage so tabs on one computer sync at once.
 * Admin: Shift + A (or the ⚙ button in Help). Writes need the casino admin key,
 *        typed by the admin and kept for this tab only. Without it — or if the
 *        server has no admin key configured — changes stay in this browser.
 * Local video files play only in the browser that picked them (never uploaded).
 */
import { mediaKind } from './amphitheater.js';
import { LIVE_LOCAL } from './stage-presets.js';

const ENERGY = ['chaos', 'thrash', 'heavy', 'groove', 'jazz', 'ambient'];
const LS = 'bb-stage-local', KEYS = 'bb-stage-key';
const listeners = new Set();
let state = null, serverTime = 0, localMode = false;
const files = new Map(); // id -> object URL (this browser only)
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('bb-stage') : null;

const uid = () => 'trk-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
function emit(source) { listeners.forEach((fn) => fn(state, source)); }
export function onStage(fn) { listeners.add(fn); if (state) fn(state, 'initial'); return () => listeners.delete(fn); }
export function stageState() { return state; }
export function trackUrl(t) { return t ? (files.get(t.id) || t.url) : ''; }

function setState(next, source) {
  if (!next) return;
  if (state && next.version != null && state.version != null && next.version < state.version && source === 'server') return;
  const changed = JSON.stringify(next) !== JSON.stringify(state);
  state = next; if (changed) emit(source);
}

async function pull() {
  try {
    const r = await fetch('/api/stage/queue', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json(); serverTime = d.serverTime || 0;
    if (!localMode) setState(d, 'server');
  } catch {
    if (!state) { try { setState(JSON.parse(localStorage.getItem(LS) || 'null'), 'local'); } catch { /* no storage */ } }
  }
}
export function startStageSync() {
  try { if (localStorage.getItem(LS + '-mode') === '1') { localMode = true; setState(JSON.parse(localStorage.getItem(LS) || 'null'), 'local'); } } catch { /* ignore */ }
  pull(); setInterval(() => { if (!document.hidden) pull(); }, 6000);
  channel?.addEventListener('message', (e) => { if (e.data && e.data.type === 'stage') setState(e.data.state, 'tab'); });
  window.addEventListener('storage', (e) => { if (e.key === LS && localMode && e.newValue) { try { setState(JSON.parse(e.newValue), 'tab'); } catch { /* ignore */ } } });
}
// Seconds into the current track, by the server's clock.
export function stageOffset() {
  if (!state || !state.nowPlaying) return 0;
  const now = serverTime ? serverTime + (performance.now() - pulledAt) / 1000 : Date.now() / 1000;
  return Math.max(0, now - state.nowPlaying.startedAt);
}
let pulledAt = performance.now();
setInterval(() => { pulledAt = performance.now(); }, 6000);

/* ---------------- admin writes ---------------- */

async function push(next, { playNow = null, stop = false } = {}) {
  const body = { queue: next.queue.map(({ id, title, artist, genre, url, bpm, energy, category }) => ({ id, title, artist, genre, url: /^blob:/.test(url) ? '' : url, bpm, energy, category })), loop: next.loop, autoRotate: next.autoRotate };
  if (playNow) body.playNow = playNow; if (stop) body.stop = true;
  const key = sessionStorage.getItem(KEYS) || '';
  if (!localMode && key) {
    try {
      const r = await fetch('/api/admin/stage/queue', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': key }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setState(d, 'admin'); channel?.postMessage({ type: 'stage', state: d }); return { ok: true, where: 'everyone' }; }
      return { ok: false, error: d.error || ('Server said ' + r.status) };
    } catch { return { ok: false, error: 'Could not reach the server' }; }
  }
  if (!localMode && !key) return { ok: false, error: 'unlock with the admin key, or choose “Use this browser only”' };
  // Local mode: this browser (and its other tabs) only.
  const s = { ...next, version: (state?.version || 0) + 1, nowPlaying: stop ? null : playNow ? { id: playNow, startedAt: Date.now() / 1000 } : next.nowPlaying };
  try { localStorage.setItem(LS, JSON.stringify(s)); } catch { /* ignore */ }
  setState(s, 'admin'); channel?.postMessage({ type: 'stage', state: s });
  return { ok: true, where: 'this browser' };
}

// A player that reached the end of a track moves the stage on. The admin's copy
// tells the server; everyone else just follows locally until the next poll.
export function advance(fromId) {
  if (!state || !state.queue.length) return;
  const q = state.queue, i = Math.max(0, q.findIndex((t) => t.id === fromId));
  let next = null;
  for (let k = 1; k <= q.length; k++) { const j = i + k; if (j >= q.length && !state.loop) break; const t = q[j % q.length]; if (trackUrl(t)) { next = t; break; } }
  if (!next) return;
  if (sessionStorage.getItem(KEYS) || localMode) push(state, { playNow: next.id });
  else setState({ ...state, nowPlaying: { id: next.id, startedAt: Date.now() / 1000 }, version: state.version }, 'local-advance');
}

/* ---------------- the overlay ---------------- */

export function mountAdmin(container, { onLocalFile } = {}) {
  const el = document.createElement('div'); el.className = 'ow-admin'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Admin Stage Controller');
  el.innerHTML = '';
  const h = (tag, attrs = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v); } kids.flat().forEach((c) => n.append(c instanceof Node ? c : document.createTextNode(String(c)))); return n; };
  const status = h('p', { class: 'ow-admin-status', role: 'status' }, 'Not signed in. Changes stay in this browser.');
  const keyInput = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Casino admin key', 'aria-label': 'Casino admin key' });
  const keyBtn = h('button', { type: 'button', class: 'ow-btn ow-gold' }, 'Unlock');
  const localBtn = h('button', { type: 'button', class: 'ow-btn' }, 'Use this browser only');
  const url = h('input', { type: 'url', placeholder: 'https://…  (MP4, WebM, M3U8 or YouTube)', 'aria-label': 'Video link' });
  const file = h('input', { type: 'file', accept: 'video/*', 'aria-label': 'Local video file (this browser only)' });
  const title = h('input', { placeholder: 'Track title', maxlength: 120, 'aria-label': 'Track title' });
  const artist = h('input', { placeholder: 'Artist', maxlength: 80, 'aria-label': 'Artist' });
  const genre = h('input', { placeholder: 'Genre tag', maxlength: 40, 'aria-label': 'Genre tag' });
  const bpm = h('input', { type: 'number', min: 40, max: 260, value: 120, 'aria-label': 'BPM' });
  const energy = h('select', { 'aria-label': 'Energy' }, ENERGY.map((e) => h('option', { value: e }, e)));
  const category = h('input', { placeholder: 'Category (e.g. Genesis Rotation)', maxlength: 40, 'aria-label': 'Category' });
  const add = h('button', { type: 'button', class: 'ow-btn ow-gold' }, 'Add to queue');
  const loop = h('input', { type: 'checkbox', 'aria-label': 'Loop queue' });
  const rotate = h('input', { type: 'checkbox', 'aria-label': 'Auto-rotate screens' });
  const stopBtn = h('button', { type: 'button', class: 'ow-btn' }, 'Stop stage');
  const list = h('ol', { class: 'ow-queue', 'aria-label': 'Stage queue' });
  const bulk = h('textarea', { rows: 4, placeholder: 'https://www.youtube.com/channel/UC…/live | City of Kansas City | Channel 2 LIVE\nhttps://www.youtube.com/watch?v=… | System of a Down | Official video | 120 | chaos', 'aria-label': 'Links to add, one per line' });
  const bulkBtn = h('button', { type: 'button', class: 'ow-btn ow-gold' }, 'Add all to queue');
  const presetBtn = h('button', { type: 'button', class: 'ow-btn' }, 'Restore Live & Local (Channel 2, council, TV picks)');
  const close = h('button', { type: 'button', class: 'ow-btn ow-close', 'aria-label': 'Close admin' }, '×');
  el.append(
    h('header', {}, h('strong', {}, 'ADMIN STAGE CONTROLLER'), close),
    h('div', { class: 'ow-row' }, keyInput, keyBtn, localBtn), status,
    h('fieldset', {}, h('legend', {}, 'Add a track'), url, h('label', { class: 'ow-file' }, 'or a local file (this browser only) ', file),
      h('div', { class: 'ow-row' }, title, artist), h('div', { class: 'ow-row' }, genre, category), h('div', { class: 'ow-row' }, h('label', {}, 'BPM ', bpm), h('label', {}, 'Energy ', energy), add)),
    h('fieldset', {}, h('legend', {}, 'Load a whole list'), bulk,
      h('p', { class: 'ow-fine' }, 'One per line:  link | artist | title | BPM | energy   (only the link is required). YouTube videos and live channels (youtube.com/channel/…/live), MP4, WebM, M3U8 and kansascity.granicus.com players all work.'),
      h('div', { class: 'ow-row' }, bulkBtn, presetBtn)),
    h('div', { class: 'ow-row ow-toggles' }, h('label', {}, loop, ' Loop queue'), h('label', {}, rotate, ' Auto-rotate screens'), stopBtn),
    list,
    h('p', { class: 'ow-fine' }, 'YouTube plays on the centre screen; MP4/HLS plays on all three and drives the world from its real audio when the host allows it. Drag to reorder, or use ↑ ↓.'));
  container.appendChild(el);

  const say = (t) => { status.textContent = t; };
  const editable = () => (state ? JSON.parse(JSON.stringify(state)) : { queue: [], loop: true, autoRotate: true, nowPlaying: null });
  async function save(next, opts) { say('Saving…'); const r = await push(next, opts); say(r.ok ? `Saved for ${r.where}.` : `Not saved: ${r.error}`); render(); }

  keyBtn.addEventListener('click', async () => {
    const k = keyInput.value.trim(); keyInput.value = '';
    if (k.length < 32) { say('That key is too short.'); return; }
    try {
      const r = await fetch('/api/admin/stage/queue', { headers: { 'X-Admin-Key': k } });
      if (r.ok) { sessionStorage.setItem(KEYS, k); localMode = false; try { localStorage.removeItem(LS + '-mode'); } catch { /* ignore */ } say('Unlocked. Changes go to every visitor.'); setState(await r.json(), 'server'); }
      else say(r.status === 401 ? 'Key not accepted (or admin access is not set up on the server).' : 'Server said ' + r.status);
    } catch { say('Could not reach the server.'); }
  });
  localBtn.addEventListener('click', () => { localMode = true; try { localStorage.setItem(LS + '-mode', '1'); } catch { /* ignore */ } say('Local mode: changes stay in this browser and its tabs.'); });
  add.addEventListener('click', () => {
    const next = editable(); const id = uid();
    let link = url.value.trim();
    if (file.files && file.files[0]) { const obj = URL.createObjectURL(file.files[0]); files.set(id, obj); onLocalFile && onLocalFile(id); link = ''; if (!title.value) title.value = file.files[0].name.replace(/\.[^.]+$/, ''); }
    if (link && mediaKind(link) === 'unknown') { say('That link is not an MP4, WebM, M3U8 or YouTube URL.'); return; }
    next.queue.push({ id, title: title.value.trim() || 'Untitled', artist: artist.value.trim() || 'Unknown artist', genre: genre.value.trim(), url: link, bpm: Math.max(40, Math.min(260, +bpm.value || 120)), energy: energy.value, category: category.value.trim() });
    url.value = ''; title.value = ''; artist.value = ''; genre.value = ''; file.value = '';
    save(next);
  });
  bulkBtn.addEventListener('click', () => {
    const next = editable(); let added = 0, skipped = 0;
    for (const raw of bulk.value.split(/\n+/)) {
      const [link, a, t, b, e] = raw.split('|').map((x) => (x || '').trim()); if (!link) continue;
      if (mediaKind(link) === 'unknown' || mediaKind(link) === 'none' || next.queue.length >= 80) { skipped++; continue; }
      next.queue.push({ id: uid(), title: t || 'Untitled', artist: a || 'Unknown artist', genre: '', url: link, bpm: Math.max(40, Math.min(260, +b || 120)), energy: ENERGY.includes(e) ? e : 'groove', category: '' }); added++;
    }
    if (!added) { say(skipped ? 'None of those links are YouTube, MP4/WebM/M3U8 or Granicus links.' : 'Paste at least one link.'); return; }
    bulk.value = ''; save(next).then(() => { if (skipped) say(`Added ${added}; skipped ${skipped} link${skipped > 1 ? 's' : ''} that would not play.`); });
  });
  presetBtn.addEventListener('click', () => {
    const next = editable(); const have = new Set(next.queue.map((t) => t.id));
    const add = LIVE_LOCAL.filter((t) => !have.has(t.id)).map((t) => ({ ...t }));
    if (!add.length) { say('Live & Local is already in the queue.'); return; }
    next.queue.unshift(...add); save(next);
  });
  loop.addEventListener('change', () => { const n = editable(); n.loop = loop.checked; save(n); });
  rotate.addEventListener('change', () => { const n = editable(); n.autoRotate = rotate.checked; save(n); });
  stopBtn.addEventListener('click', () => save(editable(), { stop: true }));
  close.addEventListener('click', () => toggle(false));

  let dragId = null;
  function render() {
    const s = state; if (!s) return;
    loop.checked = !!s.loop; rotate.checked = !!s.autoRotate;
    list.replaceChildren(...s.queue.map((t, i) => {
      const playing = s.nowPlaying && s.nowPlaying.id === t.id;
      const linkIn = h('input', { type: 'url', value: t.url || '', placeholder: files.has(t.id) ? 'Local file (this browser)' : 'Paste official video link', 'aria-label': 'Link for ' + t.artist });
      linkIn.addEventListener('change', () => { const n = editable(); const v = linkIn.value.trim(); if (v && mediaKind(v) === 'unknown') { say('That link is not an MP4, WebM, M3U8 or YouTube URL.'); return; } n.queue[i].url = v; if (n.queue[i].title === 'Add official video link' && v) n.queue[i].title = 'Official video'; save(n); });
      const move = (d) => { const n = editable(); const j = i + d; if (j < 0 || j >= n.queue.length) return; [n.queue[i], n.queue[j]] = [n.queue[j], n.queue[i]]; save(n); };
      const li = h('li', { class: playing ? 'playing' : '', draggable: 'true' },
        h('span', { class: 'ow-q-main' }, h('strong', {}, t.artist), ' — ', t.title, h('small', {}, ` ${t.genre || ''} · ${t.bpm} BPM · ${t.energy}${t.category ? ' · ' + t.category : ''}`)),
        linkIn,
        h('span', { class: 'ow-q-btns' },
          h('button', { type: 'button', class: 'ow-btn ow-gold', onclick: () => { if (!trackUrl(t)) { say('Add a link first.'); return; } save(editable(), { playNow: t.id }); } }, playing ? 'Restart' : 'Play now'),
          h('button', { type: 'button', class: 'ow-btn', onclick: () => { const n = editable(); const cur = n.nowPlaying ? n.queue.findIndex((x) => x.id === n.nowPlaying.id) : -1; const [it] = n.queue.splice(i, 1); n.queue.splice(Math.min(n.queue.length, cur < i ? cur + 1 : cur), 0, it); save(n); } }, 'Up next'),
          h('button', { type: 'button', class: 'ow-btn', 'aria-label': 'Move up', onclick: () => move(-1) }, '↑'),
          h('button', { type: 'button', class: 'ow-btn', 'aria-label': 'Move down', onclick: () => move(1) }, '↓'),
          h('button', { type: 'button', class: 'ow-btn', 'aria-label': 'Remove ' + t.artist, onclick: () => { const n = editable(); n.queue.splice(i, 1); save(n); } }, '✕')));
      li.addEventListener('dragstart', () => { dragId = t.id; li.classList.add('drag'); });
      li.addEventListener('dragend', () => li.classList.remove('drag'));
      li.addEventListener('dragover', (e) => e.preventDefault());
      li.addEventListener('drop', (e) => { e.preventDefault(); if (!dragId || dragId === t.id) return; const n = editable(); const from = n.queue.findIndex((x) => x.id === dragId); const [it] = n.queue.splice(from, 1); n.queue.splice(n.queue.findIndex((x) => x.id === t.id) + (from <= i ? 1 : 0), 0, it); dragId = null; save(n); });
      return li;
    }));
  }
  onStage(() => { if (!el.hidden) render(); });
  function toggle(on = el.hidden) {
    el.hidden = !on;
    if (on) { render(); say(sessionStorage.getItem(KEYS) && !localMode ? 'Unlocked. Changes go to every visitor.' : localMode ? 'Local mode: changes stay in this browser and its tabs.' : 'Enter the casino admin key to change the stage for everyone.'); keyInput.focus(); }
  }
  return { toggle, el };
}
