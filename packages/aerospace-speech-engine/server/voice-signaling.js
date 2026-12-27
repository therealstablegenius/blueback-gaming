/**
 * server/voice-signaling.js — FIXED EDITION (FE-11)
 * Deterministic Room-Based WebRTC Signaling & Channel Slot Broker
 * Run: npm install ws && node server/voice-signaling.js
 * ('ws' is declared in package.json dependencies in the fixed edition.)
 *
 * OPERATING NOTE: this broker is for LAN/local use as delivered. It has
 * NO authentication — any client that can reach the port can join any
 * room. Do not expose it to the public internet without adding auth and
 * TLS (wss) in front of it.
 *
 * FE-11: a second JOIN_ROOM from an already-slotted socket is ignored
 * (the delivered code assigned it a second slot and leaked the first).
 */

import { WebSocketServer } from 'ws';

const PORT = Number(process.env.VOICE_SIGNAL_PORT || 8095);
const MAX_ROOM_CHANNELS = 8; // Matches AerospaceSpeechSuite MAX_VOICES = 8

const wss = new WebSocketServer({ port: PORT });
// Map<roomId, Array<WebSocket | null>>
const rooms = new Map();

function getOrCreateRoom(roomId) {
  let slots = rooms.get(roomId);
  if (!slots) {
    slots = new Array(MAX_ROOM_CHANNELS).fill(null);
    rooms.set(roomId, slots);
  }
  return slots;
}

function broadcastToRoom(roomId, senderWs, payloadObj) {
  const slots = rooms.get(roomId);
  if (!slots) return;
  const raw = JSON.stringify(payloadObj);
  for (let i = 0; i < MAX_ROOM_CHANNELS; i++) {
    const peer = slots[i];
    if (peer && peer !== senderWs && peer.readyState === 1) {
      peer.send(raw);
    }
  }
}

wss.on('connection', (ws) => {
  ws.roomId = null;
  ws.voiceSlot = -1;
  ws.callsign = 'CREW';

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (msg.type === 'JOIN_ROOM') {
      if (ws.voiceSlot >= 0) return; // already slotted: ignore re-join
      const roomId = String(msg.roomId || 'MISSION_ALPHA').slice(0, 32);
      const callsign = String(msg.callsign || 'CREW').slice(0, 24);
      const slots = getOrCreateRoom(roomId);

      // Find lowest available deterministic channel slot [0..7]
      const freeSlot = slots.indexOf(null);
      if (freeSlot === -1) {
        ws.send(JSON.stringify({ type: 'ERROR', reason: 'ROOM_FULL_MAX_8_VOICES' }));
        return;
      }

      slots[freeSlot] = ws;
      ws.roomId = roomId;
      ws.voiceSlot = freeSlot;
      ws.callsign = callsign;

      // Collect existing peers in room so new joiner can initiate WebRTC offers
      const existingPeers = [];
      for (let i = 0; i < MAX_ROOM_CHANNELS; i++) {
        if (i !== freeSlot && slots[i]) {
          existingPeers.push({ voiceSlot: i, callsign: slots[i].callsign });
        }
      }

      ws.send(JSON.stringify({
        type: 'ROOM_JOINED',
        roomId,
        voiceSlot: freeSlot,
        peers: existingPeers
      }));

      broadcastToRoom(roomId, ws, {
        type: 'PEER_JOINED',
        voiceSlot: freeSlot,
        callsign
      });
      return;
    }

    if (!ws.roomId || ws.voiceSlot < 0) return;

    // Targeted WebRTC SDP / ICE forwarding by voiceSlot
    if (msg.type === 'WEBRTC_SIGNAL') {
      const slots = rooms.get(ws.roomId);
      const targetSlot = Number(msg.targetSlot);
      const targetWs = slots?.[targetSlot];
      if (targetWs && targetWs.readyState === 1) {
        targetWs.send(JSON.stringify({
          type: 'WEBRTC_SIGNAL',
          fromSlot: ws.voiceSlot,
          signal: msg.signal
        }));
      }
      return;
    }

    // Broadcast PTT (Push-To-Talk) state for synchronized Quindar radio tones
    if (msg.type === 'PTT_STATE') {
      broadcastToRoom(ws.roomId, ws, {
        type: 'PTT_STATE',
        voiceSlot: ws.voiceSlot,
        transmitting: Boolean(msg.transmitting)
      });
    }
  });

  ws.on('close', () => {
    if (!ws.roomId || ws.voiceSlot < 0) return;
    const slots = rooms.get(ws.roomId);
    if (slots && slots[ws.voiceSlot] === ws) {
      slots[ws.voiceSlot] = null;
      broadcastToRoom(ws.roomId, ws, {
        type: 'PEER_LEFT',
        voiceSlot: ws.voiceSlot
      });
      if (slots.every((s) => s === null)) {
        rooms.delete(ws.roomId);
      }
    }
  });
});

console.log(`[AerospaceVoiceSignaling] Active on ws://0.0.0.0:${PORT} (Max 8 spatial channels/room)`);
