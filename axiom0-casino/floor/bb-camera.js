/**
 * Your camera, shared with a resident, only if you choose: from the Monolith camera-perception kit, browser-only part.
 * Off until you press Enable. Video only, never the microphone. A CAMERA ON lamp with a Stop button stays on screen.
 * Stop, Close, hiding the tab or leaving the page stops the camera; it never starts again by itself.
 *
 * Every half second a tiny 64×48 copy of the frame is measured on this device: how bright, which colour tone, how much
 * changed since the last look. That's all. No faces, no identity, no emotions, no objects, and no frame leaves the device
 * or is saved. You decide to share those words ("bright lighting, blue tones, some frame change") with the resident
 * you have open; they answer in a scripted line that says what it is. A second box lets them keep it as a memory.
 * Camera words can't do anything in the game: no money, no doors, no commands.
 *
 * Not included: the kit's optional "send one frame to a local Ollama model". This site's security policy only lets
 * pages talk to https addresses, and that is Howard's decision to change, not this module's.
 */
export function frameStats(rgba, prev = null) {
  const n = rgba.length / 4; if (!Number.isInteger(n) || n < 1) throw Error('bad frame'); let r = 0, g = 0, b = 0, l = 0, changed = 0; const next = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const o = i * 4, y = Math.round(0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]); r += rgba[o]; g += rgba[o + 1]; b += rgba[o + 2]; l += y; next[i] = y; if (prev && prev.length === n && Math.abs(y - prev[i]) > 22) changed++; }
  r /= n; g /= n; b /= n; l /= n; const spread = Math.max(r, g, b) - Math.min(r, g, b), tone = spread < 14 ? 'neutral' : r >= g && r >= b ? 'red' : g >= b ? 'green' : 'blue';
  const light = l < 55 ? 'dim' : l > 175 ? 'bright' : 'moderately lit', motion = prev ? changed / n : null, move = motion === null ? 'no comparison yet' : motion > 0.2 ? 'a lot of frame change' : motion > 0.035 ? 'some frame change' : 'little frame change';
  return { luma: l, motion, tone, light, move, next, words: `${{ dim: 'dim light', bright: 'bright light' }[light] || 'moderate light'}, ${tone} tones, and ${move}` };
}
/** What a resident says back. Only about the words they were given, and honest about what those are. */
export const reply = (name, words) => `${name.split(' ')[0]}: From what you showed me, it's ${words}. That's only light and colour, not what's actually there.`;
/** Clean what gets shared: plain text, short. */
export const clean = (s) => String(s || '').replace(/[\x00-\x1f\x7f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);

const css = (el, o) => { Object.assign(el.style, o); return el; }, mk = (t, o = {}, text = '') => { const e = css(document.createElement(t), o); if (text) e.textContent = text; return e; };
/**
 * A camera panel. target() → { id, name } of the resident you have open, or null. share(id, words, remember) hands the
 * words to the game. forget() removes camera memories. Returns { open, stop }.
 */
export function cameraPanel({ target = () => null, share = () => {}, forget = () => {}, more = null } = {}) {
  let stream = null, epoch = 0, pending = false, stats = null, prev = null, lastShare = 0, lastKey = '', timer = 0;
  const box = mk('section', { position: 'fixed', left: '50%', top: '60px', transform: 'translateX(-50%)', width: 'min(380px, 94vw)', maxHeight: '80vh', overflow: 'auto', zIndex: '58', background: 'rgba(8,24,39,.95)', color: '#dce7f1', font: '13px system-ui, sans-serif', border: '1px solid #33586c', borderRadius: '12px', padding: '14px' });
  box.setAttribute('aria-label', 'Your camera'); box.hidden = true;
  const status = mk('p', { color: '#8fa8ba', margin: '6px 0' }), video = mk('video', { width: '100%', height: '170px', objectFit: 'contain', background: '#030a10', borderRadius: '8px' }); video.muted = true; video.playsInline = true;
  const b = (t) => mk('button', { flex: '1', padding: '8px', background: '#173043', color: '#dce7f1', border: '1px solid #3b5f73', borderRadius: '6px', font: 'inherit' }, t), row = mk('div', { display: 'flex', gap: '6px', margin: '8px 0' });
  const start = b('Enable camera'), stopB = b('Stop camera'), close = b('Close'); row.append(start, stopB, close);
  const who = mk('p', { color: '#8fa8ba', margin: '6px 0' }), meas = mk('p', { color: '#8fa8ba', margin: '6px 0' }, 'No measurements.'), shareB = b('Share these words with them'); shareB.style.width = '100%';
  const chk = (text) => { const l = mk('label', { display: 'block', margin: '8px 0' }), c = document.createElement('input'); c.type = 'checkbox'; l.append(c, ' ' + text); return [l, c]; };
  const [autoL, auto] = chk('Share changes automatically, at most every 10 seconds'), [memL, mem] = chk('Let them keep it as a memory (text only)'), answer = mk('p', { color: '#ffda8d', margin: '8px 0' }, 'Nothing shared yet.'), forgetB = b('Forget camera memories'); forgetB.style.width = '100%';
  box.append(mk('b', { fontSize: '15px' }, 'Your camera'), status, video, row, who, meas, shareB, autoL, memL, answer, forgetB,
    mk('p', { fontSize: '11px', color: '#8fa8ba' }, 'Measured on this device only: brightness, colour tone and how much the picture changed. No microphone, no recording, no faces or identity, nothing uploaded. Moving the camera or changing the light also counts as change. Keep other people and private papers out of view.'));
  if (more) { const m = b(more.label); css(m, { width: '100%', marginTop: '8px', background: '#3a2c10', borderColor: '#f5b942' }); m.onclick = () => { close.click(); more.open(); }; status.after(m); } // the other camera feature, with its own choice
  const lamp = mk('div', { position: 'fixed', top: '10px', left: '50%', transform: 'translateX(-50%)', zIndex: '59', background: '#102b32', border: '1px solid #6d7f8e', borderRadius: '10px', padding: '6px 10px', color: '#dce7f1', font: '12px system-ui' }); lamp.hidden = true;
  const lampText = mk('span', {}, 'CAMERA OFF'), lampStop = mk('button', { marginLeft: '8px', padding: '3px 8px', font: 'inherit' }, 'Stop'); lamp.append(lampText, lampStop); document.body.append(box, lamp);
  const sample = document.createElement('canvas'); sample.width = 64; sample.height = 48; const g = sample.getContext('2d', { willReadFrequently: true });
  const show = (msg, on = false) => { status.textContent = msg; lampText.textContent = on ? 'CAMERA ON · VIDEO ONLY' : 'CAMERA OFF'; lamp.style.borderColor = on ? '#76dfbd' : '#6d7f8e'; start.disabled = on || pending; stopB.disabled = !on && !pending; shareB.disabled = !on; };
  async function enable() {
    if (stream || pending) return; if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return show('No camera here: it needs HTTPS and a browser that supports it.');
    const my = ++epoch; pending = true; show('Waiting for your browser to ask permission. Video only.');
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
      if (my !== epoch) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; pending = false; video.srcObject = s; await video.play(); prev = null; stats = null;
      s.getVideoTracks().forEach((t) => t.addEventListener('ended', () => { if (stream === s) stop('The camera ended.'); })); show('Live, measured on this device only. Sharing is your choice.', true); timer = setInterval(measure, 500);
    } catch (e) { if (my === epoch) stop(e.name === 'NotAllowedError' ? 'Permission denied. No camera.' : 'The camera could not start: ' + e.name); }
  }
  function stop(msg = 'Camera stopped. It only starts again when you press Enable.') {
    epoch++; pending = false; clearInterval(timer); if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } video.pause(); video.srcObject = null; g.clearRect(0, 0, 64, 48); prev = null; stats = null; lastKey = ''; auto.checked = false; mem.checked = false; meas.textContent = 'No measurements.'; show(msg, false);
  }
  function measure() {
    if (!stream || document.hidden || video.readyState < 2) return;
    try { g.drawImage(video, 0, 0, 64, 48); stats = frameStats(g.getImageData(0, 0, 64, 48).data, prev); prev = stats.next; meas.textContent = `Brightness ${Math.round(stats.luma)}/255 · ${stats.tone} tones · ${stats.move}.`;
      const t = target(); if (auto.checked && t) { const k = t.id + ':' + stats.words; if (k !== lastKey && performance.now() - lastShare > 10000) send(); } } catch { stop('Measuring failed, so the camera stopped.'); }
  }
  function send() { const t = target(); if (t) who.textContent = `Sharing with: ${t.name}`; if (!stream || !stats || !t) { answer.textContent = 'Open a resident first, then share.'; return; } const words = clean(stats.words); share(t.id, words, mem.checked); lastShare = performance.now(); lastKey = t.id + ':' + words; answer.textContent = reply(t.name, words) + ' (scripted)'; }
  start.onclick = enable; stopB.onclick = () => stop(); lampStop.onclick = () => stop(); shareB.onclick = send; forgetB.onclick = () => { forget(); answer.textContent = 'Camera memories removed from this world. Nothing else was ever kept.'; };
  close.onclick = () => { stop(); box.hidden = true; lamp.hidden = true; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && (stream || pending)) stop('The camera stopped because the tab was hidden. It does not restart by itself.'); });
  addEventListener('pagehide', () => { if (stream || pending) stop('Page closed.'); });
  show('Camera off. Press Enable to ask your browser.');
  return { open() { box.hidden = false; lamp.hidden = false; const t = target(); who.textContent = t ? `Sharing with: ${t.name}` : 'Open a resident to share with them.'; }, stop, get on() { return !!stream; }, send, box };
}
