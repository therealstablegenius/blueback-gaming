/**
 * Blueback COMMS — talk to the other players, the same panel in every Truth Ave city and in Blueback Estates.
 *
 *  TEXT     Enter (or 💬) opens the line, Enter sends, Esc closes. Game keys are ignored while typing.
 *           Channels: ALL (everyone in this city / the sky) · NEAR (players around you) · /w Name … whisper · /r reply.
 *  QUICK    One-tap callouts ("On my way", "Follow me", "Howard's close!" …).
 *  PINS     📍 HERE · ⚠ DANGER · 🤝 MEET · 🆘 HELP drop a beam at your spot for everyone in the city.
 *  PLAYERS  👥 list: whisper, mute, report; 🎙 shows who has voice on and who is talking.
 *  VOICE    Opt-in, push-to-talk (hold Left Alt or the 🎙 button), proximity: voices fade with distance
 *           (in the sky, pilots within radio range). Audio goes player to player (WebRTC); the server only
 *           relays the hand-shake. Off by default; your mic is never live unless you hold the button.
 *  Speech bubbles over the speaker; 🔊 READ ALOUD speaks other players' lines (off by default).
 *  Mute is per player for this visit. The server filters text and keeps nothing.
 */
import * as THREE from './three.module.js';
import { openReport } from './bb-report.js';

const VOICE_KEY = 'bb-chat-voice';
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
export function chatTyping() { const a = document.activeElement; return !!a && a.id === 'bb-chat-input'; }

export const QUICK = {
  city: ['On my way', 'Follow me', "Howard's close!", 'Cover me', 'Need a ride', 'Thanks!', 'GG'],
  sky: ['Ready for departure', 'Meet me at the strip', 'Holding short', 'On final', 'Taxiing', 'Nice landing!', 'Thanks!'],
};
export const PINS = { here: ['📍', 'HERE', 0x38e8ff], danger: ['⚠', 'DANGER', 0xff3b3b], meet: ['🤝', 'MEET', 0xf5b942], help: ['🆘', 'HELP', 0xff7a00] };

/**
 * opts: { send(msg) — raw hub message; myId(); me() → {x,z}; players() → Map(id → {name, x, z, mesh, voice, k});
 *         world: 'city' | 'sky'; scene; bottom (px); title }
 */
