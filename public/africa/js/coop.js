// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';


// =========================================================================
// 8. CO-OP MULTIPLAYER, TEXT/VOICE RADIO & TACTICAL RADAR PING SYSTEM
// =========================================================================
class CoopMultiplayerSystem {
  constructor({ scene, jeep, plane, ecosystem, audio }) {
    this.scene = scene;
    this.jeep = jeep;
    this.plane = plane;
    this.ecosystem = ecosystem;
    this.audio = audio;
    this.ws = null;
    this.playerId = 'Ranger-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    this.peers = new Map();
    this.pings = [];
    this.sendTimer = 0;
    this.vehicleDrivers = { JEEP: null, PLANE: null };
    // 3D Tactical Ping Beacon Mesh
    const ringGeom = new THREE.RingGeometry(1.4, 2.2, 24);
    ringGeom.rotateX(-Math.PI / 2);
    const beamGeom = new THREE.CylinderGeometry(0.45, 0.45, 110, 12, 1, true);
    beamGeom.translate(0, 55, 0);
    this.pingGroup = new THREE.Group();
    this.pingGroup.add(
      new THREE.Mesh(ringGeom, new THREE.MeshBasicMaterial({ color: 0xfc8181, side: THREE.DoubleSide })),
      new THREE.Mesh(beamGeom, new THREE.MeshBasicMaterial({ color: 0xfc8181, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }))
    );
    this.pingGroup.visible = false;
    this.scene.add(this.pingGroup);
    this._initVoicePTT();
  }

  getLatestPingPosition() {
    if (this.pings.length === 0) return null;
    return this.pings[this.pings.length - 1].position.clone();
  }

  isHerdHost() {
    const allIds = [this.playerId, ...this.peers.keys()].sort();
    return allIds[0] === this.playerId;
  }

