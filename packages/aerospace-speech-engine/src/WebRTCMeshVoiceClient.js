/**
 * src/WebRTCMeshVoiceClient.js
 * Full-Mesh WebRTC Spatial Voice Client for `server/voice-signaling.js`
 * - Automatically binds incoming peer audio tracks to deterministic voice channels [0..7]
 * - Synchronizes PTT (Push-To-Talk) Quindar tones & CapCom UHF bandpass across peers
 * - Zero dynamic audio buffer allocation during active voice transmission
 */

const MAX_ROOM_CHANNELS = 8;

// FE-07: the delivered defaults were 'stun:https://google.com' — not a
// valid STUN URL (the form is stun:host:port), and RTCPeerConnection
// construction throws on them, so the client could never start. Standard
// verified form below (Google's public STUN endpoint).
const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' }
];

export class WebRTCMeshVoiceClient {
  constructor(spatialRelay, options = {}) {
    this.relay = spatialRelay;
    this.iceServers = options.iceServers || DEFAULT_ICE_SERVERS;
    this.radioMode = options.radioMode ?? true;

    this.ws = null;
    this.localStream = null;
    this.localVoiceSlot = -1;
    this.roomId = null;
    this.isTransmitting = false;

    // Fixed-size slot array [0..7] holding RTCPeerConnection instances
    this.peers = new Array(MAX_ROOM_CHANNELS).fill(null);
    this.peerCallsigns = new Array(MAX_ROOM_CHANNELS).fill('');
    // FE-07: ICE candidates arriving before the remote description is
    // set are queued per slot and flushed after setRemoteDescription —
    // addIceCandidate before a remote description throws.
    this.pendingCandidates = new Array(MAX_ROOM_CHANNELS).fill(null);

    // Optional lifecycle callbacks
    this.onSlotAssigned = options.onSlotAssigned || null;
    this.onPeerStateChange = options.onPeerStateChange || null;
  }

  /**
   * Captures local microphone (muted by default until PTT is pressed)
   * and joins the multiplayer voice signaling room.
   */
  async connect({ signalingUrl = 'ws://localhost:8095', roomId = 'MISSION_ALPHA', callsign = 'CREW', openMic = false } = {}) {
    await this.relay.init();

    this.localStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 48000,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    // Gate local mic track immediately unless openMic is requested
    this.setPTT(openMic, false);

    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(signalingUrl);

      this.ws.onopen = () => {
        this.ws.send(JSON.stringify({ type: 'JOIN_ROOM', roomId, callsign }));
      };

      this.ws.onerror = (err) => reject(err);

      this.ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data);

        if (msg.type === 'ROOM_JOINED') {
          this.roomId = msg.roomId;
          this.localVoiceSlot = msg.voiceSlot;
          if (this.onSlotAssigned) this.onSlotAssigned(this.localVoiceSlot, this.roomId);

          // Initiate WebRTC offers to all peers already present in the room
          for (let i = 0; i < msg.peers.length; i++) {
            const p = msg.peers[i];
            this.peerCallsigns[p.voiceSlot] = p.callsign;
            await this._createPeerConnection(p.voiceSlot, true);
          }
          resolve({ voiceSlot: this.localVoiceSlot, roomId: this.roomId });
        } else if (msg.type === 'PEER_JOINED') {
          this.peerCallsigns[msg.voiceSlot] = msg.callsign;
          if (this.onPeerStateChange) this.onPeerStateChange(msg.voiceSlot, 'JOINED', msg.callsign);
        } else if (msg.type === 'WEBRTC_SIGNAL') {
          await this._handleSignal(msg.fromSlot, msg.signal);
        } else if (msg.type === 'PTT_STATE') {
          // Trigger synchronized 2525Hz/2475Hz Quindar tone on the remote speaker's 3D channel
          this.relay.setPeerPTT(msg.voiceSlot, msg.transmitting);
          if (this.onPeerStateChange) {
            this.onPeerStateChange(msg.voiceSlot, msg.transmitting ? 'TX_ON' : 'TX_OFF', this.peerCallsigns[msg.voiceSlot]);
          }
        } else if (msg.type === 'PEER_LEFT') {
          this._closePeer(msg.voiceSlot);
          if (this.onPeerStateChange) this.onPeerStateChange(msg.voiceSlot, 'LEFT', '');
        }
      };
    });
  }

  /**
   * Toggles Push-To-Talk (PTT): enables/disables local mic track and broadcasts
   * Quindar key-down (2525Hz) / key-up (2475Hz) telemetry to the room.
   */
  setPTT(active, broadcast = true) {
    this.isTransmitting = Boolean(active);
    if (this.localStream) {
      const tracks = this.localStream.getAudioTracks();
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].enabled = this.isTransmitting;
      }
    }
    if (broadcast && this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify({ type: 'PTT_STATE', transmitting: this.isTransmitting }));
    }
  }

  async _createPeerConnection(remoteSlot, isInitiator) {
    if (remoteSlot < 0 || remoteSlot >= MAX_ROOM_CHANNELS) return null;
    this._closePeer(remoteSlot);

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    this.peers[remoteSlot] = pc;

    // Attach local audio track
    const tracks = this.localStream.getAudioTracks();
    for (let i = 0; i < tracks.length; i++) {
      pc.addTrack(tracks[i], this.localStream);
    }

    // Route incoming remote audio stream directly into AerospaceSpeechSuite's 3D HRTF + CapCom DSP slot
    pc.ontrack = async (event) => {
      const remoteStream = event.streams[0] || new MediaStream([event.track]);
      await this.relay.attachRemotePeerStream(remoteSlot, remoteStream, { radioMode: this.radioMode });
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && this.ws?.readyState === 1) {
        this.ws.send(JSON.stringify({
          type: 'WEBRTC_SIGNAL',
          targetSlot: remoteSlot,
          signal: { candidate: event.candidate }
        }));
      }
    };

    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.ws.send(JSON.stringify({
        type: 'WEBRTC_SIGNAL',
        targetSlot: remoteSlot,
        signal: { sdp: pc.localDescription }
      }));
    }

    return pc;
  }

  async _handleSignal(fromSlot, signal) {
    let pc = this.peers[fromSlot];
    if (!pc) {
      pc = await this._createPeerConnection(fromSlot, false);
    }
    if (!pc) return;

    if (signal.sdp) {
      await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      // Flush any ICE candidates that arrived before the description.
      const queued = this.pendingCandidates[fromSlot];
      if (queued && queued.length) {
        this.pendingCandidates[fromSlot] = null;
        for (const cand of queued) {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        }
      }
      if (signal.sdp.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.ws.send(JSON.stringify({
          type: 'WEBRTC_SIGNAL',
          targetSlot: fromSlot,
          signal: { sdp: pc.localDescription }
        }));
      }
    } else if (signal.candidate) {
      if (!pc.remoteDescription || !pc.remoteDescription.type) {
        if (!this.pendingCandidates[fromSlot]) this.pendingCandidates[fromSlot] = [];
        this.pendingCandidates[fromSlot].push(signal.candidate);
      } else {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    }
  }

  _closePeer(slot) {
    const pc = this.peers[slot];
    if (pc) {
      pc.close();
      this.peers[slot] = null;
    }
    this.peerCallsigns[slot] = '';
    this.pendingCandidates[slot] = null;
    this.relay.detachPeer(slot);
  }

  disconnect() {
    for (let i = 0; i < MAX_ROOM_CHANNELS; i++) {
      this._closePeer(i);
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