export function createChat(opts = {}) {
  const { send = () => {}, world = 'city', title = 'players', bottom = 200 } = opts;
  const sendRaw = (m) => send(m);
  const voiceRange = world === 'sky' ? 15000 : 60;
  // styles live in bb-chat.css (the pages' CSP allows no inline <style>)
  if (!document.querySelector('link[data-bbc]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'bb-chat.css'; l.dataset.bbc = '1'; document.head.append(l); }
  document.documentElement.style.setProperty('--bbc-bottom', bottom + 'px');
  const box = document.createElement('div'); box.id = 'bb-chat'; box.dataset.real = ''; // players' own words are never rewritten
  box.innerHTML = `<div class="feed" aria-live="polite"></div>
  <div class="panel">
    <div class="row"><button type="button" class="ch" title="Channel: everyone / nearby">ALL</button><input id="bb-chat-input" maxlength="140" autocomplete="off" placeholder="Talk to ${title} here…  /w Name to whisper" aria-label="Chat message"><button type="button" class="send">Send</button></div>
    <div class="chips quick"></div>
    <div class="chips pins"></div>
    <div class="row foot"><button type="button" class="list">👥 Players</button><button type="button" class="mic">🎙 Voice: OFF</button><button type="button" class="voice" title="Read other players' lines aloud">🔈 Read aloud</button></div>
    <div class="who"></div>
    <div class="hint">Enter send · Esc close · /w Name whisper · /r reply · hold Left Alt to talk (voice on) · right-click a name to mute · keep it friendly</div>
  </div>`;
  const btn = document.createElement('button'); btn.id = 'bb-chat-btn'; btn.type = 'button'; btn.textContent = '💬 COMMS'; btn.title = 'Comms (Enter)';
  const ptt = document.createElement('button'); ptt.id = 'bb-ptt'; ptt.type = 'button'; ptt.textContent = '🎙 HOLD TO TALK'; ptt.hidden = true;
  const talk = document.createElement('div'); talk.id = 'bb-talk';
  document.body.append(box, btn, ptt, talk);
  const $ = (s) => box.querySelector(s);
  const feed = $('.feed'), input = $('input'), chBtn = $('.ch'), who = $('.who'), voiceBtn = $('.voice'), micBtn = $('.mic');
  const muted = new Set(); let channel = 'all', lastWhisper = null, readAloud = false;
  try { readAloud = localStorage.getItem(VOICE_KEY) === '1'; } catch { /* */ }
  const paintRead = () => { voiceBtn.textContent = readAloud ? '🔊 Read aloud' : '🔈 Read aloud'; voiceBtn.setAttribute('aria-pressed', String(readAloud)); };
  paintRead();
  voiceBtn.addEventListener('click', () => { readAloud = !readAloud; try { localStorage.setItem(VOICE_KEY, readAloud ? '1' : '0'); } catch { /* */ } paintRead(); });
  chBtn.addEventListener('click', () => { channel = channel === 'all' ? 'near' : 'all'; chBtn.textContent = channel.toUpperCase(); chBtn.classList.toggle('near', channel === 'near'); input.focus(); });
  const players = () => (opts.players ? opts.players() : new Map());
  const nameOf = (id) => players().get(id)?.name || 'Player';

  function line(name, text, cls = '', id = null, tag = '') {
    const d = document.createElement('div'); d.className = 'ln ' + cls;
    if (tag) { const i = document.createElement('i'); i.textContent = tag; d.append(i); }
    if (name) {
      const b = document.createElement('b'); b.textContent = name + ': ';
      if (id) { b.title = `Click: whisper · right-click: mute ${name}`; b.addEventListener('click', () => { open(); input.value = `/w ${name} `; input.focus(); }); b.addEventListener('contextmenu', (e) => { e.preventDefault(); mute(id); }); }
      d.append(b);
    }
    d.append(document.createTextNode(text)); feed.append(d);
    while (feed.children.length > 40) feed.firstChild.remove();
    setTimeout(() => { if (!box.classList.contains('open')) d.style.opacity = '0'; }, 15000);
  }
  const said = new Map(); // each player's last few lines, kept on this device only, to fill in a report
  function report(id) { openReport({ game: document.title, who: nameOf(id), lines: said.get(id) || [] }); mute(id); sys('Muted. Your email app has a report ready: add what happened and send it.'); }
  const sys = (text) => line('', text, 'sys');
  function mute(id) { muted.add(id); voice.mutePeer(id); sys(`Muted ${nameOf(id)} for this visit.`); renderWho(); }
  function open() { box.classList.add('open'); feed.querySelectorAll('.ln').forEach((d) => { d.style.opacity = ''; }); if (document.pointerLockElement) document.exitPointerLock?.(); renderWho(); setTimeout(() => input.focus(), 0); }
  function close() { box.classList.remove('open'); input.blur(); who.classList.remove('on'); }
  function say(t) {
    t = t.trim(); if (!t) return;
    const wm = /^\/w\s+(.+?)\s+(.+)$/i.exec(t), rm = /^\/r\s+(.+)$/i.exec(t);
    if (wm || rm) {
      let id = null, text;
      if (rm) { id = lastWhisper; text = rm[1]; } else { text = wm[2]; const nm = wm[1].toLowerCase(); for (const [pid, p] of players()) if ((p.name || '').toLowerCase() === nm || (p.name || '').toLowerCase().startsWith(nm)) { id = pid; break; } }
      if (!id) return sys(rm ? 'Nobody to reply to yet.' : `No player named "${wm[1]}" here right now.`);
      sendRaw({ t: 'chat', text, ch: 'w', to: id }); lastWhisper = id; line(`You → ${nameOf(id)}`, text, 'me w', null, 'WHISPER');
      return;
    }
    sendRaw({ t: 'chat', text: t, ch: channel }); line('You', t, 'me' + (channel === 'near' ? ' near' : ''), null, channel === 'near' ? 'NEAR' : '');
  }
  function submit() { const t = input.value; input.value = ''; say(t); close(); }
  btn.addEventListener('click', () => (box.classList.contains('open') ? close() : open()));
  $('.send').addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submit(); else if (e.key === 'Escape') close(); });
  input.addEventListener('keyup', (e) => e.stopPropagation());
  addEventListener('keydown', (e) => { if (e.key === 'Enter' && !chatTyping() && !e.repeat && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement?.tagName || '')) { e.preventDefault(); open(); } });
  for (const q of QUICK[world] || QUICK.city) { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.addEventListener('click', () => { say(q); close(); }); $('.quick').append(b); }
  for (const [k, [ic, label]] of Object.entries(PINS)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.textContent = `${ic} ${label}`; b.addEventListener('click', () => { pin(k); close(); }); $('.pins').append(b); }
  $('.list').addEventListener('click', () => { who.classList.toggle('on'); renderWho(); });
  function renderWho() {
    if (!who.classList.contains('on')) return; who.textContent = '';
    const list = [...players().entries()];
    if (!list.length) { who.textContent = 'Nobody else here right now.'; return; }
    for (const [id, p] of list) {
      const r = document.createElement('div'), n = document.createElement('span'); n.textContent = `${p.voice ? '🎙 ' : ''}${p.name}${muted.has(id) ? ' (muted)' : ''}`;
      const w = document.createElement('button'); w.textContent = 'Whisper'; w.addEventListener('click', () => { input.value = `/w ${p.name} `; input.focus(); });
      const m = document.createElement('button'); m.textContent = muted.has(id) ? 'Muted' : 'Mute'; m.disabled = muted.has(id); m.addEventListener('click', () => mute(id));
      const rp = document.createElement('button'); rp.textContent = 'Report'; rp.addEventListener('click', () => report(id));
      r.append(n, w, m, rp); who.append(r);
    }
  }

  /* ---------- pins ---------- */
  const markers = [];
  function pin(kind) { const me = opts.me?.(); if (!me) return; sendRaw({ t: 'ping', x: +me.x.toFixed(1), z: +me.z.toFixed(1), kind }); drop(me.x, me.z, kind, 'You'); line('You', `${PINS[kind][0]} ${PINS[kind][1]}`, 'me'); }
  function drop(x, z, kind, name) {
    if (!opts.scene) return;
    const [ic, label, color] = PINS[kind] || PINS.here, sky = world === 'sky', h = sky ? 900 : 60, w = sky ? 14 : 0.6;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(w, w, h, 10, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = h / 2; g.add(beam);
    const s = tagSprite(`${ic} ${name} · ${label}`, color); s.position.y = h + (sky ? 60 : 3); s.scale.multiplyScalar(sky ? 60 : 3); g.add(s);
    opts.scene.add(g); markers.push({ g, t: 14 });
  }

  /* ---------- voice (opt-in, push-to-talk, proximity) ---------- */
  const voice = new VoiceMesh({ sendRaw, myId: () => opts.myId?.(), players, range: voiceRange, onState: (on) => { micBtn.textContent = on ? '🎙 Voice: ON' : '🎙 Voice: OFF'; ptt.hidden = !on; } });
  micBtn.addEventListener('click', async () => {
    if (voice.on) { voice.disable(); sys('Voice off. Your mic is closed.'); return; }
    sys('Voice on: hold Left Alt (or 🎙) to talk. Players near you hear you and you hear them. Voice connects you directly to those players, so they can see your network address.');
    const ok = await voice.enable(); if (!ok) sys('No microphone — voice stays off. Text still works.');
  });
  const up = (e) => { e?.preventDefault?.(); voice.talk(false); ptt.classList.remove('live'); };
  ptt.addEventListener('pointerdown', (e) => { e.preventDefault(); voice.talk(true); ptt.classList.add('live'); });
  ptt.addEventListener('pointerup', up); ptt.addEventListener('pointerleave', up); ptt.addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => { if (e.code === 'AltLeft' && voice.on && !e.repeat) { e.preventDefault(); voice.talk(true); ptt.classList.add('live'); } });
  addEventListener('keyup', (e) => { if (e.code === 'AltLeft' && voice.on) { e.preventDefault(); up(); } });
  addEventListener('blur', () => { if (voice.talking) up(); });
  const speaking = new Map();
  function paintTalk() { talk.textContent = ''; for (const id of speaking.keys()) { const d = document.createElement('div'); d.textContent = `🎙 ${nameOf(id)}`; talk.append(d); } if (voice.talking) { const d = document.createElement('div'); d.textContent = '🎙 You'; talk.append(d); } }
  voice.onTalk = paintTalk;

  return {
    open, close, sys,
    /** Feed every hub message here; returns true if it was a comms message. */
    handle(m, mesh) {
      if (m.t === 'chat') {
        if (muted.has(m.id)) return true;
        said.set(m.id, [...(said.get(m.id) || []), m.text].slice(-5));
        if (m.ch === 'w') lastWhisper = m.id;
        line(m.name, m.text, m.ch === 'w' ? 'w' : m.ch === 'near' ? 'near' : '', m.id, m.ch === 'w' ? 'WHISPER' : m.ch === 'near' ? 'NEAR' : '');
        const flying = world === 'sky' && players().get(m.id)?.k === 1;
        if (mesh) bubble(mesh, m.text, flying ? 6 : 2.9, flying ? 4 : 1);
        if (readAloud && window.speechSynthesis) { const u = new SpeechSynthesisUtterance(`${m.name}${m.ch === 'w' ? ' whispers' : ' says'}: ${m.text}`); u.rate = 1.05; window.speechSynthesis.speak(u); }
        return true;
      }
      if (m.t === 'chat-denied') { sys('They left before your whisper got there.'); return true; }
      if (m.t === 'ping') { if (!muted.has(m.id)) { drop(m.x, m.z, m.kind, m.name); const k = PINS[m.kind] || PINS.here; line(m.name, `${k[0]} ${k[1]} — look for the beam`, '', m.id); } return true; }
      if (m.t === 'voice') { const p = players().get(m.id); if (p) p.voice = m.on; if (!m.on) { voice.close(m.id); speaking.delete(m.id); paintTalk(); } renderWho(); return true; }
      if (m.t === 'ptt') { if (m.on && !muted.has(m.id)) speaking.set(m.id, 1); else speaking.delete(m.id); paintTalk(); return true; }
      if (m.t === 'rtc') { if (!muted.has(m.from)) voice.signal(m.from, m.d); return true; }
      if (m.t === 'leave') { voice.close(m.id); speaking.delete(m.id); paintTalk(); return false; }
      return false;
    },
    /** Each frame: pins fade; voice connects to whoever is in range and sets their volume by distance. */
    update(dt) {
      for (let i = markers.length - 1; i >= 0; i--) { const mk = markers[i]; mk.t -= dt; if (mk.t < 3) mk.g.traverse((o) => { if (o.material) o.material.opacity = Math.max(0, mk.t / 3) * (o.isSprite ? 1 : 0.45); }); if (mk.t <= 0) { opts.scene.remove(mk.g); markers.splice(i, 1); } }
      voice.update(dt, opts.me?.());
    },
    isMuted: (id) => muted.has(id),
    voice,
  };
}