  connect(url, onStatus) {
    if (this.ws) this.ws.close();
    try {
      this.ws = new WebSocket(url);
      onStatus('Connecting...');
      this.ws.onopen = () => {
        onStatus(`Co-op Online (${this.playerId})`); // [REPAIR: template literal restored]
        this.appendLog('System', `Connected to radio channel as ${this.playerId}`); // [REPAIR: template literal restored]
      };
      this.ws.onclose = () => onStatus('Offline (Local Sandbox)');
      this.ws.onerror = () => onStatus('Connection Error (Start server.js)');
      this.ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.id === this.playerId) return;
          if (msg.type === 'COOP_STATE') this._applyRemoteState(msg);
          else if (msg.type === 'CHAT') {
            this.appendLog(msg.id, msg.text);
            this.audio.playRadioChirp(false);
          } else if (msg.type === 'PING') {
            this.spawnPing(msg.id, new THREE.Vector3(msg.x, msg.y || 0, msg.z), msg.label, false);
          } else if (msg.type === 'VOICE') {
            this._playVoicePacket(msg.audioData); // [REPAIR: call fixed — paste called this.playVoicePacket(...); the definition is _playVoicePacket]
          } else if (msg.type === 'LEAVE') {
            this._removePeer(msg.id); // [REPAIR: call fixed — paste called this.removePeer(...); the definition is _removePeer]
          }
        } catch { /* [REPAIR: optional catch binding — paste had catch () {}, invalid syntax] */ }
      };
    } catch { /* [REPAIR: optional catch binding — paste had catch () {}, invalid syntax] */
      onStatus('Invalid WebSocket URL');
    }
  }

  appendLog(sender, text, isPing = false) {
    const logEl = document.getElementById('radio-log');
    const line = document.createElement('div');
    line.className = 'radio-msg' + (isPing ? ' radio-ping' : '');
    line.textContent = `[${sender}]: ${text}`; // [REPAIR: template literal restored]
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  sendChat(text) {
    if (!text.trim()) return;
    this.appendLog(this.playerId, text);
    this.audio.playRadioChirp(false);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'CHAT', id: this.playerId, text }));
    }
  }

  spawnPing(senderId, pos, label = 'Landing / Target Zone', broadcast = true) {
    const pingObj = {
      id: senderId,
      position: pos.clone(),
      label,
      expiresAt: performance.now() + 20000
    };
    this.pings.push(pingObj);
    this.pingGroup.visible = true;
    this.pingGroup.position.set(pos.x, pos.y + 0.3, pos.z);
    this.appendLog(senderId, `PING: ${label} (${Math.round(pos.x)}m, ${Math.round(pos.z)}m)`, true); // [REPAIR: template literal restored]
    this.audio.playRadioChirp(true);
    if (broadcast && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'PING',
        id: this.playerId,
        x: Number(pos.x.toFixed(1)),
        y: Number(pos.y.toFixed(1)),
        z: Number(pos.z.toFixed(1)),
        label
      }));
    }
  }

  // Push-to-Talk Microphone Capture & WebSocket Audio Relay
  _initVoicePTT() {
    const pttBtn = document.getElementById('ptt-btn');
    let recorder = null;
    let chunks = [];
    const startTalking = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recorder = new MediaRecorder(stream);
        chunks = [];
        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => {
            this.appendLog(this.playerId, '(Transmitted voice callout)');
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(JSON.stringify({ type: 'VOICE', id: this.playerId, audioData: reader.result }));
            }
          };
          reader.readAsDataURL(blob);
        };
        recorder.start();
        pttBtn.classList.add('danger');
        pttBtn.textContent = 'TX LIVE...';
      } catch (_) {
        this.appendLog('System', 'Mic permission denied');
      }
    };
    const stopTalking = () => {
      if (recorder && recorder.state === 'recording') {
        recorder.stop();
      }
      pttBtn.classList.remove('danger');
      pttBtn.textContent = 'Hold PTT [V]';
    };
    pttBtn.addEventListener('mousedown', startTalking);
    pttBtn.addEventListener('mouseup', stopTalking);
    pttBtn.addEventListener('touchstart', (e) => { e.preventDefault(); startTalking(); });
    pttBtn.addEventListener('touchend', stopTalking);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyV' && document.activeElement.tagName !== 'INPUT' && (!recorder || recorder.state !== 'recording')) {
        startTalking();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyV') stopTalking();
    });
  }

  _playVoicePacket(dataUrl) {
    if (!dataUrl) return;
    this.audio.playRadioChirp(false);
    const audioEl = new Audio(dataUrl);
    audioEl.play().catch(() => {});
  }

  _removePeer(id) {
    const peer = this.peers.get(id);
    if (peer) {
      this.scene.remove(peer.mesh);
      this.peers.delete(id);
    }
    if (this.vehicleDrivers.JEEP === id) this.vehicleDrivers.JEEP = null;
    if (this.vehicleDrivers.PLANE === id) this.vehicleDrivers.PLANE = null;
  }

  _applyRemoteState(msg) {
    let peer = this.peers.get(msg.id);
    if (!peer) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.3, 1.05, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xf687b3, roughness: 0.6 })
      );
      body.position.y = 0.85;
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.14, 0.2),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      visor.position.set(0, 1.4, 0.22);
      group.add(body, visor);
      this.scene.add(group);
      peer = { mesh: group, targetPos: new THREE.Vector3(), targetYaw: 0, seatMode: 'WALK' };
      this.peers.set(msg.id, peer);
    }
    peer.seatMode = msg.mode;
    peer.targetPos.set(msg.player.x, msg.player.y, msg.player.z);
    peer.targetYaw = msg.player.yaw;
    if (msg.mode === 'DRIVE' || msg.mode === 'PASSENGER_JEEP') {
      const socket = msg.mode === 'DRIVE'
        ? this.jeep.sockets.socket_driver_seat
        : this.jeep.sockets.socket_passenger_seat;
      if (peer.mesh.parent !== socket) {
        socket.add(peer.mesh);
        peer.mesh.position.set(0, -0.4, 0);
        peer.mesh.rotation.set(0, 0, 0);
      }
    } else if (msg.mode === 'FLY' || msg.mode === 'PASSENGER_PLANE') {
      const socket = msg.mode === 'FLY'
        ? this.plane.sockets.socket_cockpit
        : this.plane.sockets.socket_passenger_seat;
      if (peer.mesh.parent !== socket) {
        socket.add(peer.mesh);
        peer.mesh.position.set(0, -0.4, 0);
        peer.mesh.rotation.set(0, 0, 0);
      }
    } else if (peer.mesh.parent !== this.scene) {
      this.scene.attach(peer.mesh);
    }
    this.vehicleDrivers.JEEP = msg.mode === 'DRIVE' ? msg.id : (this.vehicleDrivers.JEEP === msg.id ? null : this.vehicleDrivers.JEEP);
    this.vehicleDrivers.PLANE = msg.mode === 'FLY' ? msg.id : (this.vehicleDrivers.PLANE === msg.id ? null : this.vehicleDrivers.PLANE);
    if (msg.jeep && this.vehicleDrivers.JEEP === msg.id) {
      this.jeep.rigidBody.setTranslation(msg.jeep.pos, true);
      this.jeep.rigidBody.setRotation(msg.jeep.rot, true);
    }
    if (msg.plane && this.vehicleDrivers.PLANE === msg.id) {
      this.plane.rigidBody.setTranslation(msg.plane.pos, true);
      this.plane.rigidBody.setRotation(msg.plane.rot, true);
      this.plane.throttle = msg.plane.throttle;
    }
    const allIds = [this.playerId, ...this.peers.keys()].sort();
    if (msg.herd && allIds[0] === msg.id) {
      msg.herd.forEach((h, idx) => {
        const animal = this.ecosystem.animals[idx];
        if (animal) animal.position.set(h.x, h.y, h.z);
      });
    }
  }

  update(dt, { mode, playerPos, playerYaw }) {
    const now = performance.now();
    this.pings = this.pings.filter((p) => p.expiresAt > now);
    if (this.pings.length === 0) {
      this.pingGroup.visible = false;
    } else {
      this.pingGroup.rotation.y += dt * 2.2;
    }
    for (const peer of this.peers.values()) {
      if (peer.seatMode === 'WALK') {
        peer.mesh.position.lerp(peer.targetPos, Math.min(1, dt * 14));
        peer.mesh.rotation.y = peer.targetYaw;
      }
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.sendTimer += dt;
    if (this.sendTimer < 0.05) return;
    this.sendTimer = 0;
    const payload = {
      type: 'COOP_STATE',
      id: this.playerId,
      mode,
      player: {
        x: Number(playerPos.x.toFixed(2)),
        y: Number(playerPos.y.toFixed(2)),
        z: Number(playerPos.z.toFixed(2)),
        yaw: Number(playerYaw.toFixed(3))
      },
      jeep: mode === 'DRIVE' ? {
        pos: this.jeep.rigidBody.translation(),
        rot: this.jeep.rigidBody.rotation()
      } : null,
      plane: mode === 'FLY' ? {
        pos: this.plane.rigidBody.translation(),
        rot: this.plane.rigidBody.rotation(),
        throttle: Number(this.plane.throttle.toFixed(2))
      } : null,
      herd: this.isHerdHost()
        ? this.ecosystem.animals.map((a) => ({
            x: Number(a.position.x.toFixed(1)),
            y: Number(a.position.y.toFixed(1)),
            z: Number(a.position.z.toFixed(1))
          }))
        : null
    };
    this.ws.send(JSON.stringify(payload));
  }
}

export { CoopMultiplayerSystem };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: coop.js');
