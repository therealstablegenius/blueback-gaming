/* kc-exchange.js — Blueback Gaming PREMIUM PROGRAM, Stage 1 foundation.
 *
 * THE HOUSE EXCHANGE for SMS + email (Howard's protocol, 2026-12-29):
 *   sendGameplayVideo({ phone, email, videoBlob | replayRef, gameId, kind })
 * The member's whole job is TWO FIELDS — phone number, email — the exchange
 * takes it from there: it builds the BRANDED send package (HRM seal + game
 * name + "Play it yourself" end card with the play link), queues it, and
 * delivers it through a pluggable transport.
 *
 * Transports:
 *   (a) SIMULATION (default) — fictional 555 numbers only, full outbox log
 *       the member can see. Nothing real is ever sent in simulation.
 *   (b) AZURE — the real pipe (Azure Communication Services resource
 *       "blueback-npc-exchange"). Until Howard's authorization lands and the
 *       transport is configured, every send throws GATE_CLOSED naming that
 *       authorization. The exchange NEVER fakes a real send.
 *
 * REPLIES (approved upgrade #3): inbound replies route back by gameId into
 * the surface inbox where the moment happened — flight-school -> hangar,
 * on-the-beat -> precinct, everything else -> lobby.
 *
 * Premium feature: members send. Free games are never gated by this module;
 * it only governs the send door. Play credits only — no payment code.
 *
 * Drop-in script for the floor: attaches window.BBExchange.
 * Also require()-able in Node for tests (storage/now/idgen injectable).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BBExchange = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  var OUTBOX_KEY = 'bb_exchange_outbox_v1';
  var INBOX_KEY = 'bb_exchange_inbox_v1';
  var AZURE_RESOURCE = 'blueback-npc-exchange';
  var AZURE_GATE = 'AZURE_COMMUNICATION_SERVICES_AUTHORIZATION (' + AZURE_RESOURCE + ')';

  var KINDS = ['flight', 'bodycam', 'gameplay'];

  /* Game registry for branding: name + the play link on the end card.
   * Recipients land one tap from playing the exact surface. */
  var GAME_CATALOG = {
    'flight-school': { name: 'Flight School — Living City', playUrl: 'https://bluebackgaming.com/kc-3d' },
    'on-the-beat':   { name: 'ON THE BEAT — Patrol the Living City', playUrl: 'https://bluebackgaming.com/kc-3d' },
    'kc-3d':         { name: 'Kansas City in 3D — The Living City', playUrl: 'https://bluebackgaming.com/kc-3d' },
    'truth-ave':     { name: 'Truth Ave', playUrl: 'https://bluebackgaming.com/casino-floor/truthave.html' },
    'number-one-fan': { name: 'NUMBER ONE FAN', playUrl: 'https://bluebackgaming.com/misfits/number-one-fan' }
  };
  var FALLBACK_GAME = { name: 'Blueback Gaming', playUrl: 'https://bluebackgaming.com/' };

  /* Where a reply surfaces in-game, by gameId (upgrade #3). */
  var SURFACE_BY_GAME = {
    'flight-school': 'hangar',
    'on-the-beat': 'precinct'
  };
  var DEFAULT_SURFACE = 'lobby';

  function surfaceFor(gameId) { return SURFACE_BY_GAME[gameId] || DEFAULT_SURFACE; }
  function gameFor(gameId) { return GAME_CATALOG[gameId] || FALLBACK_GAME; }

  function ExchangeError(code, message) {
    var e = new Error(message);
    e.name = 'ExchangeError';
    e.code = code;
    return e;
  }
  function GateClosedError(gate) {
    var e = new Error('GATE_CLOSED: ' + gate);
    e.name = 'GateClosedError';
    e.code = 'GATE_CLOSED';
    e.gate = gate;
    return e;
  }

  /* NANP fictional range: 555-0100 through 555-0199. Simulation delivers
   * ONLY to these numbers — a real number in simulation is blocked, never
   * "sent", so nobody can mistake the sim for the real pipe. */
  function isFictionalNumber(phone) {
    if (!phone) return false;
    var digits = String(phone).replace(/\D/g, '');
    if (digits.length === 11 && digits.charAt(0) === '1') digits = digits.slice(1);
    if (digits.length !== 10) return false;
    var exchange = digits.slice(3, 6);
    var line = parseInt(digits.slice(6), 10);
    return exchange === '555' && line >= 100 && line <= 199;
  }

  function normalizePhone(phone) {
    if (!phone) return null;
    var digits = String(phone).replace(/\D/g, '');
    if (digits.length === 10) digits = '1' + digits;
    return digits.length === 11 ? '+' + digits : String(phone).trim();
  }
  function normalizeEmail(email) {
    if (!email) return null;
    var e = String(email).trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
  }

  /* The branded send package: what actually travels through the exchange.
   * End card spec rides with the package so any renderer (this client, a
   * future server stitcher) brands the clip identically. */
  function buildSendPackage(input, ctx) {
    input = input || {};
    ctx = ctx || {};
    if (KINDS.indexOf(input.kind) === -1) {
      throw ExchangeError('BAD_KIND', 'kind must be one of: ' + KINDS.join(', '));
    }
    if (!input.gameId) throw ExchangeError('BAD_GAME', 'gameId is required');
    if (!input.videoBlob && !input.replayRef) {
      throw ExchangeError('NO_MEDIA', 'sendGameplayVideo needs a videoBlob or a replayRef');
    }
    var phone = input.phone ? normalizePhone(input.phone) : null;
    var email = input.email ? normalizeEmail(input.email) : null;
    if (input.phone && !phone) throw ExchangeError('BAD_PHONE', 'that phone number does not parse');
    if (input.email && !email) throw ExchangeError('BAD_EMAIL', 'that email does not parse');
    if (!phone && !email) {
      throw ExchangeError('NO_RECIPIENT', 'enter a phone number or an email — the exchange takes it from there');
    }
    var game = gameFor(input.gameId);
    var channels = [];
    if (phone) channels.push('sms');
    if (email) channels.push('email');
    return {
      id: (ctx.idgen || defaultIdGen)(),
      createdAt: (ctx.now ? ctx.now() : new Date()).toISOString(),
      gameId: input.gameId,
      kind: input.kind,
      channels: channels,
      recipient: { phone: phone, email: email },
      media: input.videoBlob
        ? { type: 'video-blob', mimeType: input.videoBlob.type || 'video/webm', size: input.videoBlob.size || 0 }
        : { type: 'replay', replayRef: input.replayRef },
      brand: {
        seal: 'HRM',
        sealCredit: 'Howard Rice Media',
        gameName: game.name,
        playUrl: game.playUrl,
        endCard: {
          durationSec: 3,
          background: '#0d0f14',
          accent: 'gold',
          lines: [game.name, 'Play it yourself', game.playUrl]
        }
      },
      status: 'queued',
      delivery: null
    };
  }

  function defaultIdGen() {
    return 'PKG-' + Date.now().toString(36).toUpperCase() + '-' +
      Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0');
  }

  /* --- Transports ------------------------------------------------------- */

  /* (a) SIMULATION — default. Delivers into the member-visible outbox log.
   * SMS only to fictional 555-01xx numbers; email is logged as simulated.
   * Every result carries simulated:true. Nothing real ever leaves. */
  function createSimulationTransport() {
    return {
      name: 'simulation',
      deliver: function (pkg) {
        var results = [];
        pkg.channels.forEach(function (ch) {
          if (ch === 'sms') {
            if (isFictionalNumber(pkg.recipient.phone)) {
              results.push({ channel: 'sms', to: pkg.recipient.phone, status: 'sim-delivered', simulated: true, note: 'Simulation only — fictional number, no real SMS sent.' });
            } else {
              results.push({ channel: 'sms', to: pkg.recipient.phone, status: 'blocked', simulated: true, reason: 'SIMULATION_FICTIONAL_ONLY', note: 'Simulation delivers only to fictional 555-0100–0199 numbers.' });
            }
          } else if (ch === 'email') {
            results.push({ channel: 'email', to: pkg.recipient.email, status: 'sim-delivered', simulated: true, note: 'Simulation only — logged to the outbox, no real email sent.' });
          }
        });
        return Promise.resolve(results);
      }
    };
  }

  /* (b) AZURE — the real pipe, gated. Unconfigured (the stage-1 default):
   * deliver() throws GATE_CLOSED naming the authorization. Configured:
   * posts each channel through the injected fetch to the configured
   * endpoint — wiring lands with Howard's authorization, not before. */
  function createAzureTransport(config) {
    config = config || {};
    var configured = !!(config.authorized && config.endpoint && typeof config.fetch === 'function');
    return {
      name: 'azure',
      configured: configured,
      deliver: function (pkg) {
        if (!configured) throw GateClosedError(AZURE_GATE);
        var sends = pkg.channels.map(function (ch) {
          var to = ch === 'sms' ? pkg.recipient.phone : pkg.recipient.email;
          return config.fetch(config.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ channel: ch, to: to, packageId: pkg.id, gameId: pkg.gameId, kind: pkg.kind, playUrl: pkg.brand.playUrl })
          }).then(function () {
            return { channel: ch, to: to, status: 'sent', simulated: false };
          });
        });
        return Promise.all(sends);
      }
    };
  }

  /* --- Exchange --------------------------------------------------------- */

  function createExchange(opts) {
    opts = opts || {};
    var storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!storage) throw new Error('kc-exchange: a localStorage-compatible storage is required');
    var now = opts.now || function () { return new Date(); };
    var idgen = opts.idgen || defaultIdGen;
    var transport = opts.transport || createSimulationTransport();
    var replyListeners = [];
    var blobRegistry = {}; // in-memory only: live Blobs never hit localStorage

    /* Back-end connection (Howard, 2026-12-29: "connect to back-end").
     * Signed in: send packages ALSO queue on the server
     * (/casino/premium/outbox, status 'queued-gated') and replies are
     * pulled from the server inbox. Signed out: local-only, and the
     * state says so. Server queueing is NOT delivery — the Azure gate
     * is unchanged; the transport result remains the delivery record
     * until the authorized server-side sender exists. */
    var backend = null;            // { fetch, base }
    var backendState = 'local-only';
    function backendFetch(path, fetchOpts) {
      var o = { headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' };
      if (fetchOpts) for (var k in fetchOpts) o[k] = fetchOpts[k];
      return backend.fetch(backend.base + path, o);
    }
    function backendUser() {
      return backendFetch('/casino/me').then(function (r) {
        return r.ok ? r.json().then(function (j) { return j.user || null; }) : null;
      }).catch(function () { return null; });
    }

    function readList(key) {
      try { var v = JSON.parse(storage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; }
      catch (e) { return []; }
    }
    function writeList(key, list) { storage.setItem(key, JSON.stringify(list)); }

    var exchange = {
      OUTBOX_KEY: OUTBOX_KEY,
      INBOX_KEY: INBOX_KEY,

      getTransport: function () { return transport; },
      setTransport: function (t) {
        if (!t || typeof t.deliver !== 'function') throw new Error('transport must implement deliver(pkg)');
        transport = t;
        return transport;
      },

      buildPackage: function (input) { return buildSendPackage(input, { now: now, idgen: idgen }); },

      /* Howard's protocol, one call: two fields in, branded package out,
       * queued, delivered through the current transport. A GATE_CLOSED
       * transport leaves the package 'held-gate' in the outbox and the
       * error propagates — the gate is shown, never papered over. */
      sendGameplayVideo: function (input) {
        var pkg = exchange.buildPackage(input);
        if (input && input.videoBlob) blobRegistry[pkg.id] = input.videoBlob;
        var outbox = readList(OUTBOX_KEY);
        outbox.push(pkg);
        writeList(OUTBOX_KEY, outbox);
        return Promise.resolve()
          .then(function () { return transport.deliver(pkg); })
          .then(function (results) {
            pkg.delivery = results;
            pkg.status = results.every(function (r) { return r.status === 'sim-delivered' || r.status === 'sent'; })
              ? (transport.name === 'simulation' ? 'sim-delivered' : 'sent')
              : 'partial';
            exchange._savePackage(pkg);
            return pkg;
          })
          .catch(function (err) {
            if (err && err.code === 'GATE_CLOSED') {
              pkg.status = 'held-gate';
              pkg.delivery = [{ status: 'held-gate', gate: err.gate }];
              exchange._savePackage(pkg);
              err.package = pkg;
            }
            throw err;
          });
      },

      _savePackage: function (pkg) {
        var outbox = readList(OUTBOX_KEY);
        for (var i = 0; i < outbox.length; i++) {
          if (outbox[i].id === pkg.id) { outbox[i] = pkg; break; }
        }
        writeList(OUTBOX_KEY, outbox);
      },

      /* The member-visible outbox: every package + its delivery record. */
      outbox: function () { return readList(OUTBOX_KEY); },
      packageById: function (id) {
        var list = readList(OUTBOX_KEY);
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
        return null;
      },
      blobFor: function (id) { return blobRegistry[id] || null; },

      /* REPLIES (upgrade #3): an inbound reply routes by gameId into the
       * inbox of the surface where the moment happened. */
      receiveReply: function (reply) {
        reply = reply || {};
        if (!reply.gameId) throw ExchangeError('BAD_GAME', 'reply needs a gameId to route');
        var entry = {
          id: idgen(),
          at: now().toISOString(),
          from: reply.from || null,
          body: String(reply.body || ''),
          gameId: reply.gameId,
          surface: surfaceFor(reply.gameId),
          inReplyTo: reply.inReplyTo || null,
          read: false
        };
        var inbox = readList(INBOX_KEY);
        inbox.push(entry);
        writeList(INBOX_KEY, inbox);
        replyListeners.slice().forEach(function (fn) { fn(entry); });
        return entry;
      },

      /* Simulated inbound reply (stage 1): the recipient of a sent package
       * "answers" — routed to that package's game surface. */
      simulateReply: function (packageId, body) {
        var pkg = exchange.packageById(packageId);
        if (!pkg) throw ExchangeError('NO_PACKAGE', 'no package with id ' + packageId);
        return exchange.receiveReply({
          from: pkg.recipient.phone || pkg.recipient.email,
          body: body,
          gameId: pkg.gameId,
          inReplyTo: pkg.id
        });
      },

      inbox: function (gameId) {
        var all = readList(INBOX_KEY);
        return gameId ? all.filter(function (e) { return e.gameId === gameId; }) : all;
      },

      /* --- back-end connection ---------------------------------------- */
      attachBackend: function (cfg) {
        cfg = cfg || {};
        var f = cfg.fetch || (typeof fetch !== 'undefined' ? fetch : null);
        if (typeof f !== 'function') throw new Error('attachBackend: a fetch implementation is required');
        backend = { fetch: f, base: cfg.baseUrl || '' };
        backendState = 'local-only';
        return exchange;
      },
      backendState: function () { return backendState; },

      /* The full send with the back-end connected: local exchange send
       * first (transport semantics unchanged), then — when signed in —
       * the package queues on the server too. The result gains a
       * `server` field: { queued:true, status:'queued-gated' } or
       * { queued:false, reason:'signed-out'|'no-backend', note }. */
      sendGameplayVideoSynced: function (input) {
        return exchange.sendGameplayVideo(input).then(function (pkg) {
          if (!backend) return Object.assign({}, pkg, { server: { queued: false, reason: 'no-backend' } });
          return backendUser().then(function (user) {
            if (!user) {
              backendState = 'signed-out';
              return Object.assign({}, pkg, { server: { queued: false, reason: 'signed-out', note: 'Queued on this device only — sign in to Blueback Gaming to queue this send on the house back-end.' } });
            }
            return backendFetch('/casino/premium/outbox', { method: 'POST', body: JSON.stringify(pkg) })
              .then(function (r) {
                if (!r.ok) { backendState = 'sync-error'; throw new Error('outbox sync failed (' + r.status + ')'); }
                return r.json();
              })
              .then(function (j) {
                backendState = 'synced';
                return Object.assign({}, pkg, { server: { queued: true, status: j.package.status } });
              });
          });
        });
      },

      /* Ingest a server-shaped reply into the local inbox (dedupe by
       * id). The sync path for replies recorded server-side. */
      ingestReply: function (entry) {
        if (!entry || !entry.id || !entry.gameId) throw ExchangeError('BAD_REPLY', 'ingestReply needs a server reply entry');
        var inbox = readList(INBOX_KEY);
        for (var i = 0; i < inbox.length; i++) if (inbox[i].id === entry.id) return inbox[i];
        var stored = {
          id: entry.id,
          at: entry.at || now().toISOString(),
          from: entry.from || null,
          body: String(entry.body || ''),
          gameId: entry.gameId,
          surface: entry.surface || surfaceFor(entry.gameId),
          inReplyTo: entry.inReplyTo || null,
          read: !!entry.read
        };
        inbox.push(stored);
        writeList(INBOX_KEY, inbox);
        replyListeners.slice().forEach(function (fn) { fn(stored); });
        return stored;
      },

      /* Pull the member's server inbox into the local one. Signed out:
       * returns the local inbox untouched, state 'signed-out'. */
      fetchServerInbox: function () {
        if (!backend) { backendState = 'local-only'; return Promise.resolve(exchange.inbox()); }
        return backendUser().then(function (user) {
          if (!user) { backendState = 'signed-out'; return exchange.inbox(); }
          return backendFetch('/casino/premium/inbox').then(function (r) {
            if (!r.ok) { backendState = 'sync-error'; throw new Error('inbox sync failed (' + r.status + ')'); }
            return r.json();
          }).then(function (j) {
            (j.replies || []).forEach(function (e) { exchange.ingestReply(e); });
            backendState = 'synced';
            return exchange.inbox();
          });
        });
      },
      inboxForSurface: function (surface) {
        return readList(INBOX_KEY).filter(function (e) { return e.surface === surface; });
      },
      onReply: function (fn) {
        replyListeners.push(fn);
        return function () {
          var i = replyListeners.indexOf(fn);
          if (i >= 0) replyListeners.splice(i, 1);
        };
      }
    };
    return exchange;
  }

  /* --- Two-field UX (Howard: "Simple — enter phone number, enter
   *     email, you take it from there") ---------------------------------- */

  /* Exactly two inputs. No other fields, no forms-within-forms. */
  function buildSendFormHTML(opts) {
    opts = opts || {};
    var kind = opts.kind || 'gameplay';
    return '<form class="bb-send-form" data-game="' + (opts.gameId || '') + '" data-kind="' + kind + '">' +
      '<label class="bb-send-label">Text it <input name="phone" type="tel" autocomplete="tel" placeholder="(816) 555-0100"></label>' +
      '<label class="bb-send-label">Email it <input name="email" type="email" autocomplete="email" placeholder="you@example.com"></label>' +
      '<button type="submit" class="bb-send-btn">Send my video</button>' +
      '<p class="bb-send-note">Premium feature — members send their gameplay. Enter a phone number, an email, or both; we take it from there.</p>' +
      '</form>';
  }

  /* Browser binder: on submit, read the two fields, hand the moment
   * (blob or replayRef supplied by the host game) to the exchange. */
  function bindSendForm(form, exchange, media) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var phone = form.querySelector('[name="phone"]').value.trim();
      var email = form.querySelector('[name="email"]').value.trim();
      var p = exchange.sendGameplayVideo({
        phone: phone || undefined,
        email: email || undefined,
        videoBlob: media && media.videoBlob,
        replayRef: media && media.replayRef,
        gameId: form.getAttribute('data-game'),
        kind: form.getAttribute('data-kind') || 'gameplay'
      });
      if (media && media.onResult) p.then(media.onResult, media.onResult);
      return p;
    });
    return form;
  }

  var defaultExchange = null;
  function defaultExchangeFn() {
    if (!defaultExchange) defaultExchange = createExchange({});
    return defaultExchange;
  }

  return {
    OUTBOX_KEY: OUTBOX_KEY,
    INBOX_KEY: INBOX_KEY,
    AZURE_RESOURCE: AZURE_RESOURCE,
    AZURE_GATE: AZURE_GATE,
    KINDS: KINDS,
    GAME_CATALOG: GAME_CATALOG,
    surfaceFor: surfaceFor,
    gameFor: gameFor,
    isFictionalNumber: isFictionalNumber,
    normalizePhone: normalizePhone,
    normalizeEmail: normalizeEmail,
    buildSendPackage: buildSendPackage,
    createSimulationTransport: createSimulationTransport,
    createAzureTransport: createAzureTransport,
    createExchange: createExchange,
    buildSendFormHTML: buildSendFormHTML,
    bindSendForm: bindSendForm,
    ExchangeError: ExchangeError,
    GateClosedError: GateClosedError,
    exchange: defaultExchangeFn
  };
});
