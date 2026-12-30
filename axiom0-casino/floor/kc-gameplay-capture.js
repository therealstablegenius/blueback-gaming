/* kc-gameplay-capture.js — Blueback Gaming PREMIUM PROGRAM, Stage 1.
 *
 * Gameplay-video capture for the exchange's send feature: what turns a
 * moment (a flight, a shift, a run) into the VIDEO that gets texted /
 * emailed. Two roads, per game:
 *
 *   (a) LIVE CAPTURE — canvas.captureStream + MediaRecorder, where the
 *       browser offers them. Produces a real Blob for
 *       exchange.sendGameplayVideo({ videoBlob }).
 *   (b) DETERMINISTIC REPLAY — the house sims are seeded and replayable
 *       (HEARTLAND doctrine): where live capture is unavailable, the send
 *       carries a replayRef and the moment is re-rendered from its seed
 *       instead of recorded. planReplayCapture() builds that descriptor.
 *
 * Drop-in script: attaches window.BBGameplayCapture. Node-requireable.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BBGameplayCapture = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  var MIME_CANDIDATES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

  function pickMimeType(mediaRecorderCtor, candidates) {
    candidates = candidates || MIME_CANDIDATES;
    if (!mediaRecorderCtor || typeof mediaRecorderCtor.isTypeSupported !== 'function') return '';
    for (var i = 0; i < candidates.length; i++) {
      if (mediaRecorderCtor.isTypeSupported(candidates[i])) return candidates[i];
    }
    return '';
  }

  /* Live capture is available only when BOTH halves exist. */
  function supportsCapture(canvas, env) {
    env = env || (typeof window !== 'undefined' ? window : {});
    return !!(canvas && typeof canvas.captureStream === 'function' && typeof env.MediaRecorder === 'function');
  }

  /* A capture session over one canvas. start() -> stop() resolves
   * { mode:'capture', blob, mimeType, durationMs, startedAt, endedAt }. */
  function createCaptureSession(opts) {
    opts = opts || {};
    var env = opts.env || (typeof window !== 'undefined' ? window : {});
    var now = opts.now || function () { return Date.now(); };
    var canvas = opts.canvas || null;
    var recorder = null;
    var chunks = [];
    var startedAt = null;
    var state = 'idle'; // idle | recording | stopped

    var session = {
      get state() { return state; },
      get supported() { return supportsCapture(canvas, env); },

      attach: function (c) { canvas = c; return session; },

      start: function () {
        if (state === 'recording') throw new Error('capture already recording');
        if (!supportsCapture(canvas, env)) {
          throw new Error('live capture unavailable on this surface — use a replayRef send instead');
        }
        chunks = [];
        var stream = canvas.captureStream(opts.fps || 30);
        var mimeType = pickMimeType(env.MediaRecorder, opts.mimeCandidates);
        recorder = new env.MediaRecorder(stream, mimeType ? { mimeType: mimeType } : undefined);
        recorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size) chunks.push(ev.data);
        };
        startedAt = now();
        recorder.start(250);
        state = 'recording';
        return session;
      },

      stop: function () {
        if (state !== 'recording' || !recorder) throw new Error('capture is not recording');
        var stopped = new Promise(function (resolve) {
          recorder.onstop = function () {
            var type = recorder.mimeType || 'video/webm';
            var blob = new env.Blob(chunks, { type: type });
            state = 'stopped';
            resolve({
              mode: 'capture',
              blob: blob,
              mimeType: type,
              durationMs: now() - startedAt,
              startedAt: new Date(startedAt).toISOString(),
              endedAt: new Date(now()).toISOString()
            });
          };
        });
        recorder.stop();
        return stopped;
      }
    };
    return session;
  }

  /* Deterministic-replay fallback descriptor (per game): the send carries
   * the replayRef; a renderer replays the seeded run and stitches the
   * branded end card from the exchange package. */
  function planReplayCapture(input) {
    input = input || {};
    if (!input.gameId) throw new Error('planReplayCapture: gameId required');
    if (!input.replayRef) throw new Error('planReplayCapture: replayRef required (the seeded run reference)');
    return {
      mode: 'replay',
      gameId: input.gameId,
      replayRef: input.replayRef,
      seed: (typeof input.seed !== 'undefined') ? input.seed : null,
      deterministic: true,
      note: 'No live capture on this surface: the moment is re-rendered from its deterministic replay, then branded by the exchange package end card.'
    };
  }

  return {
    MIME_CANDIDATES: MIME_CANDIDATES,
    pickMimeType: pickMimeType,
    supportsCapture: supportsCapture,
    createCaptureSession: createCaptureSession,
    planReplayCapture: planReplayCapture
  };
});
