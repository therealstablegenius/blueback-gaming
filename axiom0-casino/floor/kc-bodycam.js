/* kc-bodycam.js — Blueback Gaming PREMIUM PROGRAM, Stage 1 foundation.
 *
 * BODYCAM for ON THE BEAT, under the same protocol as the Flight School
 * send link (Howard, 2026-12-29): the patrol shift is recorded; at the
 * Shift Report a send link texts/emails the footage through the house
 * exchange (kc-exchange.js, kind:'bodycam'); the footage also files to
 * the Chief's review queue — all calls, complaints, and reviews route to
 * Chief Howard Rice, and a contested ticket can pull the footage of the
 * stop that wrote it.
 *
 * This is the recorder MODEL: shift-scoped state machine, the REC
 * indicator contract the HUD renders, event marks (stops, citations,
 * callouts), and the footage reference that attaches to the Shift Report.
 * Live pixels come from kc-gameplay-capture.js when a capture session is
 * supplied; without one the model still tracks the shift and issues a
 * replay-style footage ref (mediaMode:'model').
 *
 * Doctrine locks inherited from ON THE BEAT: non-kinetic only — the
 * bodycam records; it never adds mechanics. Play credits only.
 *
 * Drop-in script: attaches window.BBBodycam. Node-requireable for tests.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BBBodycam = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  var REVIEW_KEY = 'on_the_beat_bodycam_review_v1';
  var STATES = ['off', 'recording', 'paused', 'ready'];
  var EVENT_TYPES = ['stop', 'citation', 'warning', 'callout', 'deescalation', 'note'];

  function defaultIdGen() {
    return 'CAM-' + Date.now().toString(36).toUpperCase() + '-' +
      Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0');
  }

  function createBodycam(opts) {
    opts = opts || {};
    var storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    var now = opts.now || function () { return new Date(); };
    var idgen = opts.idgen || defaultIdGen;
    var state = 'off';
    var session = null;   // live shift session
    var footage = null;   // last completed footage record
    var capture = opts.capture || null; // optional kc-gameplay-capture session

    function fail(msg) { throw new Error('bodycam: ' + msg); }

    function readQueue() {
      if (!storage) return [];
      try { var v = JSON.parse(storage.getItem(REVIEW_KEY) || '[]'); return Array.isArray(v) ? v : []; }
      catch (e) { return []; }
    }
    function fileToChief(entry) {
      if (!storage) return entry;
      var q = readQueue();
      q.push(entry);
      storage.setItem(REVIEW_KEY, JSON.stringify(q));
      return entry;
    }

    var cam = {
      REVIEW_KEY: REVIEW_KEY,
      STATES: STATES,
      EVENT_TYPES: EVENT_TYPES,

      get state() { return state; },
      get session() { return session; },
      get footage() { return footage; },

      /* Shift starts -> camera rolls. From 'off' or from 'ready' (the
       * previous footage stays on file in the Chief's queue). */
      startShift: function (ctx) {
        if (state === 'recording' || state === 'paused') fail('already on a shift — end this shift first');
        ctx = ctx || {};
        if (!ctx.shiftId) fail('startShift needs a shiftId');
        session = {
          sessionId: idgen(),
          shiftId: ctx.shiftId,
          officerId: ctx.officerId || null,
          officerName: ctx.officerName || null,
          jurisdictionId: ctx.jurisdictionId || null,
          startedAt: now().toISOString(),
          endedAt: null,
          events: []
        };
        footage = null;
        state = 'recording';
        if (capture && capture.supported) { try { capture.start(); } catch (e) { /* model keeps the shift */ } }
        return session;
      },

      pause: function () {
        if (state !== 'recording') fail('can only pause while recording (state: ' + state + ')');
        state = 'paused';
        return state;
      },

      resume: function () {
        if (state !== 'paused') fail('can only resume while paused (state: ' + state + ')');
        state = 'recording';
        return state;
      },

      /* Mark a moment on the footage timeline (a stop, a citation…). */
      markEvent: function (type, data) {
        if (state !== 'recording' && state !== 'paused') fail('no shift is recording');
        if (EVENT_TYPES.indexOf(type) === -1) fail('unknown event type: ' + type);
        var ev = { type: type, at: now().toISOString(), data: data || null };
        session.events.push(ev);
        return ev;
      },

      /* REC indicator contract — the HUD renders exactly this. */
      recIndicator: function () {
        return {
          state: state,
          visible: state === 'recording' || state === 'paused',
          pulsing: state === 'recording',
          label: state === 'recording' ? '● REC' : (state === 'paused' ? '❚❚ HELD' : ''),
          officerId: session ? session.officerId : null,
          jurisdictionId: session ? session.jurisdictionId : null
        };
      },

      /* Shift ends -> footage record + a Chief review queue filing.
       * Resolves the footage (awaits a live capture stop when present). */
      endShift: function () {
        if (state !== 'recording' && state !== 'paused') fail('no shift to end (state: ' + state + ')');
        var endedAt = now();
        session.endedAt = endedAt.toISOString();
        var startedMs = new Date(session.startedAt).getTime();
        var base = {
          footageRef: 'bodycam://otb/' + session.sessionId,
          sessionId: session.sessionId,
          shiftId: session.shiftId,
          officerId: session.officerId,
          officerName: session.officerName,
          jurisdictionId: session.jurisdictionId,
          startedAt: session.startedAt,
          endedAt: session.endedAt,
          durationMs: Math.max(0, endedAt.getTime() - startedMs),
          events: session.events.slice(),
          eventCount: session.events.length,
          mediaMode: 'model',
          blob: null
        };
        var finish = function (f) {
          footage = f;
          state = 'ready';
          fileToChief({
            footageRef: f.footageRef,
            shiftId: f.shiftId,
            officerId: f.officerId,
            jurisdictionId: f.jurisdictionId,
            filedAt: f.endedAt,
            eventCount: f.eventCount,
            status: 'PENDING_REVIEW',
            reviewQueue: 'CHIEF_REVIEW'
          });
          return f;
        };
        if (capture && capture.state === 'recording') {
          return capture.stop().then(function (cap) {
            base.mediaMode = 'capture';
            base.blob = cap.blob;
            base.mimeType = cap.mimeType;
            return finish(base);
          });
        }
        return Promise.resolve(finish(base));
      },

      /* Attach the footage to a Shift Report (Howard's contract shape from
       * shiftSummary.js) and mark its Chief-review filing. Pure: returns a
       * new report object, never mutates the input. */
      attachToShiftReport: function (report, f) {
        f = f || footage;
        if (!f) fail('no footage to attach — end a shift first');
        var out = {};
        for (var k in report) out[k] = report[k];
        out.bodycam = {
          footageRef: f.footageRef,
          durationMs: f.durationMs,
          eventCount: f.eventCount,
          events: f.events,
          startedAt: f.startedAt,
          endedAt: f.endedAt,
          mediaMode: f.mediaMode
        };
        out.chiefReview = {
          queued: true,
          queue: 'CHIEF_REVIEW',
          footageRef: f.footageRef,
          note: 'Filed to Chief Howard Rice — calls, complaints, and citation reviews route to the Chief; a contested ticket can pull this footage.'
        };
        return out;
      },

      /* Exchange send input for this footage: pair with the two-field
       * form values and hand to exchange.sendGameplayVideo(). */
      sendInput: function (f) {
        f = f || footage;
        if (!f) fail('no footage to send — end a shift first');
        var input = { gameId: 'on-the-beat', kind: 'bodycam' };
        if (f.blob) input.videoBlob = f.blob;
        else input.replayRef = f.footageRef;
        return input;
      },

      /* The Chief's review queue (read model for the Chief's Desk). */
      chiefQueue: function () { return readQueue(); }
    };
    return cam;
  }

  var defaultCam = null;
  function defaultBodycam() {
    if (!defaultCam) defaultCam = createBodycam({});
    return defaultCam;
  }

  return {
    REVIEW_KEY: REVIEW_KEY,
    STATES: STATES,
    EVENT_TYPES: EVENT_TYPES,
    createBodycam: createBodycam,
    bodycam: defaultBodycam
  };
});
