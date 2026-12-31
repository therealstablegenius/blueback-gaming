/* kc-member-identity.js — Blueback Gaming PREMIUM PROGRAM, Stage 1 foundation.
 *
 * ONE member identity across every game in the house (approved upgrade #1).
 * A single localStorage-backed record that every surface reads:
 *   { memberId, displayName, photoDataUrl, memberSince, tier, foundingNumber }
 *
 * The photo comes from the premium UPLOAD LINK ("a picture of yourself ->
 * enter the universe"): file input -> downscale to a bounded portrait
 * (max 256x256, jpeg) -> stored on the record.
 *
 * Drop-in script for the KC-3D floor: attaches window.BBMemberIdentity.
 * Also require()-able in Node for tests (storage/now/idgen injectable).
 *
 * House rules: play credits only (no payment code anywhere in this file),
 * free games are never gated by identity, semi-soul language for citizens.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BBMemberIdentity = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  var STORAGE_KEY = 'bb_member_identity_v1';
  var MAX_PORTRAIT_PX = 256;
  var MAX_PHOTO_DATAURL_CHARS = 200000; // 256x256 jpeg sits far below this
  var JPEG_PREFIX = 'data:image/jpeg;base64,';

  var TIERS = ['FREE', 'BETA', 'SUPPORTER', 'SEASON PASS', 'VIP'];

  /* Portrait slots each surface consumes. One photo, four frames. */
  var PORTRAIT_SLOTS = {
    pilot:   { slot: 'pilot',   frame: 'license',       label: 'PILOT — FLIGHT SCHOOL LOGBOOK', aspect: '1:1' },
    officer: { slot: 'officer', frame: 'badge',         label: 'OFFICER ID — ON THE BEAT',      aspect: '1:1' },
    citizen: { slot: 'citizen', frame: 'citizen-record', label: 'LIVING CITY CITIZEN RECORD',   aspect: '1:1' },
    card:    { slot: 'card',    frame: 'member-card',   label: 'MEMBER CARD',                   aspect: '1:1' }
  };

  function defaultIdGen() {
    return 'MBR-' + Date.now().toString(36).toUpperCase() + '-' +
      Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0');
  }

  /* Pure downscale math: fit (w,h) inside max x max, never upscale. */
  function computePortraitSize(width, height, max) {
    max = max || MAX_PORTRAIT_PX;
    if (!width || !height || width < 0 || height < 0) throw new Error('computePortraitSize: bad dimensions');
    var scale = Math.min(1, max / Math.max(width, height));
    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
      scale: scale
    };
  }

  function validatePhotoDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string' || dataUrl.indexOf(JPEG_PREFIX) !== 0) {
      throw new Error('photo must be a JPEG data URL (bounded portrait from the upload flow)');
    }
    if (dataUrl.length > MAX_PHOTO_DATAURL_CHARS) {
      throw new Error('photo data URL too large (' + dataUrl.length + ' chars > ' + MAX_PHOTO_DATAURL_CHARS + ')');
    }
    return true;
  }

  function formatSince(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function createIdentityStore(opts) {
    opts = opts || {};
    var storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!storage) throw new Error('kc-member-identity: a localStorage-compatible storage is required');
    var now = opts.now || function () { return new Date(); };
    var idgen = opts.idgen || defaultIdGen;
    var listeners = [];

    /* Back-end sync state (Howard, 2026-12-29: "connect to back-end").
     * The server record lives behind /casino/premium/identity, keyed to
     * the signed-in member. Server wins on sign-in; local is the cache
     * and the signed-out home. */
    var backend = null;            // { fetch, base }
    var syncState = 'local-only';  // local-only | signed-out | synced | sync-error
    var pendingSync = false;

    function read() {
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    }
    function write(record, fromServer) {
      storage.setItem(STORAGE_KEY, JSON.stringify(record));
      if (!fromServer && backend) pendingSync = true;
      listeners.slice().forEach(function (fn) { fn(record); });
      return record;
    }
    function backendFetch(path, fetchOpts) {
      var o = { headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' };
      if (fetchOpts) for (var k in fetchOpts) o[k] = fetchOpts[k];
      return backend.fetch(backend.base + path, o);
    }
    function signedInUser() {
      return backendFetch('/casino/me').then(function (r) {
        return r.ok ? r.json().then(function (j) { return j.user || null; }) : null;
      }).catch(function () { return null; });
    }

    var store = {
      STORAGE_KEY: STORAGE_KEY,

      /* Current record or null. Reading never creates. */
      get: function () { return read(); },

      has: function () { return !!read(); },

      /* Create the record if missing (first upload / first member door). */
      ensure: function (init) {
        var existing = read();
        if (existing) return existing;
        init = init || {};
        return write({
          memberId: idgen(),
          displayName: init.displayName || 'Member',
          photoDataUrl: null,
          memberSince: now().toISOString(),
          tier: init.tier || 'BETA',
          foundingNumber: (typeof init.foundingNumber === 'number') ? init.foundingNumber : null
        });
      },

      setDisplayName: function (name) {
        var r = store.ensure();
        r.displayName = String(name || '').trim() || r.displayName;
        return write(r);
      },

      setTier: function (tier) {
        if (TIERS.indexOf(tier) === -1) throw new Error('unknown tier: ' + tier);
        var r = store.ensure();
        r.tier = tier;
        return write(r);
      },

      /* Founding numbering (upgrade #8) — assigned only on Howard's pricing
       * approval; the module merely holds the number once given. */
      setFoundingNumber: function (n) {
        if (n !== null && (!Number.isInteger(n) || n < 1)) throw new Error('foundingNumber must be a positive integer or null');
        var r = store.ensure();
        r.foundingNumber = n;
        return write(r);
      },

      /* Store an already-processed bounded JPEG portrait. */
      setPhoto: function (dataUrl) {
        validatePhotoDataUrl(dataUrl);
        var r = store.ensure();
        r.photoDataUrl = dataUrl;
        return write(r);
      },

      clearPhoto: function () {
        var r = read();
        if (!r) return null;
        r.photoDataUrl = null;
        return write(r);
      },

      /* Upload flow with an injectable processor (browser: canvas pipeline
       * below; tests: a stub). processor(source) -> Promise<{dataUrl}>.
       * The processor owns decode + downscale; the store owns validation. */
      setPhotoFromSource: function (source, processor) {
        if (typeof processor !== 'function') throw new Error('setPhotoFromSource: processor function required');
        return Promise.resolve(processor(source)).then(function (out) {
          if (!out || !out.dataUrl) throw new Error('photo processor returned no dataUrl');
          return store.setPhoto(out.dataUrl);
        });
      },

      /* Read API: the member's portrait framed for one surface.
       * slot: 'pilot' | 'officer' | 'citizen' | 'card' */
      portraitFor: function (slot) {
        var spec = PORTRAIT_SLOTS[slot];
        if (!spec) throw new Error('unknown portrait slot: ' + slot);
        var r = read();
        return {
          slot: spec.slot,
          frame: spec.frame,
          label: spec.label,
          aspect: spec.aspect,
          photoDataUrl: r ? r.photoDataUrl : null,
          hasPhoto: !!(r && r.photoDataUrl),
          displayName: r ? r.displayName : null,
          memberId: r ? r.memberId : null
        };
      },

      /* Member card model (upgrade #7): photo/name/since/tier/rank slots.
       * ranks: { pilot, officer, citizen } — strings supplied by the games
       * (Flight School tier, ON THE BEAT career rank, city citizen record). */
      cardModel: function (ranks) {
        var r = store.ensure();
        ranks = ranks || {};
        return {
          memberId: r.memberId,
          displayName: r.displayName,
          photoDataUrl: r.photoDataUrl,
          hasPhoto: !!r.photoDataUrl,
          memberSince: r.memberSince,
          memberSinceLabel: formatSince(r.memberSince),
          tier: r.tier,
          foundingNumber: r.foundingNumber,
          foundingLabel: (typeof r.foundingNumber === 'number') ? 'FOUNDING MEMBER #' + r.foundingNumber : null,
          rankSlots: {
            pilot: ranks.pilot || null,
            officer: ranks.officer || null,
            citizen: ranks.citizen || null
          }
        };
      },

      onChange: function (fn) {
        listeners.push(fn);
        return function () {
          var i = listeners.indexOf(fn);
          if (i >= 0) listeners.splice(i, 1);
        };
      },

      /* --- back-end connection ------------------------------------------
       * attachBackend({ fetch?, baseUrl? }) — fetch defaults to the
       * page's fetch; baseUrl defaults to same-origin (''), where
       * /casino/* already routes to the house back-end. */
      attachBackend: function (cfg) {
        cfg = cfg || {};
        var f = cfg.fetch || (typeof fetch !== 'undefined' ? fetch : null);
        if (typeof f !== 'function') throw new Error('attachBackend: a fetch implementation is required');
        backend = { fetch: f, base: cfg.baseUrl || '' };
        syncState = 'local-only';
        return store;
      },

      syncState: function () { return syncState; },
      hasPendingSync: function () { return pendingSync; },
      syncMessage: function () {
        if (syncState === 'synced') return 'Identity synced with the house back-end.';
        if (syncState === 'signed-out') return 'Sign in to Blueback Gaming to sync — until then this identity lives on this device only.';
        if (syncState === 'sync-error') return 'Back-end sync failed; the identity is safe on this device and will retry.';
        return backend ? 'Back-end connected; not synced yet this session.' : 'Identity lives on this device (back-end not connected).';
      },

      /* Sign-in sync: the SERVER record replaces the local one (server
       * wins). No server record yet -> the local record is pushed up.
       * Signed out -> local-only, state says so plainly. */
      syncDown: function () {
        if (!backend) { syncState = 'local-only'; return Promise.resolve({ state: syncState, identity: read() }); }
        return signedInUser().then(function (user) {
          if (!user) { syncState = 'signed-out'; return { state: syncState, identity: read() }; }
          return backendFetch('/casino/premium/identity').then(function (r) {
            if (!r.ok) { syncState = 'sync-error'; throw new Error('identity sync failed (' + r.status + ')'); }
            return r.json();
          }).then(function (j) {
            if (j.identity) {
              write(j.identity, true);
              pendingSync = false;
              syncState = 'synced';
              return { state: syncState, identity: read() };
            }
            if (read()) return store.syncUp();
            syncState = 'synced';
            return { state: syncState, identity: null };
          });
        });
      },

      /* Push the local record up. Only displayName + photoDataUrl are
       * sent — memberId, memberSince, tier and foundingNumber are
       * house-held server-side; the response record (server wins) is
       * adopted whole, including a server-minted memberId. */
      syncUp: function () {
        if (!backend) { syncState = 'local-only'; return Promise.resolve({ state: syncState, identity: read() }); }
        return signedInUser().then(function (user) {
          if (!user) { syncState = 'signed-out'; return { state: syncState, identity: read() }; }
          var r = read() || store.ensure();
          return backendFetch('/casino/premium/identity', {
            method: 'PUT',
            body: JSON.stringify({ displayName: r.displayName, photoDataUrl: r.photoDataUrl })
          }).then(function (resp) {
            if (!resp.ok) { syncState = 'sync-error'; throw new Error('identity sync failed (' + resp.status + ')'); }
            return resp.json();
          }).then(function (j) {
            if (j.identity) write(j.identity, true);
            pendingSync = false;
            syncState = 'synced';
            return { state: syncState, identity: read() };
          });
        });
      }
    };
    return store;
  }

  /* Browser upload pipeline: File/Blob -> Image -> canvas downscale ->
   * bounded JPEG data URL. Returns a processor for setPhotoFromSource. */
  function browserPhotoProcessor(env) {
    env = env || (typeof window !== 'undefined' ? window : null);
    return function processPhoto(file) {
      return new Promise(function (resolve, reject) {
        if (!env || !env.URL || !env.document) { reject(new Error('browser photo pipeline unavailable')); return; }
        var url = env.URL.createObjectURL(file);
        var img = new env.Image();
        img.onload = function () {
          try {
            var size = computePortraitSize(img.naturalWidth || img.width, img.naturalHeight || img.height, MAX_PORTRAIT_PX);
            var canvas = env.document.createElement('canvas');
            canvas.width = size.width;
            canvas.height = size.height;
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, size.width, size.height);
            env.URL.revokeObjectURL(url);
            resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.85), width: size.width, height: size.height });
          } catch (e) { reject(e); }
        };
        img.onerror = function () { env.URL.revokeObjectURL(url); reject(new Error('could not read that picture')); };
        img.src = url;
      });
    };
  }

  /* Wire a file <input> to the store: pick a picture -> enter the universe. */
  function bindPhotoUpload(input, store, opts) {
    opts = opts || {};
    var processor = opts.processor || browserPhotoProcessor(opts.env);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      store.setPhotoFromSource(file, processor).then(function (record) {
        if (opts.onPhoto) opts.onPhoto(record);
      }).catch(function (err) {
        if (opts.onError) opts.onError(err);
      });
    });
    return input;
  }

  var defaultStore = null;
  function defaultIdentity() {
    if (!defaultStore) defaultStore = createIdentityStore({});
    return defaultStore;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    MAX_PORTRAIT_PX: MAX_PORTRAIT_PX,
    MAX_PHOTO_DATAURL_CHARS: MAX_PHOTO_DATAURL_CHARS,
    TIERS: TIERS,
    PORTRAIT_SLOTS: PORTRAIT_SLOTS,
    computePortraitSize: computePortraitSize,
    validatePhotoDataUrl: validatePhotoDataUrl,
    createIdentityStore: createIdentityStore,
    browserPhotoProcessor: browserPhotoProcessor,
    bindPhotoUpload: bindPhotoUpload,
    /* Floor drop-in convenience: the shared store every game reads. */
    identity: defaultIdentity
  };
});
