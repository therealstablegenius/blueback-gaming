/**
 * Let the characters see and hear you. The page half: the choice, the camera, the talk button, the sign that says it's on.
 * Rules and words: bb-sense-core.js. Reading a frame: vision/worker.js, which can reach this site and nothing else.
 *
 * Off until you press the button. Pictures stay on the device and are dropped as soon as they're read. The microphone is
 * a separate choice and open only while the talk button is held. Stop, hiding the tab or leaving the page ends both.
 */
import { Body, Room, Things, Notes, NOTES_KEY, NAMES, listed } from './bb-sense-core.js';
import { frameStats } from './bb-camera.js';
import { PlayerMic } from './truth-ave-voice.js';

const css = (el, o) => Object.assign(el.style, o) && el, mk = (t, o = {}, text = '') => { const e = css(document.createElement(t), o); if (text) e.textContent = text; return e; }, OFF = 'bb-seen-off';
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode: nothing is kept */ } };
const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };

/**
 * where: what this place is called in gossip. onEvent(event, detail). onHeard(text, prosody). onOpen(bool): the panel.
 * hearNote: where the words go after they become text. lampAt: styles for the sign.
 */
export function createSense({ onEvent = () => {}, onHeard = () => {}, onOpen = () => {}, onTalk = () => {}, who = 'They', hearNote = '', lampAt = {} } = {}) {
  const notes = new Notes({ load: () => parse(read(NOTES_KEY)), save: (d) => put(NOTES_KEY, d && JSON.stringify(d)), keep: read(OFF) !== '1' });
  const fire = (e, d = {}) => {
    if (e === 'arrive' || (e === 'return' && !notes.visit)) notes.begin(); else notes.touch();
    if (e === 'thing') notes.thing(d.name); else notes.did(e); onEvent(e, d); status();
  };
  const body = new Body(fire), room = new Room(fire), things = new Things(fire), mic = new PlayerMic(); mic.lang = 'en-US';
  let stream = null, epoch = 0, worker = null, ready = false, busy = false, timer = 0, lookAt = 0, sentAt = 0, pending = false, talking = false, note = '';
  const T = () => performance.now() / 1000;

  /* ---------------- the panel ---------------- */
  const box = mk('section', { position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 'min(430px, calc(100vw - 24px))', maxHeight: 'calc(100dvh - 24px)', overflow: 'auto', zIndex: '70', background: '#100d18f7', color: '#f3eee2', font: '15px/1.45 system-ui, sans-serif', border: '1px solid #574a30', borderRadius: '8px', padding: '18px 20px', boxSizing: 'border-box' }); box.id = 'sense'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Let them see you');
  const btn = (t, o = {}) => mk('button', { minHeight: '44px', padding: '8px 14px', background: '#1b1626', color: '#f3eee2', border: '1px solid #6d5b34', borderRadius: '5px', font: '600 15px system-ui, sans-serif', cursor: 'pointer', ...o }, t), small = (t) => mk('p', { margin: '8px 0', font: '13px/1.45 system-ui, sans-serif', color: '#cfc6b4' }, t);
  const video = mk('video', { width: '100%', height: '150px', objectFit: 'contain', background: '#07060c', borderRadius: '5px', transform: 'scaleX(-1)', display: 'none', margin: '10px 0' }); video.muted = true; video.playsInline = true; video.setAttribute('aria-label', 'Your camera, shown only to you');
  const go = btn('Turn on my camera', { background: '#f5b942', color: '#17110a', borderColor: '#f5b942' }), state = mk('p', { margin: '10px 0', fontWeight: '600' }), close = btn('Close'), forget = btn('Forget me'), row = mk('div', { display: 'flex', gap: '9px', flexWrap: 'wrap', marginTop: '12px' });
  state.setAttribute('role', 'status'); const keepL = mk('label', { display: 'flex', gap: '9px', alignItems: 'flex-start', margin: '12px 0' }), keep = document.createElement('input'); keep.type = 'checkbox'; keep.checked = notes.keep; css(keep, { width: '20px', height: '20px', flex: 'none', margin: '1px 0 0' }); keepL.append(keep, mk('span', {}, 'Remember me here: the day, what was with you, a wave. Words only, kept on this device.'));
  const micNote = small(''), H = mk('h2', { margin: '0 0 6px', font: '700 22px Georgia, serif' }, 'Let them see you'); H.tabIndex = -1; row.append(go, forget, close);
  box.append(H, mk('p', { margin: '0' }, 'Wave, lean in, duck, put your hands up, walk away. They notice.'), video, state, keepL, row,
    small('Your pictures are read on this device, never saved and never sent. No face recognition: they know somebody is there, not who. Keep other people out of view unless they\u2019re fine with it. First time, this loads about 20 MB.'), micNote);
  const lamp = mk('div', { position: 'fixed', zIndex: '69', display: 'none', gap: '6px', alignItems: 'center', background: '#0c0a14ee', border: '1px solid #f5b942', borderRadius: '6px', padding: '5px 6px 5px 11px', color: '#f3eee2', font: '600 13px system-ui, sans-serif', left: '12px', bottom: '12px', whiteSpace: 'nowrap', maxWidth: 'calc(100vw - 24px)', boxSizing: 'border-box', ...lampAt }); lamp.id = 'sense-lamp';
  const lampText = mk('span', {}, 'Camera on'), talk = btn('Hold to talk', { minHeight: '40px', padding: '6px 11px', fontSize: '13px', touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none' }), stopB = btn('Stop', { minHeight: '40px', padding: '6px 11px', fontSize: '13px' }); lamp.append(lampText, talk, stopB); document.body.append(box, lamp);
  function status() {
    const on = !!stream; go.textContent = on ? 'Turn off my camera' : pending ? 'Starting\u2026' : 'Turn on my camera'; go.disabled = pending; video.style.display = on ? 'block' : 'none'; lamp.style.display = on || pending ? 'flex' : 'none'; lampText.textContent = !on || !ready ? 'Starting\u2026' : body.here ? (who === 'They' ? 'They see you' : who + ' sees you') : 'Nobody in view'; stopB.setAttribute('aria-label', 'Stop the camera');
    const has = [...things.now].map((k) => NAMES[k]); state.textContent = note || (!on ? 'Camera off.' : !ready ? 'Loading what they see with\u2026' : !body.here ? 'Nobody in view. Sit back so your head and shoulders show.' : `${who} ${who === 'They' ? 'see' : 'sees'}: a head and shoulders${has.length ? ', ' + listed(has) : ''}${room.dark ? ', in the dark' : ''}.`);
  }
  async function micWords() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; talk.hidden = !SR || !PlayerMic.supported; if (talk.hidden) talk.style.display = 'none';
    if (!SR) { micNote.textContent = 'Talking out loud needs a browser with speech-to-text, such as Chrome, Edge or Safari.'; return; }
    try { mic.onDevice = (await SR.available?.({ langs: ['en-US'], processLocally: true })) === 'available'; } catch { mic.onDevice = false; }
    micNote.textContent = 'Hold to talk opens your microphone only while you hold it, and asks first. ' + (mic.onDevice ? 'Your browser turns speech into text on this device. ' : 'Your browser may send the sound to its own speech service to turn it into text. ') + hearNote;
  }

  /* ---------------- camera ---------------- */
  const sample = document.createElement('canvas'); sample.width = 64; sample.height = 48; const g = sample.getContext('2d', { willReadFrequently: true });
  async function start() {
    if (stream || pending) return; note = ''; if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { note = 'No camera here. It needs a secure page and a browser that supports it.'; return status(); }
    const my = ++epoch; pending = true; status();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
      if (my !== epoch) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; pending = false; video.srcObject = s; s.getVideoTracks()[0].addEventListener('ended', () => { if (stream === s) stop('The camera ended.'); }); await video.play(); if (my !== epoch) return;
      body.reset(); worker = new Worker(new URL('./vision/worker.js', import.meta.url)); worker.onerror = () => stop('This browser couldn\u2019t start the camera reader. Everything else still works.');
      worker.onmessage = ({ data: m }) => { if (my !== epoch) return; if (m.kind === 'ready') { ready = true; timer = setInterval(look, 60); } else if (m.kind === 'failed') return stop('This browser couldn\u2019t read the camera. Everything else still works.'); else if (m.kind === 'seen') { busy = false; body.feed(m.t / 1000, m.joints, m.aspect); if (m.objects && body.here) things.feed(m.objects); } status(); };
      worker.postMessage({ kind: 'start' }); status();
    } catch (e) { if (my === epoch) stop(e.name === 'NotAllowedError' ? 'You said no to the camera. That\u2019s fine: the game plays the same.' : 'The camera didn\u2019t start (' + e.name + ').'); }
  }
  async function look() {
    if (!stream || !ready || busy || document.hidden || video.readyState < 2) return; const now = performance.now(), my = epoch; if (now - sentAt < 90) return; busy = true; sentAt = now;
    try { g.drawImage(video, 0, 0, 64, 48); room.feed(now / 1000, frameStats(g.getImageData(0, 0, 64, 48).data).luma); const w = Math.min(480, video.videoWidth), frame = await createImageBitmap(video, { resizeWidth: w, resizeHeight: Math.round(w * video.videoHeight / video.videoWidth) }); if (my !== epoch || !worker) { frame.close(); return; } const things = now - lookAt > 1300; if (things) lookAt = now; worker.postMessage({ kind: 'frame', frame, t: now, look: things }, [frame]); }
    catch { busy = false; }
  }
  function stop(why = '') {
    epoch++; pending = ready = busy = false; clearInterval(timer); worker?.terminate(); worker = null; stream?.getTracks().forEach((t) => t.stop()); const was = !!stream; stream = null; video.pause(); video.srcObject = null; g.clearRect(0, 0, 64, 48); if (talking) hush(); body.reset(); room.dark = false; room.t = null; things.looks = []; things.now.clear(); note = why; status(); if (was) onEvent('off', {});
  }

  /* ---------------- voice: held, never left open ---------------- */
  async function hear() { if (talking || talk.hidden) return; talking = true; talk.textContent = 'Listening\u2026'; onTalk(true); try { await mic.start(); } catch { talking = false; talk.textContent = 'Hold to talk'; onTalk(false); note = 'The microphone is blocked. The camera still works.'; status(); } }
  async function done() { if (!talking) return; talking = false; talk.textContent = 'One second\u2026'; const { text, prosody } = await mic.stop(); talk.textContent = 'Hold to talk'; onTalk(false); onHeard(text.trim().slice(0, 200), prosody); }
  function hush() { talking = false; talk.textContent = 'Hold to talk'; onTalk(false); mic.stop().catch(() => {}); }
  talk.addEventListener('pointerdown', (e) => { e.preventDefault(); talk.setPointerCapture(e.pointerId); hear(); }); for (const n of ['pointerup', 'pointercancel']) talk.addEventListener(n, done); talk.addEventListener('contextmenu', (e) => e.preventDefault());
  talk.addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); hear(); } }); talk.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); done(); } });
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat && stream && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) hear(); }, true); addEventListener('keyup', (e) => { if (e.code === 'KeyV') done(); }, true); // capture: a shop interior keeps key-ups to itself, and the mic must never stick open addEventListener('blur', () => { if (talking) hush(); });

  function open(on = true) { box.hidden = !on; onOpen(on); if (on) { document.exitPointerLock?.(); status(); H.focus({ preventScroll: true }); } }
  go.onclick = () => (stream ? stop() : start()); stopB.onclick = () => stop(); close.onclick = () => open(false); box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') open(false); });
  keep.onchange = () => { notes.keep = keep.checked; put(OFF, keep.checked ? null : '1'); if (keep.checked) notes.write(); else put(NOTES_KEY, null); }; forget.onclick = () => { notes.forget(); if (body.here) notes.begin(); note = 'Forgotten. Every note is gone.'; status(); note = ''; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && (stream || pending)) stop('The camera stopped because you left the page. It only starts again when you press the button.'); }); addEventListener('pagehide', () => { if (stream || pending) stop(); });
  micWords(); status();
  return { open, start, stop, notes, body, room, things, box, lamp, fire, hear, done, get on() { return !!stream; }, get ready() { return ready; }, get here() { return !!stream && body.here; } };
}