/* ---------------- WebRTC proximity voice ---------------- */
class VoiceMesh {
  constructor(o) { Object.assign(this, o); this.on = false; this.talking = false; this.stream = null; this.peers = new Map(); this.t = 0; this.mutedPeers = new Set(); }
  async enable() {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) return false;
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch { return false; }
    this.stream.getAudioTracks().forEach((t) => { t.enabled = false; });
    this.on = true; this.sendRaw({ t: 'voice', on: true }); this.onState?.(true); return true;
  }
  disable() {
    this.talk(false); for (const id of [...this.peers.keys()]) this.close(id);
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.on = false; this.sendRaw({ t: 'voice', on: false }); this.onState?.(false);
  }
  talk(on) {
    if (!this.on || this.talking === on) return; this.talking = on;
    this.stream?.getAudioTracks().forEach((t) => { t.enabled = on; });
    this.sendRaw({ t: 'ptt', on }); this.onTalk?.();
  }
  mutePeer(id) { this.mutedPeers.add(id); this.close(id); }
  peer(id) {
    if (this.peers.has(id)) return this.peers.get(id);
    const pc = new RTCPeerConnection({ iceServers: ICE }), audio = new Audio(); audio.autoplay = true;
    const p = { pc, audio }; this.peers.set(id, p);
    this.stream?.getTracks().forEach((t) => pc.addTrack(t, this.stream));
    pc.onicecandidate = (e) => { if (e.candidate) this.sendRaw({ t: 'rtc', to: id, d: { ice: e.candidate.toJSON() } }); };
    pc.ontrack = (e) => { audio.srcObject = e.streams[0]; audio.play().catch(() => {}); };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.close(id); };
    return p;
  }
  async call(id) {
    const p = this.peer(id);
    try { const offer = await p.pc.createOffer(); await p.pc.setLocalDescription(offer); this.sendRaw({ t: 'rtc', to: id, d: { sdp: p.pc.localDescription.toJSON() } }); } catch { this.close(id); }
  }
  async signal(from, d) {
    if (!this.on || this.mutedPeers.has(from) || !d) return;
    try {
      if (d.sdp) {
        const p = this.peer(from); await p.pc.setRemoteDescription(d.sdp);
        if (d.sdp.type === 'offer') { const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a); this.sendRaw({ t: 'rtc', to: from, d: { sdp: p.pc.localDescription.toJSON() } }); }
      } else if (d.ice && this.peers.has(from)) await this.peers.get(from).pc.addIceCandidate(d.ice);
    } catch { /* a bad or late hand-shake: drop it */ }
  }
  close(id) { const p = this.peers.get(id); if (!p) return; try { p.pc.close(); } catch { /* */ } p.audio.srcObject = null; this.peers.delete(id); }
  update(dt, me) {
    if (!this.on || !me) return;
    this.t += dt; const players = this.players(), my = this.myId();
    if (this.t > 1 && my) {
      this.t = 0;
      for (const [id, pl] of players) {
        if (!pl.voice || this.mutedPeers.has(id)) continue;
        const d = Math.hypot((pl.x ?? 0) - me.x, (pl.z ?? 0) - me.z);
        if (d <= this.range && !this.peers.has(id) && this.peers.size < 8 && my < id) this.call(id); // the lower id calls
        else if (d > this.range * 1.3 && this.peers.has(id)) this.close(id);
      }
      for (const id of this.peers.keys()) if (!players.has(id)) this.close(id);
    }
    for (const [id, p] of this.peers) { const pl = players.get(id); if (!pl) continue; const d = Math.hypot((pl.x ?? 0) - me.x, (pl.z ?? 0) - me.z); p.audio.volume = Math.max(0, Math.min(1, 1 - (d - this.range * 0.15) / (this.range * 0.85))); }
  }
}

function tagSprite(text, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '700 40px system-ui, sans-serif';
  const w = Math.ceil(g.measureText(text).width) + 36; c.width = w; c.height = 64; g.font = '700 40px system-ui, sans-serif';
  g.fillStyle = 'rgba(7,8,12,.82)'; g.fillRect(0, 0, w, 64); g.fillStyle = '#' + color.toString(16).padStart(6, '0'); g.textBaseline = 'middle'; g.fillText(text, 18, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); s.scale.set(w / 64, 1, 1); return s;
}

/** Speech bubble sprite over an avatar / jet; removes itself. */
export function bubble(parent, text, y = 2.9, scale = 1) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 30px system-ui, sans-serif';
  g.font = font; const words = text.split(' '), lines = []; let ln = '';
  for (const w of words) { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > 420 && ln) { lines.push(ln); ln = w; } else ln = t; }
  if (ln) lines.push(ln); lines.splice(3);
  const W = Math.min(460, Math.max(...lines.map((l) => g.measureText(l).width)) + 34), H = lines.length * 38 + 30;
  c.width = W; c.height = H + 14; g.font = font;
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(0, 0, W, H, 16); g.moveTo(W / 2 - 12, H); g.lineTo(W / 2, H + 14); g.lineTo(W / 2 + 12, H); g.fill();
  g.fillStyle = '#0b0f17'; g.textBaseline = 'top'; lines.forEach((l, i) => g.fillText(l, 17, 15 + i * 38));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(W / 150 * scale, (H + 14) / 150 * scale, 1); s.position.y = y; s.renderOrder = 10;
  if (parent.userData.bubble) parent.remove(parent.userData.bubble);
  parent.userData.bubble = s; parent.add(s);
  setTimeout(() => { if (parent.userData.bubble === s) { parent.remove(s); parent.userData.bubble = null; } t.dispose(); }, Math.min(9000, 3500 + text.length * 60));
  return s;
}
